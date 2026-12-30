/// <reference types="bun" />
import { describe, expect, test } from 'bun:test';
import {
  EXCLUDED_ORG_CATEGORY,
  QUIZ_VERSION,
  UNDECIDED_COLLEGE,
  computeQuizResults,
  decodeQuizState,
  encodeQuizState,
  getProgramsForSelection,
  getStage2Questions,
  getTopBranches,
  type CommunityDirectoriesData,
  type QuizState,
} from '../../src/data/community-quiz/v1';

const CICT = 'College of Information and Communications Technology (CICT)';
const COE = 'College of Engineering (CoE)';

const mockData: CommunityDirectoriesData = {
  lastUpdated: '2026-12-28',
  organizations: [
    {
      id: 'swits',
      name: 'Society for the Welfare of Information Technology Students',
      subtitle: 'SWITS',
      campus: 'Main Campus',
      college: CICT,
      type: 'College-based',
      category: 'Computing and IT',
    },
    {
      id: 'pice',
      name: 'PICE BulSU SC',
      campus: 'Main Campus',
      college: COE,
      type: 'College-based',
      category: 'Engineering and Industrial Technology',
    },
    {
      id: 'bulsu-msc',
      name: 'BulSU MSC',
      campus: 'Main Campus',
      college: '',
      type: 'University-wide',
      category: 'Computing and IT',
    },
    {
      id: 'apo',
      name: 'Alpha Phi Omega',
      campus: 'Main Campus',
      college: '',
      type: 'University-wide',
      category: EXCLUDED_ORG_CATEGORY,
    },
    {
      id: 'asics-bustos',
      name: 'ASICS',
      campus: 'Bustos Campus',
      college: '',
      type: 'Campus-specific',
      category: 'Computing and IT',
    },
    {
      id: 'entablado-org',
      name: 'Dance Crew',
      campus: 'Main Campus',
      college: '',
      type: 'University-wide',
      category: 'Dance and Performing Arts',
    },
    {
      id: 'kkb',
      name: 'KKB',
      campus: 'Main Campus',
      college: '',
      type: 'University-wide',
      category: 'Spiritual',
    },
  ],
  cultural: [
    {
      id: 'entablado',
      name: 'Entablado',
      campus: 'Main Campus',
      type: 'University-wide',
      category: 'Theater',
    },
    {
      id: 'saring-himig',
      name: 'Saring Himig',
      campus: 'Main Campus',
      type: 'University-wide',
      category: 'Music',
    },
  ],
  publications: [
    {
      id: 'cursor',
      name: 'CURSOR Publication',
      campus: 'Main Campus',
      college: CICT,
      type: 'College-based',
    },
    {
      id: 'engineers-pub',
      name: 'The Engineers Publication',
      campus: 'Main Campus',
      college: COE,
      type: 'College-based',
    },
    {
      id: 'forerunner',
      name: 'The Forerunner',
      campus: 'Bustos Campus',
      college: '',
      type: 'Campus-specific',
    },
    {
      id: 'pacesetter',
      name: 'Pacesetter',
      campus: 'Main Campus',
      college: '',
      type: 'University-wide',
    },
  ],
  governments: [
    {
      id: 'cict-lsc',
      name: 'CICT LSC',
      campus: 'Main Campus',
      college: CICT,
    },
    {
      id: 'coe-lsc',
      name: 'CoE LSC',
      campus: 'Main Campus',
      college: COE,
    },
    {
      id: 'bustos-lsc',
      name: 'Bustos Campus LSC',
      campus: 'Bustos Campus',
      college: '',
    },
  ],
};

