import {
  CANONICAL_CAMPUSES,
  CANONICAL_COLLEGES,
  type CanonicalCampus,
} from '#lib/student-directory-enums';

export const QUIZ_VERSION = 1;
export const UNDECIDED_COLLEGE = 'undecided';
export const EXCLUDED_ORG_CATEGORY = 'Fraternities and Sororities';

export type BranchId = 'A' | 'B' | 'C' | 'D' | 'E' | 'F';
export type AnswerValue = 0 | 1 | 2; // 0 = No, 1 = Maybe, 2 = Yes
export type ScopePreference = 'college-based' | 'university-wide' | 'none';
export type DirectoryKind = 'organizations' | 'cultural' | 'publications' | 'governments';

export interface QuizQuestion {
  id: string;
  stage: 1 | 2;
  branch: BranchId;
  question: string;
  icon: string;
  targets: {
    orgCategories?: string[];
    culturalCategories?: string[];
    includePublications?: boolean;
    includeGovernments?: boolean;
  };
}

export const BRANCH_LABELS: Readonly<Record<BranchId, string>> = {
  A: 'Performing Arts & Music',
  B: 'Media, Writing & Design',
  C: 'Academic & Career',
  D: 'Leadership & Civic Service',
  E: 'Wellness, Environment & Faith',
  F: 'Sports, Esports & Hobbies',
};

export const STAGE_1_QUESTIONS: readonly QuizQuestion[] = [
  {
    id: 'A',
    stage: 1,
    branch: 'A',
    question: 'Are you interested in performing arts, music, dance, or theater?',
    icon: 'M9 18V5l12-2v13 M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0z M21 16a3 3 0 1 1-6 0 3 3 0 0 1 6 0z',
    targets: {
      orgCategories: ['Music and Bands', 'Dance and Performing Arts'],
      culturalCategories: ['Music', 'Dance', 'Theater'],
    },
  },
  {
    id: 'B',
    stage: 1,
    branch: 'B',
    question: 'Do you enjoy writing, journalism, design, film, or campus media?',
    icon: 'M12 20h9 M16.5 3.5a2.12 2.12 0 1 1 3 3L7 19l-4 1 1-4z',
    targets: {
      orgCategories: ['Media, Film, and Communication', 'Architecture, Design, and Fine Arts'],
      culturalCategories: ['Media'],
      includePublications: true,
    },
  },
  {
    id: 'C',
    stage: 1,
    branch: 'C',
    question: 'Are you looking for academic, technical, or career-focused organizations?',
    icon: 'M22 10v6M2 10l10-5 10 5-10 5z M6 12v5c3 3 9 3 12 0v-5',
    targets: {
      orgCategories: [
        'Computing and IT',
        'Architecture, Design, and Fine Arts',
        'Business, Finance, and Marketing',
        'Engineering and Industrial Technology',
        'Science and Mathematics',
        'Health and Allied Sciences',
        'Education and Teaching',
        'Humanities, Law, and Social Sciences',
        'Hospitality, Tourism, and Culinary',
      ],
    },
  },
  {
    id: 'D',
    stage: 1,
    branch: 'D',
    question: 'Would you like to get involved in leadership, representation, or civic service?',
    icon: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2 M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M22 21v-2a4 4 0 0 0-3-3.87',
    targets: {
      orgCategories: ['Socio-civic'],
      includeGovernments: true,
    },
  },
  {
    id: 'E',
    stage: 1,
    branch: 'E',
    question: 'Are you drawn to wellness, environmental, or faith-based communities?',
    icon: 'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z',
    targets: {
      orgCategories: ['Environmental', 'Mental Health and Wellness', 'Spiritual'],
    },
  },
  {
    id: 'F',
    stage: 1,
    branch: 'F',
    question: 'Do you want to join sports, fitness, esports, or hobby-based clubs?',
    icon: 'M6 9H4.5a2.5 2.5 0 0 1 0-5H6 M18 9h1.5a2.5 2.5 0 0 0 0-5H18 M4 22h16 M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22 M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22 M18 2H6v7a6 6 0 0 0 12 0V2z',
    targets: {
      orgCategories: ['Sports, Fitness, and Esports', 'Gaming, Hobbies, and Fandom'],
    },
  },
];

