<script lang="ts">
  import { onMount } from 'svelte';
  import { fly } from 'svelte/transition';
  import { goto } from '$app/navigation';
  import { page } from '$app/state';
  import { Button, Progress } from 'bits-ui';
  import SeoHead from '#lib/components/SeoHead.svelte';
  import {
    CANONICAL_CAMPUSES,
    CANONICAL_COLLEGES,
    type CanonicalCampus,
  } from '#lib/student-directory-enums';
  import {
    STAGE_1_QUESTIONS,
    UNDECIDED_COLLEGE,
    computeQuizResults,
    decodeQuizState,
    encodeQuizState,
    getProgramsForSelection,
    getStage2Questions,
    getTopBranches,
    type AnswerValue,
    type CommunityDirectoriesData,
    type DirectoryEntryRaw,
    type DirectoryKind,
    type ProgramEntryRaw,
    type QuizQuestion,
    type QuizState,
    type ScopePreference,
  } from '../../data/community-quiz/v1';

  type Step = 'start' | 'eligibility' | 'college' | 'program' | 'quiz' | 'scope' | 'results';
  type ResultFilter = 'top' | DirectoryKind;

  const emptyState = (): QuizState => ({
    campus: '',
    college: '',
    program: '',
    s1: {},
    s2: {},
    scopePreference: 'none',
  });

  let step = $state<Step>('start');
  let quizState = $state<QuizState>(emptyState());
  let cardIndex = $state(0);
  let activeFilter = $state<ResultFilter>('top');
  let versionMismatch = $state(false);
  let copied = $state(false);

  // Live API data
  let loading = $state(true);
  let loadError = $state('');
  let directories = $state<CommunityDirectoriesData>({
    organizations: [],
    cultural: [],
    publications: [],
    governments: [],
    programs: [],
    lastUpdated: null,
  });

  const programOptions = $derived(
    getProgramsForSelection(directories.programs, quizState.campus, quizState.college),
  );

  // Swipe / drag state
  let dragX = $state(0);
  let dragY = $state(0);
  let dragging = $state(false);
  let exiting = $state<'left' | 'up' | 'right' | null>(null);
  let pointerStart = $state<{ x: number; y: number; id: number } | null>(null);

  const canonicalUrl = $derived(new URL('/find-your-community', page.url.origin).href);
  const ogImageUrl = $derived(new URL('/og-image.png', page.url.origin).href);

  const topBranches = $derived(getTopBranches(quizState.s1));
  const stage2Questions = $derived(getStage2Questions(topBranches, quizState.college, quizState.program));
  const deck = $derived<QuizQuestion[]>([...STAGE_1_QUESTIONS, ...stage2Questions]);
  const currentCard = $derived(deck[cardIndex]);
  const progressValue = $derived(
    deck.length === 0 ? 0 : Math.min(100, Math.round((cardIndex / deck.length) * 100)),
  );

  const results = $derived(computeQuizResults(directories, quizState));
  const filteredMatches = $derived.by(() => {
    if (activeFilter === 'top') return results.matches.slice(0, 12);
    return results.matches.filter((m) => m.directory === activeFilter);
  });

  const dragIntent = $derived.by<'no' | 'maybe' | 'yes' | null>(() => {
    if (exiting === 'left') return 'no';
    if (exiting === 'up') return 'maybe';
    if (exiting === 'right') return 'yes';
    if (!dragging) return null;
    if (dragX < -55) return 'no';
    if (dragX > 55) return 'yes';
    if (dragY < -55 && Math.abs(dragX) < 55) return 'maybe';
    return null;
  });

  const cardTransform = $derived.by(() => {
    if (exiting === 'left') return 'translate3d(-140%, 16px, 0) rotate(-14deg)';
    if (exiting === 'right') return 'translate3d(140%, 16px, 0) rotate(14deg)';
    if (exiting === 'up') return 'translate3d(0, -135%, 0) scale(0.96)';
    if (dragging) {
      const rot = Math.max(-14, Math.min(14, dragX / 16));
      return `translate3d(${dragX}px, ${Math.min(dragY, 24)}px, 0) rotate(${rot}deg)`;
    }
    return 'translate3d(0, 0, 0) rotate(0deg)';
  });

  async function fetchDirectories() {
    loading = true;
    loadError = '';
    try {
      const endpoints = [
        '/api/v1/directories/student-organizations',
        '/api/v1/directories/student-cultural-groups',
        '/api/v1/directories/student-publications',
        '/api/v1/directories/student-governments',
        '/api/v1/directories/bulsu-programs-ay-2027-2028',
      ];
      const responses = await Promise.all(endpoints.map((url) => fetch(url)));
      if (responses.slice(0, 4).some((r) => !r.ok)) {
        throw new Error('Could not load student directories.');
      }
      const [orgs, cultural, pubs, govs] = (await Promise.all(
        responses.slice(0, 4).map((r) => r.json()),
      )) as Array<{ lastUpdated?: string; entries?: DirectoryEntryRaw[] }>;
      const programsJson = responses[4]?.ok
        ? ((await responses[4].json()) as { entries?: ProgramEntryRaw[] })
        : { entries: [] };

      const dates = [orgs.lastUpdated, cultural.lastUpdated, pubs.lastUpdated, govs.lastUpdated]
        .filter((d): d is string => Boolean(d))
        .sort();

      directories = {
        organizations: orgs.entries ?? [],
        cultural: cultural.entries ?? [],
        publications: pubs.entries ?? [],
        governments: govs.entries ?? [],
        programs: programsJson.entries ?? [],
        lastUpdated: dates[dates.length - 1] ?? null,
      };
    } catch {
      loadError = 'Student directories are unavailable right now. Please try again.';
    } finally {
      loading = false;
    }
  }

  onMount(() => {
    void fetchDirectories();
    const decoded = decodeQuizState(page.url.searchParams);
    if (decoded.kind === 'version-mismatch') {
      versionMismatch = true;
      step = 'start';
    } else if (decoded.kind === 'ok') {
      quizState = decoded.state;
      step = 'results';
    }
  });

  function syncUrlToResults() {
    const qs = encodeQuizState(quizState);
    void goto(`?${qs}`, { replaceState: true });
  }

  function startQuiz() {
    versionMismatch = false;
    activeFilter = 'top';
    step = 'eligibility';
  }

  function resetQuiz(target: Step = 'start') {
    quizState = emptyState();
    cardIndex = 0;
    activeFilter = 'top';
    versionMismatch = false;
    step = target;
    void goto('/find-your-community', { replaceState: true });
  }

  function selectCampus(campus: CanonicalCampus) {
    quizState.campus = campus;
    quizState.program = '';
    if (campus === 'Main Campus') {
      step = 'college';
    } else {
      quizState.college = '';
      cardIndex = 0;
      const available = getProgramsForSelection(directories.programs, campus, '');
      step = available.length > 0 ? 'program' : 'quiz';
    }
  }

  function selectCollege(college: string) {
    quizState.college = college;
    quizState.program = '';
    cardIndex = 0;
    const available = getProgramsForSelection(directories.programs, quizState.campus, college);
    step = available.length > 0 ? 'program' : 'quiz';
  }

  function selectProgram(program: string) {
    quizState.program = program;
    cardIndex = 0;
    step = 'quiz';
  }

  function answerCard(value: AnswerValue) {
    if (!currentCard || exiting) return;
    exiting = value === 0 ? 'left' : value === 1 ? 'up' : 'right';

    if (currentCard.stage === 1) {
      quizState.s1[currentCard.branch] = value;
    } else {
      quizState.s2[currentCard.id] = value;
    }

    setTimeout(() => {
      exiting = null;
      dragX = 0;
      dragY = 0;
      dragging = false;
      const nextIndex = cardIndex + 1;
      if (nextIndex >= deck.length) {
        if (quizState.campus === 'Main Campus') {
          step = 'scope';
        } else {
          step = 'results';
          syncUrlToResults();
        }
      } else {
        cardIndex = nextIndex;
      }
    }, 200);
  }

  function goBack() {
    if (step === 'scope') {
      step = 'quiz';
      cardIndex = Math.max(0, deck.length - 1);
      return;
    }
    if (step === 'quiz') {
      if (cardIndex > 0) {
        cardIndex -= 1;
      } else if (programOptions.length > 0) {
        step = 'program';
      } else {
        step = quizState.campus === 'Main Campus' ? 'college' : 'eligibility';
      }
    }
  }

  function finishScope(pref: ScopePreference) {
    quizState.scopePreference = pref;
    step = 'results';
    syncUrlToResults();
  }

  function onPointerDown(e: PointerEvent) {
    if (exiting || !currentCard) return;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    pointerStart = { x: e.clientX, y: e.clientY, id: e.pointerId };
    dragging = true;
    dragX = 0;
    dragY = 0;
  }

  function onPointerMove(e: PointerEvent) {
    if (!dragging || !pointerStart || e.pointerId !== pointerStart.id) return;
    dragX = e.clientX - pointerStart.x;
    dragY = e.clientY - pointerStart.y;
  }

  function onPointerUp(e: PointerEvent) {
    if (!dragging || !pointerStart || e.pointerId !== pointerStart.id) return;
    const dx = dragX;
    const dy = dragY;
    dragging = false;
    pointerStart = null;
    if (dx < -70) {
      answerCard(0);
    } else if (dx > 70) {
      answerCard(2);
    } else if (dy < -70 && Math.abs(dx) < 70) {
      answerCard(1);
    } else {
      dragX = 0;
      dragY = 0;
    }
  }

  function onKeyDown(e: KeyboardEvent) {
    if (step !== 'quiz' || !currentCard || exiting) return;
    if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLSelectElement) {
      return;
    }
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      answerCard(0);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      answerCard(1);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      answerCard(2);
    }
  }

  async function copyShareLink() {
    try {
      const url = `${window.location.origin}/find-your-community?${encodeQuizState(quizState)}`;
      await navigator.clipboard.writeText(url);
      copied = true;
      setTimeout(() => (copied = false), 2000);
    } catch {
      copied = false;
    }
  }

  const MAIN_CAMPUS_ICON = 'M3 21h18 M5 21V7l7-4 7 4v14 M9 21v-4h6v4 M9 10h.01 M15 10h.01';
  const SATELLITE_ICON = 'M4 10a7.31 7.31 0 0 0 10 10Z M9 15l3-3 M17 13a6 6 0 0 0-6-6 M21 13A10 10 0 0 0 11 3';

  const COLLEGE_ICONS: Readonly<Record<string, string>> = {
    'College of Architecture and Fine Arts (CAFA)': 'M12 19l7-7 3 3-7 7-3-3z M18 13l-1.5-7.5L2 2l3.5 14.5L13 18l5-5z',
    'College of Arts and Letters (CAL)': 'M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20',
    'College of Business Education and Accountancy (CBEA)': 'M3 3v18h18 M7 16l4-4 4 4 5-6',
    'College of Criminal Justice Education (CCJE)': 'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z',
    'College of Engineering (CoE)': 'M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z',
    'College of Hospitality and Tourism Management (CHTM)': 'M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2 M7 2v20 M21 15V2v0a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7',
    'College of Industrial Technology (CIT)': 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z',
    'College of Information and Communications Technology (CICT)': 'm16 18 6-6-6-6 M8 6l-6 6 6 6',
    'College of Law (CLaw)': 'm16 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z M2 16l3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z M7 21h10 M12 3v18 M3 7h2c2 0 5-1 7-2 2 1 5 2 7 2h2',
    'College of Nursing (CON)': 'M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z',
    'College of Professional Teacher Education (CPTEd)': 'M22 10v6M2 10l10-5 10 5-10 5z M6 12v5c3 3 9 3 12 0v-5',
    'College of Science (CS)': 'M10 2v7.527a2 2 0 0 1-.211.896L4.72 20.55a1 1 0 0 0 .9 1.45h12.76a1 1 0 0 0 .9-1.45l-5.069-10.127A2 2 0 0 1 14 9.527V2 M8.5 2h7',
    'College of Social Sciences and Philosophy (CSSP)': 'M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2 M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M23 21v-2a4 4 0 0 0-3-3.87 M16 3.13a4 4 0 0 1 0 7.75',
    'College of Sports, Exercise, and Recreation (CSER)': 'M6 9H4.5a2.5 2.5 0 0 1 0-5H6 M18 9h1.5a2.5 2.5 0 0 0 0-5H18 M4 22h16 M18 2H6v7a6 6 0 0 0 12 0V2z',
  };

  function getProgramIcon(name: string): string {
    const n = name.toLowerCase();
    if (/computer|information technology|information systems|library/.test(n)) return 'm16 18 6-6-6-6 M8 6l-6 6 6 6';
    if (/architect|fine arts|interior|landscape/.test(n)) return 'M12 19l7-7 3 3-7 7-3-3z M18 13l-1.5-7.5L2 2l3.5 14.5L13 18l5-5z';
    if (/engineer|industrial technology|automotive|drafting|electrical|electronics|mechanical|manufacturing|mechatron|computer tech/.test(n)) return 'M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z';
    if (/account|business|economic|entrepreneur|financ|marketing|office admin|real estate/.test(n)) return 'M3 3v18h18 M7 16l4-4 4 4 5-6';
    if (/education|teaching|elementary|secondary|early childhood/.test(n)) return 'M22 10v6M2 10l10-5 10 5-10 5z M6 12v5c3 3 9 3 12 0v-5';
    if (/nurs|medical|health|pharmacy|radiolog|nutrition|midwif/.test(n)) return 'M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z';
    if (/hospitality|tourism|hotel|restaurant|culinary/.test(n)) return 'M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2 M7 2v20 M21 15V2v0a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7';
    if (/criminolog|forensic|legal|law/.test(n)) return 'm16 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z M2 16l3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z M7 21h10 M12 3v18 M3 7h2c2 0 5-1 7-2 2 1 5 2 7 2h2';
    if (/psycholog|public admin|social|development|sociolog|political/.test(n)) return 'M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2 M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z';
    if (/biolog|chemistr|physic|math|statistic|food tech|environmental|science/.test(n)) return 'M10 2v7.527a2 2 0 0 1-.211.896L4.72 20.55a1 1 0 0 0 .9 1.45h12.76a1 1 0 0 0 .9-1.45l-5.069-10.127A2 2 0 0 1 14 9.527V2 M8.5 2h7';
    if (/broadcast|journalism|communicat|english|filipino|malikhaing|theater|performing|music/.test(n)) return 'M12 20h9 M16.5 3.5a2.12 2.12 0 1 1 3 3L7 19l-4 1 1-4z';
    if (/sport|exercise|physical|recreation/.test(n)) return 'M6 9H4.5a2.5 2.5 0 0 1 0-5H6 M18 9h1.5a2.5 2.5 0 0 0 0-5H18 M4 22h16 M18 2H6v7a6 6 0 0 0 12 0V2z';
    return 'M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20';
  }

  const collegeOptions = CANONICAL_COLLEGES.filter((c) => c !== 'Laboratory High School').map((c) => ({
    value: c,
    label: c.replace(/\s*\([^)]*\)$/, ''),
    icon: COLLEGE_ICONS[c] ?? 'M22 10v6M2 10l10-5 10 5-10 5z',
  }));
