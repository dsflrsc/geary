-- Standardize schemas and canonical campus/college/type values across the four student directories.
-- Out of scope (deliberately excluded): summary, quiz_visible, tags.

-- 1. Update directory_collections.columns_json for student-publications (category -> type, add campus & college)
UPDATE directory_collections
SET columns_json = '[{"key":"name","label":"Name","type":"name","filter":false},{"key":"campus","label":"Campus","type":"text","filter":true},{"key":"type","label":"Type","type":"text","filter":true},{"key":"college","label":"College","type":"text","filter":true},{"key":"links","label":"Links","type":"links","filter":false}]'
WHERE slug = 'student-publications';--> statement-breakpoint

-- 2. Update directory_collections.columns_json for student-cultural-groups (add campus & type, keep category)
UPDATE directory_collections
SET columns_json = '[{"key":"name","label":"Name","type":"name","filter":false},{"key":"campus","label":"Campus","type":"text","filter":true},{"key":"type","label":"Type","type":"text","filter":true},{"key":"category","label":"Category","type":"text","filter":true},{"key":"links","label":"Links","type":"links","filter":false}]'
WHERE slug = 'student-cultural-groups';--> statement-breakpoint

-- 3. Update student-organizations college strings (values.college, college.name, college.abbr) to canonical values
UPDATE directory_records
SET data_json = replace(
  replace(
    replace(
      replace(
        replace(
          data_json,
          'College of Fine Arts and Architecture (CAFA)',
          'College of Architecture and Fine Arts (CAFA)'
        ),
        '"College of Fine Arts and Architecture"',
        '"College of Architecture and Fine Arts"'
      ),
      'College of Engineering (COE)',
      'College of Engineering (CoE)'
    ),
    '"abbr":"COE"',
    '"abbr":"CoE"'
  ),
  'College of Social Science and Philosophy',
  'College of Social Sciences and Philosophy'
)
WHERE directory_slug = 'student-organizations'
  AND (
    data_json LIKE '%College of Fine Arts and Architecture%'
    OR data_json LIKE '%College of Engineering (COE)%'
    OR data_json LIKE '%"abbr":"COE"%'
    OR data_json LIKE '%College of Social Science and Philosophy%'
  );--> statement-breakpoint

-- 4. Update student-governments CSER college string to include "and" (matches official name)
UPDATE directory_records
SET data_json = replace(
  data_json,
  'College of Sports, Exercise, Recreation (CSER)',
  'College of Sports, Exercise, and Recreation (CSER)'
)
WHERE directory_slug = 'student-governments'
  AND data_json LIKE '%College of Sports, Exercise, Recreation (CSER)%';--> statement-breakpoint

-- 5. Migrate student-publications: move category -> type, remove category, populate campus & college from subtitle
UPDATE directory_records
SET data_json = json_remove(
  json_set(
    data_json,
    '$.values.type',
    COALESCE(
      NULLIF(trim(json_extract(data_json, '$.values.type')), ''),
      NULLIF(trim(json_extract(data_json, '$.values.category')), ''),
      NULLIF(trim(json_extract(data_json, '$.category')), '')
    ),
    '$.values.campus',
    CASE
      WHEN json_extract(data_json, '$.subtitle') IN (
        'Main Campus',
        'Bustos Campus',
        'Hagonoy Campus',
        'Meneses Campus',
        'San Rafael Campus',
        'Sarmiento Campus'
      ) THEN json_extract(data_json, '$.subtitle')
      ELSE COALESCE(NULLIF(trim(json_extract(data_json, '$.values.campus')), ''), 'Main Campus')
    END,
    '$.values.college',
    CASE
      WHEN json_extract(data_json, '$.subtitle') IN (
        'Main Campus',
        'Bustos Campus',
        'Hagonoy Campus',
        'Meneses Campus',
        'San Rafael Campus',
        'Sarmiento Campus'
      ) THEN ''
      ELSE COALESCE(NULLIF(trim(json_extract(data_json, '$.values.college')), ''), trim(json_extract(data_json, '$.subtitle')), '')
    END
  ),
  '$.category',
  '$.values.category'
)
WHERE directory_slug = 'student-publications';--> statement-breakpoint

-- 6. Migrate student-cultural-groups: default existing entries to Main Campus / University-wide, preserve category
UPDATE directory_records
SET data_json = json_set(
  data_json,
  '$.values.campus',
  COALESCE(NULLIF(trim(json_extract(data_json, '$.values.campus')), ''), 'Main Campus'),
  '$.values.type',
  COALESCE(NULLIF(trim(json_extract(data_json, '$.values.type')), ''), 'University-wide')
)
WHERE directory_slug = 'student-cultural-groups';