export const STAGE_2_QUESTIONS: Readonly<Record<BranchId, readonly QuizQuestion[]>> = {
  A: [
    {
      id: 'A1',
      stage: 2,
      branch: 'A',
      question: 'Would you join a band, chorale, or instrumental ensemble?',
      icon: 'M9 18V5l12-2v13 M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0z M21 16a3 3 0 1 1-6 0 3 3 0 0 1 6 0z',
      targets: { orgCategories: ['Music and Bands'], culturalCategories: ['Music'] },
    },
    {
      id: 'A2',
      stage: 2,
      branch: 'A',
      question: 'Are you interested in dance troupes or choreography groups?',
      icon: 'M12 4a2 2 0 1 0 0-4 2 2 0 0 0 0 4z M7 22l3-7-3-3 3-4h4l3 4-3 3 3 7',
      targets: { orgCategories: ['Dance and Performing Arts'], culturalCategories: ['Dance'] },
    },
    {
      id: 'A3',
      stage: 2,
      branch: 'A',
      question: 'Would you like to try theater, acting, or stage production?',
      icon: 'M2 10s3-3 10-3 10 3 10 3 M4 10v4a8 8 0 0 0 16 0v-4',
      targets: { orgCategories: ['Dance and Performing Arts'], culturalCategories: ['Theater'] },
    },
  ],
  B: [
    {
      id: 'B1',
      stage: 2,
      branch: 'B',
      question: 'Are you interested in campus journalism, writing, or publication layout?',
      icon: 'M4 22h16a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v16a2 2 0 0 1-2 2z M10 6h8 M10 10h8 M10 14h4',
      targets: { orgCategories: ['Media, Film, and Communication'], includePublications: true },
    },
    {
      id: 'B2',
      stage: 2,
      branch: 'B',
      question: 'Would you prefer film, broadcasting, photography, or video production?',
      icon: 'M23 7l-7 5 7 5V7z M1 5h15v14H1z',
      targets: {
        orgCategories: ['Media, Film, and Communication'],
        culturalCategories: ['Media'],
        includePublications: true,
      },
    },
  ],
  C: [
    {
      id: 'C1',
      stage: 2,
      branch: 'C',
      question: 'Are you interested in computing, software development, or IT communities?',
      icon: 'm16 18 6-6-6-6 M8 6l-6 6 6 6',
      targets: { orgCategories: ['Computing and IT'] },
    },
    {
      id: 'C2',
      stage: 2,
      branch: 'C',
      question: 'Do you want to explore architecture, fine arts, advertising, or design?',
      icon: 'M12 19l7-7 3 3-7 7-3-3z M18 13l-1.5-7.5L2 2l3.5 14.5L13 18l5-5z',
      targets: { orgCategories: ['Architecture, Design, and Fine Arts'] },
    },
    {
      id: 'C3',
      stage: 2,
      branch: 'C',
      question: 'Are you interested in business, finance, marketing, or entrepreneurship?',
      icon: 'M3 3v18h18 M7 16l4-4 4 4 5-6',
      targets: { orgCategories: ['Business, Finance, and Marketing'] },
    },
    {
      id: 'C4',
      stage: 2,
      branch: 'C',
      question: 'Would you join an engineering or industrial technology society?',
      icon: 'M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z',
      targets: { orgCategories: ['Engineering and Industrial Technology'] },
    },
    {
      id: 'C5',
      stage: 2,
      branch: 'C',
      question: 'Are you looking for science, mathematics, or research organizations?',
      icon: 'M10 2v7.527a2 2 0 0 1-.211.896L4.72 20.55a1 1 0 0 0 .9 1.45h12.76a1 1 0 0 0 .9-1.45l-5.069-10.127A2 2 0 0 1 14 9.527V2 M8.5 2h7',
      targets: { orgCategories: ['Science and Mathematics'] },
    },
    {
      id: 'C6',
      stage: 2,
      branch: 'C',
      question: 'Are you interested in nursing, med tech, or allied health groups?',
      icon: 'M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z',
      targets: { orgCategories: ['Health and Allied Sciences'] },
    },
    {
      id: 'C7',
      stage: 2,
      branch: 'C',
      question: 'Would you like to join an education or teaching-focused society?',
      icon: 'M12 7v14 M3 18V5a2 2 0 0 1 2-2h2a5 5 0 0 1 5 4 5 5 0 0 1 5-4h2a2 2 0 0 1 2 2v13a1 1 0 0 1-1 1h-3a5 5 0 0 0-5 2 5 5 0 0 0-5-2H4a1 1 0 0 1-1-1Z',
      targets: { orgCategories: ['Education and Teaching'] },
    },
    {
      id: 'C8',
      stage: 2,
      branch: 'C',
      question: 'Are you drawn to humanities, legal studies, psychology, or social sciences?',
      icon: 'm16 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z M2 16l3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z M7 21h10 M12 3v18 M3 7h2c2 0 5-1 7-2 2 1 5 2 7 2h2',
      targets: { orgCategories: ['Humanities, Law, and Social Sciences'] },
    },
    {
      id: 'C9',
      stage: 2,
      branch: 'C',
      question: 'Are you interested in hospitality, tourism, culinary, or event management?',
      icon: 'M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2 M7 2v20 M21 15V2v0a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7',
      targets: { orgCategories: ['Hospitality, Tourism, and Culinary'] },
    },
  ],
  D: [
    {
      id: 'D1',
      stage: 2,
      branch: 'D',
      question: 'Would you like to join civic engagement, advocacy, debate, or outreach?',
      icon: 'M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10z M2 12h20 M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z',
      targets: { orgCategories: ['Socio-civic'] },
    },
    {
      id: 'D2',
      stage: 2,
      branch: 'D',
      question: 'Are you interested in student government or campus representation?',
      icon: 'M3 21h18 M5 21V7l7-4 7 4v14 M9 21v-4h6v4',
      targets: { orgCategories: ['Socio-civic'], includeGovernments: true },
    },
  ],
  E: [
    {
      id: 'E1',
      stage: 2,
      branch: 'E',
      question: 'Do you want to support environmental or animal welfare initiatives?',
      icon: 'M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12',
      targets: { orgCategories: ['Environmental'] },
    },
    {
      id: 'E2',
      stage: 2,
      branch: 'E',
      question: 'Are you interested in mental health advocacy or peer support groups?',
      icon: 'M12 2a7 7 0 0 0-7 7c0 2.38 1.19 4.47 3 5.74V17a2 2 0 0 0 2 2h4a2 2 0 0 0 2-2v-2.26c1.81-1.27 3-3.36 3-5.74a7 7 0 0 0-7-7z',
      targets: { orgCategories: ['Mental Health and Wellness'] },
    },
    {
      id: 'E3',
      stage: 2,
      branch: 'E',
      question: 'Are you looking for spiritual or faith-based fellowship?',
      icon: 'M12 3v18 M5 9h14',
      targets: { orgCategories: ['Spiritual'] },
    },
  ],
  F: [
    {
      id: 'F1',
      stage: 2,
      branch: 'F',
      question: 'Would you join a sports, fitness, chess, or esports group?',
      icon: 'M6 9H4.5a2.5 2.5 0 0 1 0-5H6 M18 9h1.5a2.5 2.5 0 0 0 0-5H18 M4 22h16 M18 2H6v7a6 6 0 0 0 12 0V2z',
      targets: { orgCategories: ['Sports, Fitness, and Esports'] },
    },
    {
      id: 'F2',
      stage: 2,
      branch: 'F',
      question: 'Are you interested in gaming, anime, or fandom communities?',
      icon: 'M6 12h4 M8 10v4 M15 13h.01 M18 11h.01 M17.32 5H6.68a4 4 0 0 0-3.978 3.59c-.006.052-.01.101-.017.152C2.604 9.416 2 14.456 2 16a3 3 0 0 0 3 3c1 0 1.5-.5 2-1l1.414-1.414A2 2 0 0 1 9.828 16h4.344a2 2 0 0 1 1.414.586L17 18c.5.5 1 1 2 1a3 3 0 0 0 3-3c0-1.545-.604-6.584-.685-7.258-.007-.05-.011-.1-.017-.151A4 4 0 0 0 17.32 5z',
      targets: { orgCategories: ['Gaming, Hobbies, and Fandom'] },
    },
  ],
};