describe('Find Your Community quiz (v1)', () => {
  test('never returns College-based orgs, councils, or publications from another college on Main Campus', () => {
    const state: QuizState = {
      campus: 'Main Campus',
      college: CICT,
      s1: { A: 0, B: 2, C: 2, D: 2, E: 0, F: 0 },
      s2: { C1: 2, C4: 2, B1: 2, D2: 2 },
      scopePreference: 'none',
    };
    const res = computeQuizResults(mockData, state);
    const ids = res.matches.map((m) => m.id);

    expect(ids).toContain('swits');
    expect(ids).toContain('bulsu-msc');
    expect(ids).toContain('cursor');
    expect(ids).toContain('cict-lsc');
    expect(ids).toContain('pacesetter');

    expect(ids).not.toContain('pice');
    expect(ids).not.toContain('engineers-pub');
    expect(ids).not.toContain('coe-lsc');
    expect(ids).not.toContain('asics-bustos');
    expect(ids).not.toContain('forerunner');
    expect(ids).not.toContain('bustos-lsc');

    expect(res.homeBase.government?.id).toBe('cict-lsc');
    expect(res.homeBase.publication?.id).toBe('cursor');
  });

  test('never includes Fraternities and Sororities in quiz results', () => {
    const state: QuizState = {
      campus: 'Main Campus',
      college: UNDECIDED_COLLEGE,
      s1: { A: 2, B: 2, C: 2, D: 2, E: 2, F: 2 },
      s2: {},
      scopePreference: 'none',
    };
    const res = computeQuizResults(mockData, state);
    expect(res.matches.some((m) => m.category === EXCLUDED_ORG_CATEGORY)).toBe(false);
    expect(res.matches.some((m) => m.id === 'apo')).toBe(false);
  });

  test('triggering Branch A includes Theater and Branch E includes Spiritual (zero dropped cards)', () => {
    const qs = getStage2Questions(['A', 'E'], UNDECIDED_COLLEGE);
    const ids = qs.map((q) => q.id);
    expect(ids).toEqual(['A1', 'A2', 'A3', 'E1', 'E2', 'E3']);

    const theaterCard = qs.find((q) => q.id === 'A3');
    expect(theaterCard?.targets.culturalCategories).toContain('Theater');

    const spiritualCard = qs.find((q) => q.id === 'E3');
    expect(spiritualCard?.targets.orgCategories).toContain('Spiritual');

    // Undecided Branch C shows 3 cards; matching college puts its card first
    const cUndecided = getStage2Questions(['C'], UNDECIDED_COLLEGE);
    expect(cUndecided).toHaveLength(3);
    const cCict = getStage2Questions(['C'], CICT);
    expect(cCict[0]?.id).toBe('C1');
    expect(cCict).toHaveLength(3);

    // All No falls back to C and D
    expect(getTopBranches({ A: 0, B: 0, C: 0, D: 0, E: 0, F: 0 })).toEqual(['C', 'D']);
  });

  test('share URL encoding and decoding handle version mismatches safely without org IDs', () => {
    const state: QuizState = {
      campus: 'Main Campus',
      college: CICT,
      s1: { A: 2, B: 1, C: 0, D: 2, E: 0, F: 1 },
      s2: { A3: 2 },
      scopePreference: 'university-wide',
    };
    const qs = encodeQuizState(state);
    expect(qs).toContain(`v=${QUIZ_VERSION}`);
    expect(qs).not.toContain('swits');
    expect(qs).not.toContain('entablado');

    const ok = decodeQuizState(new URLSearchParams(qs));
    expect(ok.kind).toBe('ok');
    if (ok.kind === 'ok') {
      expect(ok.state.campus).toBe('Main Campus');
      expect(ok.state.college).toBe(CICT);
      expect(ok.state.s1.A).toBe(2);
      expect(ok.state.s2.A3).toBe(2);
      expect(ok.state.scopePreference).toBe('university-wide');
    }

    expect(decodeQuizState(new URLSearchParams('v=99&c=Main+Campus&s1=222222'))).toEqual({
      kind: 'version-mismatch',
      receivedVersion: '99',
    });
    expect(decodeQuizState(new URLSearchParams('c=Main+Campus&s1=222222'))).toEqual({
      kind: 'version-mismatch',
      receivedVersion: null,
    });
    expect(decodeQuizState(new URLSearchParams(''))).toEqual({ kind: 'empty' });
  });

  test('satellite campuses exclude University-wide entries and only return exact campus matches', () => {
    const state: QuizState = {
      campus: 'Bustos Campus',
      college: '',
      s1: { A: 0, B: 2, C: 2, D: 2, E: 0, F: 0 },
      s2: { C1: 2, B1: 2, D2: 2 },
      scopePreference: 'none',
    };
    const res = computeQuizResults(mockData, state);
    const ids = res.matches.map((m) => m.id);

    expect(ids).toContain('asics-bustos');
    expect(ids).toContain('forerunner');
    expect(ids).toContain('bustos-lsc');

    expect(ids).not.toContain('bulsu-msc');
    expect(ids).not.toContain('pacesetter');
    expect(ids).not.toContain('entablado');
    expect(ids).not.toContain('saring-himig');
    expect(ids).not.toContain('swits');
  });

  test('filters programs by campus/college and boosts program-matched organizations', () => {
    const programs = [
      { id: 'mal-it', name: 'BS Information Technology', campus: 'Malolos', group: 'College of Information & Communications Technology (CICT)' },
      { id: 'mal-ce', name: 'BS Civil Engineering', campus: 'Malolos', group: 'College of Engineering (COE)' },
      { id: 'bus-it', name: 'BS Information Technology', campus: 'Bustos', group: 'College of Information & Communications Technology (CICT)' },
    ];

    expect(getProgramsForSelection(programs, 'Main Campus', CICT).map((p) => p.id)).toEqual(['mal-it']);
    expect(getProgramsForSelection(programs, 'Main Campus', UNDECIDED_COLLEGE)).toEqual([]);
    expect(getProgramsForSelection(programs, 'Bustos Campus', '').map((p) => p.id)).toEqual(['bus-it']);

    const res = computeQuizResults(
      { ...mockData, programs },
      {
        campus: 'Main Campus',
        college: CICT,
        program: 'BS Information Technology',
        s1: { A: 0, B: 0, C: 2, D: 0, E: 0, F: 0 },
        s2: { C1: 2 },
        scopePreference: 'none',
      },
    );
    expect(res.matches[0]?.id).toBe('swits');
    expect(res.matches[0]?.reason).toContain('BS Information Technology');
  });

  test('never leaks unasked Stage 1 C categories or overrides Stage 2 No answers', () => {
    const menesesData: CommunityDirectoriesData = {
      organizations: [
        { id: 'csbyte', name: 'CSBYTE', campus: 'Meneses Campus', type: 'Campus-specific', category: 'Computing and IT' },
        { id: 'baorg', name: 'BA Org', campus: 'Meneses Campus', type: 'Campus-specific', category: 'Business, Finance, and Marketing' },
        { id: 'aits', name: 'AITS', campus: 'Meneses Campus', type: 'Campus-specific', category: 'Engineering and Industrial Technology' },
        { id: 'cehm', name: 'CEHM', campus: 'Meneses Campus', type: 'Campus-specific', category: 'Hospitality, Tourism, and Culinary' },
        { id: 'kapinas', name: 'KapinasFil', campus: 'Meneses Campus', type: 'Campus-specific', category: 'Humanities, Law, and Social Sciences' },
        { id: 'sipnayan', name: 'Sipnayan', campus: 'Meneses Campus', type: 'Campus-specific', category: 'Science and Mathematics' },
        { id: 'seed', name: 'SEED', campus: 'Meneses Campus', type: 'Campus-specific', category: 'Education and Teaching' },
        { id: 'woodpushers', name: 'Bulakan Wood Pushers', campus: 'Meneses Campus', type: 'Campus-specific', category: 'Sports, Fitness, and Esports' },
      ],
      cultural: [],
      publications: [],
      governments: [],
      lastUpdated: null,
    };

    const res = computeQuizResults(menesesData, {
      campus: 'Meneses Campus',
      college: '',
      program: 'BS Information Technology',
      s1: { A: 0, B: 0, C: 2, D: 0, E: 0, F: 2 },
      s2: { C1: 2, C2: 2, C3: 2, F1: 2, F2: 2 },
      scopePreference: 'none',
    });
    const ids = res.matches.map((m) => m.id);
    expect(ids).toContain('csbyte');
    expect(ids).toContain('baorg');
    expect(ids).toContain('woodpushers');
    expect(ids).not.toContain('aits');
    expect(ids).not.toContain('cehm');
    expect(ids).not.toContain('kapinas');
    expect(ids).not.toContain('sipnayan');
    expect(ids).not.toContain('seed');

    // Non-triggered Branch C (#3+) also must not broadcast to all 9 academic categories
    const cThird = computeQuizResults(menesesData, {
      campus: 'Meneses Campus',
      college: '',
      s1: { A: 2, B: 2, C: 2, D: 0, E: 0, F: 0 },
      s2: { A1: 0, A2: 0, A3: 0, B1: 0, B2: 0 },
      scopePreference: 'none',
    });
    expect(cThird.matches).toEqual([]);

    // Stage 2 No overrides Stage 1 Yes for triggered Branch A
    const theaterOff = computeQuizResults(mockData, {
      campus: 'Main Campus',
      college: UNDECIDED_COLLEGE,
      s1: { A: 2, B: 0, C: 0, D: 0, E: 0, F: 0 },
      s2: { A1: 2, A2: 0, A3: 0 },
      scopePreference: 'none',
    });
    expect(theaterOff.matches.map((m) => m.id)).toContain('saring-himig');
    expect(theaterOff.matches.map((m) => m.id)).not.toContain('entablado');

    // Satellite program seeds Branch C Stage 2 when college is empty
    const seeded = getStage2Questions(['C'], '', 'BS Hospitality Management');
    expect(seeded[0]?.id).toBe('C9');
  });
});
