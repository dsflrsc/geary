<script lang="ts">
  import { onMount } from 'svelte';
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
    BRANCH_LABELS,
    QUIZ_VERSION,
    STAGE_1_QUESTIONS,
    UNDECIDED_COLLEGE,
    computeQuizResults,
    decodeQuizState,
    encodeQuizState,
    getStage2Questions,
    getTopBranches,
    type AnswerValue,
    type CommunityDirectoriesData,
    type DirectoryEntryRaw,
    type DirectoryKind,
    type QuizQuestion,
    type QuizState,
    type ScopePreference,
  } from '../../data/community-quiz/v1';

  type Step = 'start' | 'eligibility' | 'college' | 'quiz' | 'scope' | 'results';
  type ResultFilter = 'top' | DirectoryKind;

  const emptyState = (): QuizState => ({
    campus: '',
    college: '',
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
    lastUpdated: null,
  });

  // Swipe / drag state
  let dragX = $state(0);
  let dragY = $state(0);
  let dragging = $state(false);
  let exiting = $state<'left' | 'up' | 'right' | null>(null);
  let pointerStart = $state<{ x: number; y: number; id: number } | null>(null);

  const canonicalUrl = $derived(new URL('/find-your-community', page.url.origin).href);
  const ogImageUrl = $derived(new URL('/og-image.png', page.url.origin).href);

  const topBranches = $derived(getTopBranches(quizState.s1));
  const stage2Questions = $derived(getStage2Questions(topBranches, quizState.college));
  const deck = $derived<QuizQuestion[]>([...STAGE_1_QUESTIONS, ...stage2Questions]);
  const currentCard = $derived(deck[cardIndex]);
  const stage1Complete = $derived(cardIndex >= STAGE_1_QUESTIONS.length);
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
      ];
      const responses = await Promise.all(endpoints.map((url) => fetch(url)));
      if (responses.some((r) => !r.ok)) {
        throw new Error('Could not load student directories.');
      }
      const [orgs, cultural, pubs, govs] = (await Promise.all(
        responses.map((r) => r.json()),
      )) as Array<{ lastUpdated?: string; entries?: DirectoryEntryRaw[] }>;

      const dates = [orgs.lastUpdated, cultural.lastUpdated, pubs.lastUpdated, govs.lastUpdated]
        .filter((d): d is string => Boolean(d))
        .sort();

      directories = {
        organizations: orgs.entries ?? [],
        cultural: cultural.entries ?? [],
        publications: pubs.entries ?? [],
        governments: govs.entries ?? [],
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

  function changeCampus() {
    step = 'eligibility';
  }

  function selectCampus(campus: CanonicalCampus) {
    quizState.campus = campus;
    if (campus === 'Main Campus') {
      step = 'college';
    } else {
      quizState.college = '';
      cardIndex = 0;
      step = 'quiz';
    }
  }

  function selectCollege(college: string) {
    quizState.college = college;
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
      } else {
        step = quizState.campus === 'Main Campus' ? 'college' : 'eligibility';
      }
    }
  }

  function skipToResults() {
    step = 'results';
    syncUrlToResults();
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

  const collegeOptions = [
    ...CANONICAL_COLLEGES.map((c) => ({ value: c, label: c })),
    { value: UNDECIDED_COLLEGE, label: 'Undecided — show university-wide groups only' },
  ];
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
    <section class="my-auto flex flex-col items-center text-center">
      <div class="mb-6 inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-crimson-wash text-brand-crimson">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" class="h-7 w-7" aria-hidden="true">
          <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
        </svg>
      </div>
      <h1 class="font-heading text-[2rem] font-extrabold leading-tight tracking-[-0.025em] text-ink-primary sm:text-[2.5rem]">
        Find Your Community
      </h1>
      <p class="mt-3 max-w-md text-base leading-relaxed text-ink-secondary">
        Match with BulSU orgs, cultural groups, publications, and student councils for your campus.
      </p>
      <Button.Root
        type="button"
        onclick={startQuiz}
        disabled={loading}
        class="mt-8 inline-flex h-12 min-w-[160px] cursor-pointer items-center justify-center rounded-xl bg-brand-crimson-solid px-6 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-brand-crimson-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-crimson disabled:cursor-wait disabled:opacity-60"
      >
        {loading ? 'Loading…' : 'Start'}
      </Button.Root>
      <a
        href="/directories"
        class="mt-5 text-sm font-medium text-ink-muted hover:text-brand-crimson hover:underline underline-offset-2"
      >
        Browse full directories
      </a>
    </section>

  {:else if step === 'eligibility'}
    <section class="my-auto w-full">
      <h1 class="font-heading text-2xl font-bold tracking-tight text-ink-primary sm:text-3xl">
        Where do you study?
      </h1>
      <p class="mt-2 text-sm text-ink-secondary">
        We only show groups open to your campus.
      </p>

      <div class="mt-6 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
        {#each CANONICAL_CAMPUSES as campus (campus)}
          <Button.Root
            type="button"
            onclick={() => selectCampus(campus as CanonicalCampus)}
            class={`min-h-14 cursor-pointer rounded-2xl border px-4 py-3 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-brand-crimson ${
              quizState.campus === campus
                ? 'border-brand-crimson bg-brand-crimson-wash text-brand-crimson'
                : 'border-border-subtle bg-surface-card text-ink-primary hover:border-brand-crimson/50'
            }`}
          >
            {campus.replace(' Campus', '')}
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
    <section class="my-auto w-full">
      <h1 class="font-heading text-2xl font-bold tracking-tight text-ink-primary sm:text-3xl">
        Which college are you in?
      </h1>
      <p class="mt-2 text-sm text-ink-secondary">
        Main Campus · We filter college-based groups to match your college.
      </p>

      <div class="mt-6 grid grid-cols-1 gap-2 sm:grid-cols-2">
        {#each collegeOptions as opt (opt.value)}
          <Button.Root
            type="button"
            onclick={() => selectCollege(opt.value)}
            class={`min-h-12 cursor-pointer rounded-2xl border px-4 py-2.5 text-left text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-brand-crimson ${
              opt.value === UNDECIDED_COLLEGE ? 'sm:col-span-2 text-center' : ''
            } ${
              quizState.college === opt.value
                ? 'border-brand-crimson bg-brand-crimson-wash text-brand-crimson'
                : 'border-border-subtle bg-surface-card text-ink-primary hover:border-brand-crimson/50'
            }`}
          >
            {opt.label}
          </Button.Root>
        {/each}
      </div>

      <div class="mt-8 flex items-center justify-start">
        <Button.Root
          type="button"
          onclick={() => (step = 'eligibility')}
          class="inline-flex h-11 cursor-pointer items-center rounded-xl px-4 text-sm font-medium text-ink-secondary hover:bg-surface-subtle"
        >
          Back
        </Button.Root>
      </div>
    </section>

  {:else if step === 'quiz' && currentCard}
    <section class="flex flex-1 flex-col justify-between gap-6">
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

        {#if stage1Complete}
          <Button.Root
            type="button"
            onclick={skipToResults}
            class="shrink-0 cursor-pointer whitespace-nowrap rounded-lg px-2.5 py-1.5 text-xs font-semibold text-brand-crimson hover:bg-brand-crimson-wash"
          >
            See matches →
          </Button.Root>
        {/if}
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
                ? 'border-emerald-500/60 bg-emerald-500/5'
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
          class="inline-flex h-12 cursor-pointer items-center justify-center rounded-2xl border border-border-strong bg-surface-card text-sm font-semibold text-ink-secondary transition-colors hover:bg-surface-subtle focus-visible:outline-2 focus-visible:outline-brand-crimson disabled:opacity-50"
        >
          No
        </Button.Root>
        <Button.Root
          type="button"
          onclick={() => answerCard(1)}
          disabled={Boolean(exiting)}
          class="inline-flex h-12 cursor-pointer items-center justify-center rounded-2xl border border-brand-gold/40 bg-brand-gold-wash text-sm font-semibold text-brand-gold-ink transition-colors hover:brightness-95 focus-visible:outline-2 focus-visible:outline-brand-gold disabled:opacity-50"
        >
          Maybe
        </Button.Root>
        <Button.Root
          type="button"
          onclick={() => answerCard(2)}
          disabled={Boolean(exiting)}
          class="inline-flex h-12 cursor-pointer items-center justify-center rounded-2xl bg-brand-crimson-solid text-sm font-semibold text-white transition-colors hover:bg-brand-crimson-hover focus-visible:outline-2 focus-visible:outline-brand-crimson disabled:opacity-50"
        >
          Yes
        </Button.Root>
      </div>
    </section>

  {:else if step === 'scope'}
    <section class="my-auto w-full text-center">
      <h1 class="font-heading text-2xl font-bold tracking-tight text-ink-primary sm:text-3xl">
        Which organization scope do you prefer?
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
      <Button.Root
        type="button"
        onclick={goBack}
        class="mt-6 inline-flex h-10 cursor-pointer items-center rounded-xl px-4 text-sm font-medium text-ink-secondary hover:bg-surface-subtle"
      >
        Back
      </Button.Root>
    </section>

  {:else if step === 'results'}
    <section class="w-full space-y-6">
      <header class="border-b border-border-subtle pb-5">
        <div class="flex flex-wrap items-center gap-2 text-xs font-medium text-ink-secondary">
          <span class="rounded-full bg-surface-subtle px-2.5 py-1">{quizState.campus || 'Main Campus'}</span>
          {#if quizState.campus === 'Main Campus' && quizState.college}
            <span class="rounded-full bg-surface-subtle px-2.5 py-1">
              {quizState.college === UNDECIDED_COLLEGE ? 'University-wide only' : quizState.college}
            </span>
          {/if}
        </div>
        <h1 class="mt-3 font-heading text-2xl font-extrabold tracking-tight text-ink-primary sm:text-3xl">
          {BRANCH_LABELS[results.topBranch]}
        </h1>

        <div class="mt-4 space-y-2" aria-label="Interest affinity breakdown">
          {#each results.affinity as item (item.branch)}
            <div class="flex items-center gap-3 text-xs">
              <span class="w-40 shrink-0 truncate text-ink-secondary">{item.label}</span>
              <div class="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-subtle">
                <div
                  class="h-full rounded-full bg-brand-crimson-solid"
                  style={`width: ${item.percent}%`}
                ></div>
              </div>
            </div>
          {/each}
        </div>
      </header>

      <!-- Actions -->
      <div class="flex flex-wrap items-center gap-2">
        <Button.Root
          type="button"
          onclick={() => void copyShareLink()}
          class="inline-flex h-9 cursor-pointer items-center rounded-lg bg-brand-crimson-solid px-3.5 text-xs font-semibold text-white hover:bg-brand-crimson-hover"
        >
          {copied ? 'Link copied' : 'Copy results link'}
        </Button.Root>
        <Button.Root
          type="button"
          onclick={() => resetQuiz('quiz')}
          class="inline-flex h-9 cursor-pointer items-center rounded-lg border border-border-subtle bg-surface-card px-3.5 text-xs font-semibold text-ink-primary hover:bg-surface-subtle"
        >
          Retake
        </Button.Root>
        <Button.Root
          type="button"
          onclick={changeCampus}
          class="inline-flex h-9 cursor-pointer items-center rounded-lg border border-border-subtle bg-surface-card px-3.5 text-xs font-semibold text-ink-primary hover:bg-surface-subtle"
        >
          Change campus
        </Button.Root>
        <a
          href="/directories"
          class="inline-flex h-9 items-center rounded-lg px-3 text-xs font-medium text-ink-muted hover:text-brand-crimson hover:underline underline-offset-2"
        >
          Browse full directories
        </a>
      </div>

      <!-- Campus Home Base -->
      {#if results.homeBase.government || results.homeBase.publication}
        <div class="rounded-2xl border border-border-subtle bg-surface-card p-4">
          <h2 class="text-xs font-semibold uppercase tracking-wider text-ink-muted">
            Your campus home base
          </h2>
          <div class="mt-3 grid gap-3 sm:grid-cols-2">
            {#if results.homeBase.government}
              <a
                href={results.homeBase.government.url}
                target={results.homeBase.government.url.startsWith('http') ? '_blank' : undefined}
                rel={results.homeBase.government.url.startsWith('http') ? 'noopener noreferrer' : undefined}
                class="flex flex-col rounded-xl bg-surface-subtle/60 p-3 transition-colors hover:bg-surface-subtle"
              >
                <span class="text-[11px] font-medium text-ink-muted">Student Government</span>
                <span class="mt-0.5 text-sm font-semibold text-ink-primary">{results.homeBase.government.name}</span>
              </a>
            {/if}
            {#if results.homeBase.publication}
              <a
                href={results.homeBase.publication.url}
                target={results.homeBase.publication.url.startsWith('http') ? '_blank' : undefined}
                rel={results.homeBase.publication.url.startsWith('http') ? 'noopener noreferrer' : undefined}
                class="flex flex-col rounded-xl bg-surface-subtle/60 p-3 transition-colors hover:bg-surface-subtle"
              >
                <span class="text-[11px] font-medium text-ink-muted">Publication</span>
                <span class="mt-0.5 text-sm font-semibold text-ink-primary">{results.homeBase.publication.name}</span>
              </a>
            {/if}
          </div>
        </div>
      {/if}

      <!-- Filter pills -->
      <div class="flex flex-wrap gap-2" role="tablist" aria-label="Filter matches">
        {#each [
          { id: 'top', label: 'Top picks' },
          { id: 'organizations', label: 'Organizations' },
          { id: 'cultural', label: 'Cultural' },
          { id: 'publications', label: 'Publications' },
          { id: 'governments', label: 'Governments' },
        ] as tab (tab.id)}
          <Button.Root
            type="button"
            role="tab"
            aria-selected={activeFilter === tab.id}
            onclick={() => (activeFilter = tab.id as ResultFilter)}
            class={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              activeFilter === tab.id
                ? 'bg-brand-crimson-solid text-white'
                : 'border border-border-subtle bg-surface-card text-ink-secondary hover:border-brand-crimson hover:text-ink-primary'
            }`}
          >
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
                <div class="flex flex-wrap items-center gap-1.5 text-[11px] font-medium text-ink-muted">
                  <span>{match.directoryLabel}</span>
                  {#if match.type}
                    <span>· {match.type}</span>
                  {/if}
                  {#if match.category}
                    <span>· {match.category}</span>
                  {/if}
                </div>
                <p class="mt-0.5 font-heading text-sm font-bold text-ink-primary">{match.name}</p>
                <p class="text-xs text-ink-secondary">{match.reason}</p>
              </div>
              <a
                href={match.url}
                target={match.url.startsWith('http') ? '_blank' : undefined}
                rel={match.url.startsWith('http') ? 'noopener noreferrer' : undefined}
                class="inline-flex h-9 shrink-0 items-center justify-center rounded-lg border border-border-subtle bg-canvas-paper px-3 text-xs font-semibold text-brand-crimson transition-colors hover:border-brand-crimson hover:bg-brand-crimson-wash"
              >
                Open
              </a>
            </li>
          {/each}
        </ul>
      {:else}
        <p class="rounded-2xl border border-border-subtle bg-surface-card p-6 text-center text-sm text-ink-secondary">
          No matches in this filter yet. Try another tab or retake the finder.
        </p>
      {/if}

      <!-- Cross-directory wildcard -->
      {#if results.wildcard}
        <div class="rounded-2xl border border-brand-gold/35 bg-brand-gold-wash/60 p-4">
          <div class="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p class="text-[11px] font-semibold uppercase tracking-wider text-brand-gold-ink">
                Also worth a look
              </p>
              <p class="mt-0.5 font-heading text-sm font-bold text-ink-primary">{results.wildcard.name}</p>
              <p class="text-xs text-ink-secondary">{results.wildcard.directoryLabel} · {results.wildcard.reason}</p>
            </div>
            <a
              href={results.wildcard.url}
              target={results.wildcard.url.startsWith('http') ? '_blank' : undefined}
              rel={results.wildcard.url.startsWith('http') ? 'noopener noreferrer' : undefined}
              class="inline-flex h-9 shrink-0 items-center justify-center rounded-lg bg-surface-card px-3 text-xs font-semibold text-brand-gold-ink hover:bg-canvas-paper"
            >
              Open
            </a>
          </div>
        </div>
      {/if}
    </section>
  {/if}

  <footer class="mt-10 pt-4 text-center text-xs text-ink-muted">
    Finder v{QUIZ_VERSION}{#if directories.lastUpdated} · Updated {directories.lastUpdated}{/if}
  </footer>
</div>