export const COLLEGE_TO_BRANCH_C_ID: Readonly<Record<string, string>> = {
  'College of Architecture and Fine Arts (CAFA)': 'C2',
  'College of Arts and Letters (CAL)': 'C8',
  'College of Business Education and Accountancy (CBEA)': 'C3',
  'College of Criminal Justice Education (CCJE)': 'C8',
  'College of Engineering (CoE)': 'C4',
  'College of Hospitality and Tourism Management (CHTM)': 'C9',
  'College of Industrial Technology (CIT)': 'C4',
  'College of Information and Communications Technology (CICT)': 'C1',
  'College of Law (CLaw)': 'C8',
  'College of Nursing (CON)': 'C6',
  'College of Professional Teacher Education (CPTEd)': 'C7',
  'College of Science (CS)': 'C5',
  'College of Social Sciences and Philosophy (CSSP)': 'C8',
  'College of Sports, Exercise, and Recreation (CSER)': 'C6',
  'Laboratory High School': 'C5',
};

export interface ApiContactMap {
  email: string | null;
  phone: string | null;
  facebook: string | null;
  website: string | null;
  other: Array<{ label: string; url: string }>;
}

export interface DirectoryEntryRaw {
  id: string;
  name: string;
  subtitle?: string | null;
  aliases?: string[];
  campus?: string | null;
  college?: string | null;
  type?: string | null;
  category?: string | null;
  links?: ApiContactMap | null;
}

