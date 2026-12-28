/// <reference types="bun" />
import { describe, expect, test } from 'bun:test';
import { createClient } from '@libsql/client';
import { readFileSync } from 'node:fs';
import {
  CANONICAL_CAMPUSES,
  CANONICAL_COLLEGES,
  CANONICAL_TYPES,
  isCanonicalCampus,
  isCanonicalCollege,
  isCanonicalType,
  normalizeCollegeString,
} from '../../src/lib/student-directory-enums';
import { catalogDefaults } from '../../src/lib/directory-columns';
import {
  parseDirectoryQueryParams,
  serializeDirectoryDetail,
  serializeDirectorySchema,
} from '../../src/lib/server/api-directories';
import type { DirectoryWithLayout } from '../../src/lib/server/repositories/directories';

describe('Student directory standardization (canonical enums & schemas)', () => {
  test('canonical enums contain expected values and normalize legacy college strings', () => {
    expect(CANONICAL_CAMPUSES).toEqual([
      'Main Campus',
      'Bustos Campus',
      'Hagonoy Campus',
      'Meneses Campus',
      'San Rafael Campus',
      'Sarmiento Campus',
    ]);
    expect(CANONICAL_TYPES).toEqual(['University-wide', 'College-based', 'Campus-specific']);
    expect(CANONICAL_COLLEGES).toContain('College of Architecture and Fine Arts (CAFA)');
    expect(CANONICAL_COLLEGES).toContain('College of Engineering (CoE)');
    expect(CANONICAL_COLLEGES).toContain('College of Social Sciences and Philosophy (CSSP)');
    expect(CANONICAL_COLLEGES).toContain('College of Sports, Exercise, and Recreation (CSER)');
    expect(CANONICAL_COLLEGES).toContain('College of Law (CLaw)');
    expect(CANONICAL_COLLEGES).toContain('Laboratory High School');

    expect(normalizeCollegeString('College of Fine Arts and Architecture (CAFA)')).toBe(
      'College of Architecture and Fine Arts (CAFA)',
    );
    expect(normalizeCollegeString('College of Engineering (COE)')).toBe(
      'College of Engineering (CoE)',
    );
    expect(normalizeCollegeString('College of Social Science and Philosophy (CSSP)')).toBe(
      'College of Social Sciences and Philosophy (CSSP)',
    );
    expect(normalizeCollegeString('College of Sports, Exercise, Recreation (CSER)')).toBe(
      'College of Sports, Exercise, and Recreation (CSER)',
    );
  });

  test('student-organizations.json seed uses zero drifted college strings and no out-of-scope fields', () => {
    const seed = JSON.parse(readFileSync('src/content/directories/student-organizations.json', 'utf8')) as {
      records: Array<Record<string, unknown> & { college?: { name: string; abbr: string } }>;
    };
    for (const record of seed.records) {
      expect(record).not.toHaveProperty('summary');
      expect(record).not.toHaveProperty('quiz_visible');
      expect(record).not.toHaveProperty('tags');
      if (record.college) {
        const formatted = `${record.college.name} (${record.college.abbr})`;
        expect(isCanonicalCollege(formatted)).toBe(true);
      }
    }
  });

  test('catalogDefaults expose consistent filterable campus, college, and type columns', () => {
    const pubCols = catalogDefaults['student-publications']!;
    expect(pubCols.filter((c) => c.filter).map((c) => c.key)).toEqual(['campus', 'type', 'college']);
    expect(pubCols.some((c) => c.key === 'category')).toBe(false);

    const culturalCols = catalogDefaults['student-cultural-groups']!;
    expect(culturalCols.filter((c) => c.filter).map((c) => c.key)).toEqual(['campus', 'type', 'category']);

    const orgCols = catalogDefaults['student-organizations']!;
    expect(orgCols.filter((c) => c.filter).map((c) => c.key)).toEqual(['campus', 'type', 'category', 'college']);

    const govCols = catalogDefaults['student-governments']!;
    expect(govCols.filter((c) => c.filter).map((c) => c.key)).toEqual(['campus', 'college']);
  });

  test('migration 0045 standardizes drifted rows idempotently and supports API filtering', async () => {
    const db = createClient({ url: ':memory:' });
    await db.execute(`CREATE TABLE directory_collections (slug TEXT PRIMARY KEY, columns_json TEXT NOT NULL)`);
    await db.execute(`CREATE TABLE directory_records (id TEXT PRIMARY KEY, directory_slug TEXT NOT NULL, data_json TEXT NOT NULL)`);

    await db.batch([
      {
        sql: 'INSERT INTO directory_collections VALUES (?, ?)',
        args: ['student-publications', JSON.stringify([{ key: 'name', label: 'Name', type: 'name', filter: false }, { key: 'category', label: 'Category', type: 'text', filter: true }])],
      },
      {
        sql: 'INSERT INTO directory_collections VALUES (?, ?)',
        args: ['student-cultural-groups', JSON.stringify([{ key: 'name', label: 'Name', type: 'name', filter: false }, { key: 'category', label: 'Category', type: 'text', filter: true }])],
      },
      {
        sql: 'INSERT INTO directory_records VALUES (?, ?, ?)',
        args: ['org-cafa', 'student-organizations', JSON.stringify({ id: 'org-cafa', name: 'CAFA Org', college: { name: 'College of Fine Arts and Architecture', abbr: 'CAFA' }, values: { campus: 'Main Campus', type: 'College-based', college: 'College of Fine Arts and Architecture (CAFA)' } })],
      },
      {
        sql: 'INSERT INTO directory_records VALUES (?, ?, ?)',
        args: ['org-coe', 'student-organizations', JSON.stringify({ id: 'org-coe', name: 'CoE Org', college: { name: 'College of Engineering', abbr: 'COE' }, values: { campus: 'Main Campus', type: 'College-based', college: 'College of Engineering (COE)' } })],
      },
      {
        sql: 'INSERT INTO directory_records VALUES (?, ?, ?)',
        args: ['org-cssp', 'student-organizations', JSON.stringify({ id: 'org-cssp', name: 'CSSP Org', college: { name: 'College of Social Science and Philosophy', abbr: 'CSSP' }, values: { campus: 'Main Campus', type: 'College-based', college: 'College of Social Science and Philosophy (CSSP)' } })],
      },
      {
        sql: 'INSERT INTO directory_records VALUES (?, ?, ?)',
        args: ['gov-cser', 'student-governments', JSON.stringify({ id: 'gov-cser', name: 'CSER LSC', values: { campus: 'Main Campus', college: 'College of Sports, Exercise, Recreation (CSER)' } })],
      },
      {
        sql: 'INSERT INTO directory_records VALUES (?, ?, ?)',
        args: ['pub-college', 'student-publications', JSON.stringify({ id: 'pub-college', name: 'CAFA Sketch', subtitle: 'College of Architecture and Fine Arts (CAFA)', category: 'College-based', values: { category: 'College-based', links: [] } })],
      },
      {
        sql: 'INSERT INTO directory_records VALUES (?, ?, ?)',
        args: ['pub-campus', 'student-publications', JSON.stringify({ id: 'pub-campus', name: 'The Forerunner', subtitle: 'Bustos Campus', category: 'Campus-specific', values: { category: 'Campus-specific', links: [] } })],
      },
      {
        sql: 'INSERT INTO directory_records VALUES (?, ?, ?)',
        args: ['pub-uni', 'student-publications', JSON.stringify({ id: 'pub-uni', name: 'Pacesetter', subtitle: 'Main Campus', category: 'University-wide', values: { category: 'University-wide', links: [] } })],
      },
      {
        sql: 'INSERT INTO directory_records VALUES (?, ?, ?)',
        args: ['cult-1', 'student-cultural-groups', JSON.stringify({ id: 'cult-1', name: 'Symphonic Band', category: 'Music', values: { category: 'Music', links: [] } })],
      },
    ]);

    const sql = readFileSync('drizzle/0045_standardize_student_directories.sql', 'utf8');
    const stmts = sql.split('--> statement-breakpoint').map((s) => s.trim()).filter(Boolean);
    // Run twice to assert idempotency
    for (let pass = 0; pass < 2; pass++) {
      for (const stmt of stmts) await db.execute(stmt);
    }

    const rows = await db.execute('SELECT id, directory_slug, data_json FROM directory_records ORDER BY id');
    const byId = new Map(rows.rows.map((r) => [String(r.id), JSON.parse(String(r.data_json))]));

    expect(byId.get('org-cafa').values.college).toBe('College of Architecture and Fine Arts (CAFA)');
    expect(byId.get('org-cafa').college.name).toBe('College of Architecture and Fine Arts');
    expect(byId.get('org-coe').values.college).toBe('College of Engineering (CoE)');
    expect(byId.get('org-coe').college.abbr).toBe('CoE');
    expect(byId.get('org-cssp').values.college).toBe('College of Social Sciences and Philosophy (CSSP)');
    expect(byId.get('gov-cser').values.college).toBe('College of Sports, Exercise, and Recreation (CSER)');

    expect(byId.get('pub-college')).not.toHaveProperty('category');
    expect(byId.get('pub-college').values).toMatchObject({
      campus: 'Main Campus',
      type: 'College-based',
      college: 'College of Architecture and Fine Arts (CAFA)',
    });
    expect(byId.get('pub-campus').values).toMatchObject({
      campus: 'Bustos Campus',
      type: 'Campus-specific',
      college: '',
    });
    expect(byId.get('pub-uni').values).toMatchObject({
      campus: 'Main Campus',
      type: 'University-wide',
      college: '',
    });

    expect(byId.get('cult-1').values).toMatchObject({
      campus: 'Main Campus',
      type: 'University-wide',
      category: 'Music',
    });

    for (const data of byId.values()) {
      expect(data).not.toHaveProperty('summary');
      expect(data).not.toHaveProperty('quiz_visible');
      expect(data).not.toHaveProperty('tags');
      if (data.values?.campus) expect(isCanonicalCampus(data.values.campus)).toBe(true);
      if (data.values?.type) expect(isCanonicalType(data.values.type)).toBe(true);
      if (data.values?.college) expect(isCanonicalCollege(data.values.college)).toBe(true);
    }

    // Verify API schema and ?campus= / ?college= / ?type= filtering on student-publications
    const pubDir = {
      isCustom: true,
      slug: 'student-publications',
      title: 'Student Publications',
      description: 'Official student publications.',
      icon: 'publications',
      updatedDate: new Date('2026-12-28'),
      sources: [],
      notes: '',
      columns: catalogDefaults['student-publications']!,
      records: ['pub-college', 'pub-campus', 'pub-uni'].map((id) => ({
        ...byId.get(id),
        aliases: [],
        links: [],
      })),
    } as unknown as DirectoryWithLayout;

    const schema = serializeDirectorySchema(pubDir);
    expect(schema.schema.fields.filter((f) => f.filterable).map((f) => f.key)).toEqual([
      'campus',
      'type',
      'college',
    ]);

    const parsed = parseDirectoryQueryParams(
      new URL('https://geary.bulsu.tools/api/v1/directories/student-publications?campus=Bustos+Campus&type=Campus-specific'),
      pubDir,
    );
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      const filtered = serializeDirectoryDetail(pubDir, parsed.options);
      expect(filtered.entries.map((e) => e.id)).toEqual(['pub-campus']);
    }

    db.close();
  });
});
