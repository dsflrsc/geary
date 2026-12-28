export const STUDENT_DIRECTORY_SLUGS = [
  'student-cultural-groups',
  'student-governments',
  'student-organizations',
  'student-publications',
] as const;

export type StudentDirectorySlug = (typeof STUDENT_DIRECTORY_SLUGS)[number];

export const CANONICAL_CAMPUSES = [
  'Main Campus',
  'Bustos Campus',
  'Hagonoy Campus',
  'Meneses Campus',
  'San Rafael Campus',
  'Sarmiento Campus',
] as const;

export type CanonicalCampus = (typeof CANONICAL_CAMPUSES)[number];

export const CANONICAL_TYPES = [
  'University-wide',
  'College-based',
  'Campus-specific',
] as const;

export type CanonicalStudentType = (typeof CANONICAL_TYPES)[number];

export const CANONICAL_COLLEGES = [
  'College of Architecture and Fine Arts (CAFA)',
  'College of Arts and Letters (CAL)',
  'College of Business Education and Accountancy (CBEA)',
  'College of Criminal Justice Education (CCJE)',
  'College of Engineering (CoE)',
  'College of Hospitality and Tourism Management (CHTM)',
  'College of Industrial Technology (CIT)',
  'College of Information and Communications Technology (CICT)',
  'College of Law (CLaw)',
  'College of Nursing (CON)',
  'College of Professional Teacher Education (CPTEd)',
  'College of Science (CS)',
  'College of Social Sciences and Philosophy (CSSP)',
  'College of Sports, Exercise, and Recreation (CSER)',
  'Laboratory High School',
] as const;

export type CanonicalCollege = (typeof CANONICAL_COLLEGES)[number];

export const COLLEGE_NORMALIZATION_MAP: Readonly<Record<string, CanonicalCollege>> = {
  'College of Fine Arts and Architecture (CAFA)': 'College of Architecture and Fine Arts (CAFA)',
  'College of Engineering (COE)': 'College of Engineering (CoE)',
  'College of Social Science and Philosophy (CSSP)': 'College of Social Sciences and Philosophy (CSSP)',
  'College of Sports, Exercise, Recreation (CSER)': 'College of Sports, Exercise, and Recreation (CSER)',
  'College of Sports, Exercise, & Recreation (CSER)': 'College of Sports, Exercise, and Recreation (CSER)',
};

const CANONICAL_CAMPUS_SET: ReadonlySet<string> = new Set(CANONICAL_CAMPUSES);
const CANONICAL_TYPE_SET: ReadonlySet<string> = new Set(CANONICAL_TYPES);
const CANONICAL_COLLEGE_SET: ReadonlySet<string> = new Set(CANONICAL_COLLEGES);

export function isCanonicalCampus(value: string): value is CanonicalCampus {
  return CANONICAL_CAMPUS_SET.has(value);
}

export function isCanonicalType(value: string): value is CanonicalStudentType {
  return CANONICAL_TYPE_SET.has(value);
}

export function isCanonicalCollege(value: string): value is CanonicalCollege {
  return CANONICAL_COLLEGE_SET.has(value);
}

export function normalizeCollegeString(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  return COLLEGE_NORMALIZATION_MAP[trimmed] ?? trimmed;
}