export interface ProgramEntryRaw {
  id: string;
  name: string;
  campus?: string | null;
  group?: string | null;
}

export interface CommunityDirectoriesData {
  organizations: DirectoryEntryRaw[];
  cultural: DirectoryEntryRaw[];
  publications: DirectoryEntryRaw[];
  governments: DirectoryEntryRaw[];
  programs?: ProgramEntryRaw[];
  lastUpdated: string | null;
}

export interface QuizState {
  campus: CanonicalCampus | '';
  college: string; // canonical college name OR 'undecided' OR ''
  program?: string; // program name OR ''
  s1: Partial<Record<BranchId, AnswerValue>>;
  s2: Record<string, AnswerValue>;
  scopePreference: ScopePreference;
}

const PROGRAM_CAMPUS_MAP: Readonly<Record<string, string>> = {
  'Main Campus': 'Malolos',
  'Bustos Campus': 'Bustos',
  'Hagonoy Campus': 'Hagonoy',
  'Meneses Campus': 'Meneses',
  'San Rafael Campus': 'San Rafael',
  'Sarmiento Campus': 'Sarmiento',
};

function extractAbbr(college: string): string {
  const m = /\(([^)]+)\)/.exec(college);
  return m ? m[1]!.toLowerCase() : '';
}

export function getProgramsForSelection(
  programs: readonly ProgramEntryRaw[] | undefined,
  campus: string,
  college: string,
): ProgramEntryRaw[] {
  if (!programs || programs.length === 0 || !campus) return [];
  const targetCampus = PROGRAM_CAMPUS_MAP[campus] ?? campus.replace(/\s+Campus$/i, '');
  const byCampus = programs.filter(
    (p) => (p.campus ?? '').trim().toLowerCase() === targetCampus.toLowerCase(),
  );
  if (campus === 'Main Campus') {
    if (!college || college === UNDECIDED_COLLEGE) return [];
    const targetAbbr = extractAbbr(college);
    if (!targetAbbr) return [];
    return byCampus.filter((p) => extractAbbr(p.group ?? '') === targetAbbr);
  }
  return byCampus;
}

const PROGRAM_STOP_WORDS = new Set([
  'bs', 'ba', 'be', 'b', 'bm', 'blis', 'bachelor', 'of', 'in', 'and', 'the', 'major', 'minor', 'with',
  'science', 'arts', 'education', 'studies', 'technology', 'management', 'engineering', 'administration',
]);