</script>

<svelte:window onkeydown={onKeyDown} />

<SeoHead
  title="Find Your Community - Geary"
  description="Find BulSU student organizations, cultural groups, publications, and councils that fit your campus and interests."
  {canonicalUrl}
  {ogImageUrl}
/>

<div class="mx-auto flex min-h-[calc(100dvh-10rem)] w-full max-w-2xl flex-col px-4 py-8 sm:px-6 sm:py-12">
  {#if versionMismatch}
    <div
      role="status"
      class="mb-6 rounded-xl border border-brand-gold/40 bg-brand-gold-wash px-4 py-3 text-sm text-brand-gold-ink"
    >
      This shared link came from an older version of the finder. Retake to get updated matches.
    </div>
  {/if}

  {#if loadError}
    <div
      role="alert"
      class="mb-6 rounded-xl border border-brand-crimson/30 bg-brand-crimson-wash px-4 py-3 text-sm text-brand-crimson"
    >
      {loadError}
      <Button.Root
        type="button"
        onclick={() => void fetchDirectories()}
        class="ml-2 cursor-pointer font-semibold underline underline-offset-2"
      >
        Retry
      </Button.Root>
    </div>
  {/if}

  {#if step === 'start'}
    <section in:fly={{ y: 12, duration: 220 }} class="my-auto flex flex-col items-center text-center">
      <div class="mb-6 inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-crimson-wash text-brand-crimson">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" class="h-7 w-7" aria-hidden="true">
          <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
        </svg>
      </div>
      <h1 class="font-heading text-[2rem] font-extrabold leading-tight tracking-[-0.025em] text-ink-primary sm:text-[2.5rem]">
        Find Your Community
      </h1>
      <p class="mt-3 max-w-md text-base leading-relaxed text-ink-secondary">
        Find your people, explore your interests, and discover where you belong at BulSU.
      </p>
      <Button.Root
        type="button"
        onclick={startQuiz}
        disabled={loading}
        class="mt-8 inline-flex h-12 min-w-[160px] cursor-pointer items-center justify-center rounded-xl bg-brand-crimson-solid px-6 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-brand-crimson-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-crimson disabled:cursor-wait disabled:opacity-60"
      >
        {#if loading}
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" class="h-4 w-4 animate-spin" aria-hidden="true">
            <path d="M21 12a9 9 0 1 1-6.219-8.56" />
          </svg>
          <span class="sr-only">Loading</span>
        {:else}
          Start
        {/if}
      </Button.Root>
    </section>

  {:else if step === 'eligibility'}
    <section in:fly={{ y: 12, duration: 220 }} class="my-auto w-full">
      <h1 class="flex items-center gap-2.5 font-heading text-2xl font-bold tracking-tight text-ink-primary sm:text-3xl">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" class="h-6 w-6 shrink-0 text-brand-crimson sm:h-7 sm:w-7" aria-hidden="true">
          <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
          <circle cx="12" cy="10" r="3" />
        </svg>
        Where do you study?
      </h1>

      <div class="mt-6 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
        {#each CANONICAL_CAMPUSES as campus (campus)}
          <Button.Root
            type="button"
            onclick={() => selectCampus(campus as CanonicalCampus)}
            class={`inline-flex min-h-14 cursor-pointer items-center justify-center gap-2 rounded-2xl border px-4 py-3 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-brand-crimson ${
              quizState.campus === campus
                ? 'border-brand-crimson bg-brand-crimson-wash text-brand-crimson'
                : 'border-border-subtle bg-surface-card text-ink-primary hover:border-brand-crimson/50'
            }`}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" class="h-4 w-4 shrink-0 text-ink-muted" aria-hidden="true">
              <path d={campus === 'Main Campus' ? MAIN_CAMPUS_ICON : SATELLITE_ICON} />
            </svg>
            <span>{campus.replace(' Campus', '')}</span>
          </Button.Root>
        {/each}
      </div>

      <div class="mt-8 flex items-center justify-start">
        <Button.Root
          type="button"
          onclick={() => (step = 'start')}
          class="inline-flex h-11 cursor-pointer items-center rounded-xl px-4 text-sm font-medium text-ink-secondary hover:bg-surface-subtle"
        >
          Back
        </Button.Root>
      </div>
    </section>

  {:else if step === 'college'}
    <section in:fly={{ y: 12, duration: 220 }} class="my-auto w-full">
      <h1 class="flex items-center gap-2.5 font-heading text-2xl font-bold tracking-tight text-ink-primary sm:text-3xl">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" class="h-6 w-6 shrink-0 text-brand-crimson sm:h-7 sm:w-7" aria-hidden="true">
          <path d="M22 10v6M2 10l10-5 10 5-10 5z M6 12v5c3 3 9 3 12 0v-5" />
        </svg>
        Which college are you in?
      </h1>

      <div class="mt-6 grid grid-cols-1 gap-2 sm:grid-cols-2">
        {#each collegeOptions as opt (opt.value)}
          <Button.Root
            type="button"
            onclick={() => selectCollege(opt.value)}
            class={`flex min-h-12 cursor-pointer items-center gap-2.5 rounded-2xl border px-4 py-2.5 text-left text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-brand-crimson ${
              quizState.college === opt.value
                ? 'border-brand-crimson bg-brand-crimson-wash text-brand-crimson'
                : 'border-border-subtle bg-surface-card text-ink-primary hover:border-brand-crimson/50'
            }`}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" class="h-4 w-4 shrink-0 text-ink-muted" aria-hidden="true">
              <path d={opt.icon} />
            </svg>
            <span class="min-w-0 leading-snug">{opt.label}</span>
          </Button.Root>
        {/each}
      </div>

      <div class="mt-8 flex items-center justify-between gap-3">
        <Button.Root
          type="button"
          onclick={() => (step = 'eligibility')}
          class="inline-flex h-11 cursor-pointer items-center rounded-xl px-4 text-sm font-medium text-ink-secondary hover:bg-surface-subtle"
        >
          Back
        </Button.Root>
        <Button.Root
          type="button"
          onclick={() => selectCollege(UNDECIDED_COLLEGE)}
          class="inline-flex h-11 cursor-pointer items-center rounded-xl px-4 text-sm font-semibold text-ink-muted transition-colors hover:bg-surface-subtle hover:text-ink-primary focus-visible:outline-2 focus-visible:outline-brand-crimson"
        >
          Skip
        </Button.Root>
      </div>
    </section>

  {:else if step === 'program'}
    <section in:fly={{ y: 12, duration: 220 }} class="my-auto w-full">
      <h1 class="flex items-center gap-2.5 font-heading text-2xl font-bold tracking-tight text-ink-primary sm:text-3xl">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" class="h-6 w-6 shrink-0 text-brand-crimson sm:h-7 sm:w-7" aria-hidden="true">
          <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20" />
        </svg>
        What's your program?
      </h1>

      <div class="mt-6 grid grid-cols-1 gap-2 sm:grid-cols-2">
        {#each programOptions as prog (prog.id)}
          <Button.Root
            type="button"
            onclick={() => selectProgram(prog.name)}
            class={`flex min-h-12 cursor-pointer items-center gap-2.5 rounded-2xl border px-4 py-2.5 text-left text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-brand-crimson ${
              quizState.program === prog.name
                ? 'border-brand-crimson bg-brand-crimson-wash text-brand-crimson'
                : 'border-border-subtle bg-surface-card text-ink-primary hover:border-brand-crimson/50'
            }`}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" class="h-4 w-4 shrink-0 text-ink-muted" aria-hidden="true">
              <path d={getProgramIcon(prog.name)} />
            </svg>
            <span class="min-w-0 leading-snug">{prog.name}</span>
          </Button.Root>
        {/each}
      </div>

      <div class="mt-8 flex items-center justify-between gap-3">
        <Button.Root
          type="button"
          onclick={() => (step = quizState.campus === 'Main Campus' ? 'college' : 'eligibility')}
          class="inline-flex h-11 cursor-pointer items-center rounded-xl px-4 text-sm font-medium text-ink-secondary hover:bg-surface-subtle"
        >
          Back
        </Button.Root>
        <Button.Root
          type="button"
          onclick={() => selectProgram('')}
          class="inline-flex h-11 cursor-pointer items-center rounded-xl px-4 text-sm font-semibold text-ink-muted transition-colors hover:bg-surface-subtle hover:text-ink-primary focus-visible:outline-2 focus-visible:outline-brand-crimson"
        >
          Skip
        </Button.Root>
      </div>
    </section>

  {:else if step === 'quiz' && currentCard}
    <section in:fly={{ y: 12, duration: 220 }} class="flex flex-1 flex-col justify-between gap-6">
      <div class="flex items-center gap-3">
        <Button.Root
          type="button"
          onclick={goBack}
          aria-label="Previous question"
          class="inline-flex h-9 shrink-0 cursor-pointer items-center gap-1 rounded-lg px-2.5 text-sm font-medium text-ink-secondary hover:bg-surface-subtle"
        >
          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" class="h-4 w-4" aria-hidden="true">
            <path d="M10 12 6 8l4-4" />
          </svg>
          Back
        </Button.Root>

        <Progress.Root
          value={progressValue}
          max={100}
          aria-label="Finder progress"
          class="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-subtle"
        >
          <div
            class="h-full rounded-full bg-brand-crimson-solid transition-all duration-300 ease-out"
            style={`width: ${progressValue}%`}
          ></div>
        </Progress.Root>
      </div>

      <!-- Stacked swipe card deck -->
      <div class="relative mx-auto my-auto flex h-[320px] w-full max-w-md items-center justify-center sm:h-[340px]">
        {#if deck.length - cardIndex > 2}
          <div
            aria-hidden="true"
            class="absolute inset-x-6 top-4 bottom-0 rounded-3xl border border-border-subtle bg-surface-subtle/80"
          ></div>
        {/if}
        {#if deck.length - cardIndex > 1}
          <div
            aria-hidden="true"
            class="absolute inset-x-3 top-2 bottom-2 rounded-3xl border border-border-subtle bg-surface-card/70 shadow-sm"
          ></div>
        {/if}

        {#key currentCard.id}
          <div
            role="group"
            aria-label={currentCard.question}
            onpointerdown={onPointerDown}
            onpointermove={onPointerMove}
            onpointerup={onPointerUp}
            onpointercancel={onPointerUp}
            style:transform={cardTransform}
            class={`absolute inset-0 flex touch-none select-none flex-col items-center justify-center rounded-3xl border bg-surface-card p-8 text-center shadow-lg ${
              dragging ? 'cursor-grabbing' : 'cursor-grab transition-all duration-200 ease-out'
            } ${
              dragIntent === 'yes'
                ? 'border-brand-crimson/60 bg-brand-crimson-wash/50'
                : dragIntent === 'no'
                  ? 'border-border-strong bg-surface-subtle/60'
                  : dragIntent === 'maybe'
                    ? 'border-brand-gold/60 bg-brand-gold-wash/50'
                    : 'border-border-subtle'
            }`}
          >
            <div class="mb-6 inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-crimson-wash text-brand-crimson">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" class="h-6 w-6" aria-hidden="true">
                <path d={currentCard.icon} />
              </svg>
            </div>
            <h2 class="font-heading text-xl font-bold leading-snug text-ink-primary sm:text-2xl">
              {currentCard.question}
            </h2>
          </div>
        {/key}
      </div>

      <!-- Thumb-friendly response buttons -->
      <div class="mx-auto grid w-full max-w-md grid-cols-3 gap-3">
        <Button.Root
          type="button"
          onclick={() => answerCard(0)}
          disabled={Boolean(exiting)}
          class={`inline-flex h-12 cursor-pointer items-center justify-center rounded-2xl border text-sm font-semibold transition-all duration-150 focus-visible:outline-2 focus-visible:outline-brand-crimson ${
            dragIntent === 'no'
              ? 'scale-105 border-ink-secondary bg-ink-secondary text-canvas-paper shadow-md'
              : 'border-border-strong bg-surface-card text-ink-secondary hover:bg-surface-subtle disabled:opacity-50'
          }`}
        >
          No
        </Button.Root>
        <Button.Root
          type="button"
          onclick={() => answerCard(1)}
          disabled={Boolean(exiting)}
          class={`inline-flex h-12 cursor-pointer items-center justify-center rounded-2xl border text-sm font-semibold transition-all duration-150 focus-visible:outline-2 focus-visible:outline-brand-gold ${
            dragIntent === 'maybe'
              ? 'scale-105 border-brand-gold bg-brand-gold text-white shadow-md'
              : 'border-brand-gold/40 bg-brand-gold-wash text-brand-gold-ink hover:brightness-95 disabled:opacity-50'
          }`}
        >
          Maybe
        </Button.Root>
        <Button.Root
          type="button"
          onclick={() => answerCard(2)}
          disabled={Boolean(exiting)}
          class={`inline-flex h-12 cursor-pointer items-center justify-center rounded-2xl text-sm font-semibold transition-all duration-150 focus-visible:outline-2 focus-visible:outline-brand-crimson ${
            dragIntent === 'yes'
              ? 'scale-105 bg-brand-crimson-solid text-white shadow-md ring-2 ring-brand-crimson/40'
              : 'bg-brand-crimson-solid text-white hover:bg-brand-crimson-hover disabled:opacity-50'
          }`}
        >
          Yes
        </Button.Root>
      </div>
    </section>

  {:else if step === 'scope'}
    <section in:fly={{ y: 12, duration: 220 }} class="my-auto w-full text-center">
      <h1 class="font-heading text-2xl font-bold tracking-tight text-ink-primary sm:text-3xl">
        Stay inside your college, or branch out across campus?
      </h1>
      <div class="mx-auto mt-8 flex max-w-md flex-col gap-3">
        <Button.Root
          type="button"
          onclick={() => finishScope('college-based')}
          class="flex h-14 cursor-pointer items-center justify-center rounded-2xl border border-border-subtle bg-surface-card px-5 text-sm font-semibold text-ink-primary transition-colors hover:border-brand-crimson hover:bg-brand-crimson-wash hover:text-brand-crimson"
        >
          College-based groups
        </Button.Root>
        <Button.Root
          type="button"
          onclick={() => finishScope('university-wide')}
          class="flex h-14 cursor-pointer items-center justify-center rounded-2xl border border-border-subtle bg-surface-card px-5 text-sm font-semibold text-ink-primary transition-colors hover:border-brand-crimson hover:bg-brand-crimson-wash hover:text-brand-crimson"
        >
          University-wide groups
        </Button.Root>
        <Button.Root
          type="button"
          onclick={() => finishScope('none')}
          class="flex h-14 cursor-pointer items-center justify-center rounded-2xl border border-border-subtle bg-surface-card px-5 text-sm font-semibold text-ink-primary transition-colors hover:border-brand-crimson hover:bg-brand-crimson-wash hover:text-brand-crimson"
        >
          No preference
        </Button.Root>
      </div>
    </section>

  {:else if step === 'results'}
    <section in:fly={{ y: 12, duration: 220 }} class="w-full space-y-6">
      <header class="border-b border-border-subtle pb-4">
        <h1 class="flex items-center gap-2.5 font-heading text-2xl font-extrabold tracking-tight text-ink-primary sm:text-3xl">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" class="h-6 w-6 shrink-0 text-brand-crimson sm:h-7 sm:w-7" aria-hidden="true">
            <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
          </svg>
          Your Results
        </h1>
      </header>

      <!-- Actions -->
      <div class="flex flex-wrap items-center gap-2">
        <Button.Root
          type="button"
          onclick={() => void copyShareLink()}
          class="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg bg-brand-crimson-solid px-3.5 text-xs font-semibold text-white hover:bg-brand-crimson-hover"
        >
          {#if copied}
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="h-3.5 w-3.5 shrink-0" aria-hidden="true">
              <path d="M20 6 9 17l-5-5" />
            </svg>
            Link copied
          {:else}
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" class="h-3.5 w-3.5 shrink-0" aria-hidden="true">
              <rect width="14" height="14" x="8" y="8" rx="2" ry="2" />
              <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
            </svg>
            Copy results link
          {/if}
        </Button.Root>
        <Button.Root
          type="button"
          onclick={() => resetQuiz('quiz')}
          class="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-border-subtle bg-surface-card px-3.5 text-xs font-semibold text-ink-primary hover:bg-surface-subtle"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" class="h-3.5 w-3.5 shrink-0" aria-hidden="true">
            <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
            <path d="M3 3v5h5" />
          </svg>
          Retake
        </Button.Root>
      </div>

      <!-- Filter pills -->
      <div class="flex flex-wrap gap-2" role="tablist" aria-label="Filter matches">
        {#each [
          { id: 'top', label: 'Top picks', icon: 'M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z' },
          { id: 'organizations', label: 'Organizations', icon: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2 M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M22 21v-2a4 4 0 0 0-3-3.87 M16 3.13a4 4 0 0 1 0 7.75' },
          { id: 'cultural', label: 'Cultural', icon: 'M9 18V5l12-2v13 M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0z M21 16a3 3 0 1 1-6 0 3 3 0 0 1 6 0z' },
          { id: 'publications', label: 'Publications', icon: 'M4 22h16a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v16a2 2 0 0 1-2 2Zm0 0a2 2 0 0 1-2-2v-9c0-1.1.9-2 2-2h2 M18 14h-8 M15 18h-5 M10 6h8v4h-8V6Z' },
          { id: 'governments', label: 'Governments', icon: 'M3 21h18 M4 18h16 M6 18v-7 M10 18v-7 M14 18v-7 M18 18v-7 M12 3l9 6H3z' },
        ] as tab (tab.id)}
          <Button.Root
            type="button"
            role="tab"
            aria-selected={activeFilter === tab.id}
            onclick={() => (activeFilter = tab.id as ResultFilter)}
            class={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              activeFilter === tab.id
                ? 'bg-brand-crimson-solid text-white'
                : 'border border-border-subtle bg-surface-card text-ink-secondary hover:border-brand-crimson hover:text-ink-primary'
            }`}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" class="h-3.5 w-3.5 shrink-0" aria-hidden="true">
              <path d={tab.icon} />
            </svg>
            {tab.label}
          </Button.Root>
        {/each}
      </div>

      <!-- Ranked matches -->
      {#if filteredMatches.length > 0}
        <ul class="divide-y divide-border-subtle rounded-2xl border border-border-subtle bg-surface-card">
          {#each filteredMatches as match (match.directorySlug + ':' + match.id)}
            <li class="flex flex-col gap-1.5 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div class="min-w-0">
                <p class="font-heading text-sm font-bold text-ink-primary">{match.name}</p>
                <p class="mt-1 inline-flex items-center gap-1.5 text-xs text-ink-secondary">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" class="h-3.5 w-3.5 shrink-0 text-brand-gold" aria-hidden="true">
                    <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                  </svg>
                  {match.reason}
                </p>
                <div class="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-muted">
                  <span class="inline-flex items-center gap-1">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" class="h-3.5 w-3.5 shrink-0" aria-hidden="true">
                      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2 M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z" />
                    </svg>
                    {match.directoryLabel}
                  </span>
                  {#if match.type}
                    <span class="inline-flex items-center gap-1">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" class="h-3.5 w-3.5 shrink-0" aria-hidden="true">
                        <circle cx="12" cy="12" r="9" />
                        <path d="M3 12h18 M12 3a13 13 0 0 1 3.5 9 13 13 0 0 1-3.5 9 13 13 0 0 1-3.5-9 13 13 0 0 1 3.5-9z" />
                      </svg>
                      {match.type}
                    </span>
                  {/if}
                  {#if match.category}
                    <span class="inline-flex items-center gap-1">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" class="h-3.5 w-3.5 shrink-0" aria-hidden="true">
                        <path d="M20.59 13.41 13.42 20.58a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z M7 7h.01" />
                      </svg>
                      {match.category}
                    </span>
                  {/if}
                </div>
              </div>
              <a
                href={match.url}
                target={match.url.startsWith('http') ? '_blank' : undefined}
                rel={match.url.startsWith('http') ? 'noopener noreferrer' : undefined}
                class="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-lg border border-border-subtle bg-canvas-paper px-3 text-xs font-semibold text-brand-crimson transition-colors hover:border-brand-crimson hover:bg-brand-crimson-wash"
              >
                <span>Open</span>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="h-3.5 w-3.5 shrink-0" aria-hidden="true">
                  <path d="M7 17 17 7 M8 7h9v9" />
                </svg>
              </a>
            </li>
          {/each}
        </ul>
      {:else}
        <p class="rounded-2xl border border-border-subtle bg-surface-card p-6 text-center text-sm text-ink-secondary">
          You did not match with any community in this category.
        </p>
      {/if}
    </section>
  {/if}
</div>