function extractProgramTokens(programName: string): string[] {
  return programName
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length >= 3 && !PROGRAM_STOP_WORDS.has(t));
}

function programMatchScore(entry: DirectoryEntryRaw, programName: string): number {
  if (!programName) return 0;
  const tokens = extractProgramTokens(programName);
  if (tokens.length === 0) return 0;
  const hay = `${entry.name} ${entry.subtitle ?? ''} ${entry.category ?? ''}`.toLowerCase();
  const hits = tokens.filter((t) => hay.includes(t)).length;
  return hits > 0 ? Math.min(4, hits * 2) : 0;
}

export function getTopBranches(s1: Partial<Record<BranchId, AnswerValue>>): BranchId[] {
  const ordered: BranchId[] = ['A', 'B', 'C', 'D', 'E', 'F'];
  const scored = ordered
    .map((branch, idx) => ({ branch, score: s1[branch] ?? 0, idx }))
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score || a.idx - b.idx);

  if (scored.length === 0) return ['C', 'D'];
  return scored.slice(0, 2).map((item) => item.branch);
}

function inferBranchCIdFromProgram(program: string): string | undefined {
  const p = program.toLowerCase();
  if (!p) return undefined;
  if (/information technology|computer science|information system|data science|cyber|library/.test(p)) return 'C1';
  if (/architecture|fine arts|interior|landscape|industrial design/.test(p)) return 'C2';
  if (/account|business|entrepreneur|finance|marketing|economics|office admin/.test(p)) return 'C3';
  if (/engineer|industrial tech|automotive|electrical|electronics|mechanical|civil|mechatronic|welding|drafting|food tech/.test(p)) return 'C4';
  if (/mathematics|biology|chemistry|physics|statistic|meteorolog|science/.test(p)) return 'C5';
  if (/nursing|medical|health|pharmacy|nutrition|exercise|sports|physical therapy/.test(p)) return 'C6';
  if (/education|teaching|teacher|btled|beed|bsed|beced/.test(p)) return 'C7';
  if (/law|legal|psych|communication|journalism|criminolog|politic|history|philosophy|social|literature|english|filipino|malikhaing/.test(p)) return 'C8';
  if (/hospitality|tourism|culinary|hotel/.test(p)) return 'C9';
  return undefined;
}

/**
 * Return Stage-2 follow-up questions for triggered top-2 branches.
 * NEVER slices Branch A or Branch E so no category (e.g. Theater, Spiritual) is dropped.
 */
export function getStage2Questions(
  topBranches: BranchId[],
  college: string,
  program = '',
): QuizQuestion[] {
  const questions: QuizQuestion[] = [];
  for (const branch of topBranches) {
    if (branch === 'C') {
      const allC = [...STAGE_2_QUESTIONS.C];
      const matchId =
        (college && college !== UNDECIDED_COLLEGE ? COLLEGE_TO_BRANCH_C_ID[college] : undefined) ??
        inferBranchCIdFromProgram(program);
      if (matchId) {
        const matched = allC.find((q) => q.id === matchId);
        const others = allC.filter((q) => q.id !== matchId).slice(0, 2);
        if (matched) questions.push(matched, ...others);
        else questions.push(...allC.slice(0, 3));
      } else {
        questions.push(...allC.slice(0, 3));
      }
    } else {
      questions.push(...STAGE_2_QUESTIONS[branch]);
    }
  }
  return questions;
}

export function isEligibleEntry(
  entry: DirectoryEntryRaw,
  campus: string,
  college: string,
): boolean {
  const entryCampus = (entry.campus ?? '').trim();
  const entryCollege = (entry.college ?? '').trim();
  const entryType = (entry.type ?? '').trim();

  if (campus === 'Main Campus') {
    if (entryCampus && entryCampus !== 'Main Campus' && entryType !== 'University-wide') {
      return false;
    }
    if (entryType === 'University-wide') return true;
    if (college && college !== UNDECIDED_COLLEGE) {
      if (entryCollege && entryCollege !== college) return false;
      return true;
    }
    // Undecided Main Campus: exclude college-specific entries
    if (entryCollege || entryType === 'College-based') return false;
    return true;
  }

  // Satellite campus: only exact campus match (exclude Main Campus / University-wide entries)
  return entryCampus === campus;
}

export function primaryEntryUrl(slug: string, entry: DirectoryEntryRaw): string {
  const links = entry.links;
  if (links?.facebook) return links.facebook;
  if (links?.website) return links.website;
  if (links?.email) return `mailto:${links.email}`;
  return `/directories/${slug}?record=${encodeURIComponent(entry.id)}`;
}

export interface QuizMatchItem {
  id: string;
  name: string;
  directory: DirectoryKind;
  directorySlug: string;
  directoryLabel: string;
  campus: string | null;
  college: string | null;
  type: string | null;
  category: string | null;
  score: number;
  reason: string;
  url: string;
  directoryUrl: string;
}

export interface QuizResultsSummary {
  topBranch: BranchId;
  affinity: Array<{ branch: BranchId; label: string; score: number; percent: number }>;
  matches: QuizMatchItem[];
  wildcard: QuizMatchItem | null;
  homeBase: {
    government: QuizMatchItem | null;
    publication: QuizMatchItem | null;
  };
}

const DIR_META: Readonly<Record<DirectoryKind, { slug: string; label: string }>> = {
  organizations: { slug: 'student-organizations', label: 'Organization' },
  cultural: { slug: 'student-cultural-groups', label: 'Cultural Group' },
  publications: { slug: 'student-publications', label: 'Publication' },
  governments: { slug: 'student-governments', label: 'Student Government' },
};

function toMatchItem(
  directory: DirectoryKind,
  entry: DirectoryEntryRaw,
  score: number,
  reason: string,
): QuizMatchItem {
  const meta = DIR_META[directory];
  return {
    id: entry.id,
    name: entry.name,
    directory,
    directorySlug: meta.slug,
    directoryLabel: meta.label,
    campus: entry.campus ?? null,
    college: entry.college || null,
    type: entry.type ?? null,
    category: entry.category ?? null,
    score,
    reason,
    url: primaryEntryUrl(meta.slug, entry),
    directoryUrl: `/directories/${meta.slug}?record=${encodeURIComponent(entry.id)}`,
  };
}

export function computeQuizResults(
  data: CommunityDirectoriesData,
  state: QuizState,
): QuizResultsSummary {
  const campus = state.campus || 'Main Campus';
  const college = campus === 'Main Campus' ? state.college : '';
  const topBranches = getTopBranches(state.s1);
  const s2Questions = getStage2Questions(topBranches, college, state.program ?? '');

  const branchOrder: BranchId[] = ['A', 'B', 'C', 'D', 'E', 'F'];
  const maxRaw = 2;
  const affinity = branchOrder.map((branch) => {
    const score = state.s1[branch] ?? 0;
    return {
      branch,
      label: BRANCH_LABELS[branch],
      score,
      percent: Math.round((score / maxRaw) * 100),
    };
  });
  const topBranch = topBranches[0] ?? 'C';

  // Build weighted category/directory affinity from Stage 1 + Stage 2
  const orgCatScore = new Map<string, number>();
  const culturalCatScore = new Map<string, number>();
  let pubBoost = 0;
  let govBoost = 0;

  for (const q of STAGE_1_QUESTIONS) {
    const ans = state.s1[q.branch] ?? 0;
    if (ans === 0) continue;
    // Stage 2 is authoritative for triggered branches; Branch C never broadcasts to all 9 categories.
    if (q.branch === 'C' || topBranches.includes(q.branch)) continue;
    for (const c of q.targets.orgCategories ?? []) orgCatScore.set(c, (orgCatScore.get(c) ?? 0) + ans);
    for (const c of q.targets.culturalCategories ?? []) culturalCatScore.set(c, (culturalCatScore.get(c) ?? 0) + ans);
    if (q.targets.includePublications) pubBoost += ans;
    if (q.targets.includeGovernments) govBoost += ans;
  }

  for (const q of s2Questions) {
    const ans = state.s2[q.id] ?? 0;
    if (ans === 0) continue;
    const weight = ans * 3;
    for (const c of q.targets.orgCategories ?? []) orgCatScore.set(c, (orgCatScore.get(c) ?? 0) + weight);
    for (const c of q.targets.culturalCategories ?? []) culturalCatScore.set(c, (culturalCatScore.get(c) ?? 0) + weight);
    if (q.targets.includePublications) pubBoost += weight;
    if (q.targets.includeGovernments) govBoost += weight;
  }

  const scopeBonus = (entry: DirectoryEntryRaw): number => {
    if (campus !== 'Main Campus' || state.scopePreference === 'none') return 0;
    if (state.scopePreference === 'college-based' && entry.type === 'College-based') return 2;
    if (state.scopePreference === 'university-wide' && entry.type === 'University-wide') return 2;
    return 0;
  };

  const matches: QuizMatchItem[] = [];

  for (const entry of data.organizations) {
    if (entry.category === EXCLUDED_ORG_CATEGORY) continue;
    if (!isEligibleEntry(entry, campus, college)) continue;
    const cat = entry.category ?? '';
    const base = orgCatScore.get(cat) ?? 0;
    const progBonus = programMatchScore(entry, state.program ?? '');
    if (base <= 0 && progBonus <= 0) continue;
    const bonus = scopeBonus(entry);
    const collegeMatch = college && college !== UNDECIDED_COLLEGE && entry.college === college ? 2 : 0;
    const reason =
      progBonus > 0
        ? `Matches your program (${state.program})`
        : collegeMatch
          ? `Matches your ${cat.toLowerCase()} interest and college`
          : `Matches your interest in ${cat}`;
    matches.push(toMatchItem('organizations', entry, base + bonus + collegeMatch + progBonus, reason));
  }

  for (const entry of data.cultural) {
    if (!isEligibleEntry(entry, campus, college)) continue;
    const cat = entry.category ?? '';
    const base = culturalCatScore.get(cat) ?? 0;
    if (base <= 0) continue;
    matches.push(toMatchItem('cultural', entry, base + scopeBonus(entry), `Matches your interest in ${cat}`));
  }

  for (const entry of data.publications) {
    if (!isEligibleEntry(entry, campus, college)) continue;
    if (pubBoost <= 0) continue;
    const collegeMatch = college && college !== UNDECIDED_COLLEGE && entry.college === college ? 2 : 0;
    const reason = collegeMatch ? 'Your college student publication' : 'Matches your interest in campus media & writing';
    matches.push(toMatchItem('publications', entry, pubBoost + scopeBonus(entry) + collegeMatch, reason));
  }

  for (const entry of data.governments) {
    if (!isEligibleEntry(entry, campus, college)) continue;
    if (govBoost <= 0) continue;
    const collegeMatch = college && college !== UNDECIDED_COLLEGE && entry.college === college ? 2 : 0;
    const reason = collegeMatch ? 'Your college student council' : 'Matches your interest in leadership & representation';
    matches.push(toMatchItem('governments', entry, govBoost + collegeMatch, reason));
  }

  matches.sort((a, b) => b.score - a.score || a.name.localeCompare(b.name));

  // Cross-directory wildcard: pick a cultural group or publication different from the top result
  const topId = matches[0]?.id;
  const wildcard =
    matches.find((m) => (m.directory === 'cultural' || m.directory === 'publications') && m.id !== topId) ??
    (() => {
      const eligibleCult = data.cultural.find((e) => isEligibleEntry(e, campus, college) && e.id !== topId);
      if (eligibleCult) return toMatchItem('cultural', eligibleCult, 1, 'Explore a university cultural group');
      const eligiblePub = data.publications.find((e) => isEligibleEntry(e, campus, college) && e.id !== topId);
      if (eligiblePub) return toMatchItem('publications', eligiblePub, 1, 'Explore a student publication');
      return null;
    })();

  // Campus home base: always show matching student government & publication
  const homeGovEntry =
    (campus === 'Main Campus' && college && college !== UNDECIDED_COLLEGE
      ? data.governments.find((e) => e.college === college)
      : data.governments.find((e) => e.campus === campus && !e.college)) ??
    data.governments.find((e) => e.campus === campus) ??
    null;

  const homePubEntry =
    (campus === 'Main Campus' && college && college !== UNDECIDED_COLLEGE
      ? data.publications.find((e) => e.college === college)
      : data.publications.find((e) => e.campus === campus && !e.college)) ??
    data.publications.find((e) => e.campus === campus) ??
    null;

  return {
    topBranch,
    affinity,
    matches,
    wildcard,
    homeBase: {
      government: homeGovEntry
        ? toMatchItem('governments', homeGovEntry, 0, campus === 'Main Campus' && college && college !== UNDECIDED_COLLEGE ? 'Your college student council' : `${campus} student council`)
        : null,
      publication: homePubEntry
        ? toMatchItem('publications', homePubEntry, 0, campus === 'Main Campus' && college && college !== UNDECIDED_COLLEGE ? 'Your college publication' : `${campus} student publication`)
        : null,
    },
  };
}

export function encodeQuizState(state: QuizState): string {
  const params = new URLSearchParams();
  params.set('v', String(QUIZ_VERSION));
  if (state.campus) params.set('c', state.campus);
  if (state.campus === 'Main Campus' && state.college) params.set('col', state.college);
  if (state.program) params.set('p', state.program);
  const s1Str = (['A', 'B', 'C', 'D', 'E', 'F'] as BranchId[])
    .map((b) => String(state.s1[b] ?? 0))
    .join('');
  params.set('s1', s1Str);
  const s2Entries = Object.entries(state.s2)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([k, v]) => `${k}:${v}`)
    .join(',');
  if (s2Entries) params.set('s2', s2Entries);
  if (state.scopePreference !== 'none') params.set('sp', state.scopePreference);
  return params.toString();
}

export type DecodeResult =
  | { kind: 'empty' }
  | { kind: 'version-mismatch'; receivedVersion: string | null }
  | { kind: 'ok'; state: QuizState };

export function decodeQuizState(params: Pick<URLSearchParams, 'has' | 'get'>): DecodeResult {
  const hasQuizParams = ['v', 'c', 'col', 'p', 's1', 's2', 'sp'].some((k) => params.has(k));
  if (!hasQuizParams) return { kind: 'empty' };

  const v = params.get('v');
  if (v !== String(QUIZ_VERSION)) {
    return { kind: 'version-mismatch', receivedVersion: v };
  }

  const rawCampus = params.get('c') ?? '';
  const campus = (CANONICAL_CAMPUSES as readonly string[]).includes(rawCampus)
    ? (rawCampus as CanonicalCampus)
    : '';
  const rawCol = params.get('col') ?? '';
  const college =
    rawCol === UNDECIDED_COLLEGE || (CANONICAL_COLLEGES as readonly string[]).includes(rawCol)
      ? rawCol
      : '';

  const s1: Partial<Record<BranchId, AnswerValue>> = {};
  const s1Raw = params.get('s1') ?? '';
  const branches: BranchId[] = ['A', 'B', 'C', 'D', 'E', 'F'];
  for (let i = 0; i < branches.length; i++) {
    const ch = s1Raw[i];
    if (ch === '0' || ch === '1' || ch === '2') {
      s1[branches[i]!] = Number(ch) as AnswerValue;
    }
  }

  const s2: Record<string, AnswerValue> = {};
  const s2Raw = params.get('s2') ?? '';
  if (s2Raw) {
    for (const pair of s2Raw.split(',')) {
      const [id, val] = pair.split(':');
      if (id && (val === '0' || val === '1' || val === '2')) {
        s2[id] = Number(val) as AnswerValue;
      }
    }
  }

  const spRaw = params.get('sp');
  const scopePreference: ScopePreference =
    spRaw === 'college-based' || spRaw === 'university-wide' ? spRaw : 'none';

  const program = params.get('p') ?? '';

  return {
    kind: 'ok',
    state: { campus, college, program, s1, s2, scopePreference },
  };
}
