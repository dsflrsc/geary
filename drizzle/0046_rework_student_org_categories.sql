-- Rework student-organizations categories (preserves canonical campus, type, and college values).

UPDATE directory_records
SET data_json = json_set(data_json, '$.category', 'Architecture, Design, and Fine Arts', '$.values.category', 'Architecture, Design, and Fine Arts')
WHERE directory_slug = 'student-organizations'
  AND json_extract(data_json, '$.id') IN ('adcore', 'asaphil-inc-bulsu', 'clas-bsu', 'jrpia-bulsu', 'uapsa-bulsu', 'adguild');--> statement-breakpoint

UPDATE directory_records
SET data_json = json_set(data_json, '$.category', 'Business, Finance, and Marketing', '$.values.category', 'Business, Finance, and Marketing')
WHERE directory_slug = 'student-organizations'
  AND json_extract(data_json, '$.id') IN ('abacus', 'abes', 'aise', 'business-administration-organization', 'fmso', 'jfinex-sc', 'jobs', 'life', 'mmso', 'sc-jma', 'jeo-bulsu-main', 'jfinex-bulsu', 'jpia-bulsu', 'sye', 'cybl-bulsu-jma', 'enactus-bulsu-chapter', 'hult-prize-bulsu');--> statement-breakpoint

UPDATE directory_records
SET data_json = json_set(data_json, '$.category', 'Computing and IT', '$.values.category', 'Computing and IT')
WHERE directory_slug = 'student-organizations'
  AND json_extract(data_json, '$.id') IN ('asics', 'cs-byte', 'elites', 'insight', 'poshed', 'aws-sbg-bulsu', 'bliss', 'is3', 'swits', 'tpl', 'bulsu-msc', 'compsciety');--> statement-breakpoint

UPDATE directory_records
SET data_json = json_set(data_json, '$.category', 'Dance and Performing Arts', '$.values.category', 'Dance and Performing Arts')
WHERE directory_slug = 'student-organizations'
  AND json_extract(data_json, '$.id') IN ('bulsu-hagonoy-culture-dance-and-performing-arts', 'krung-crew', 'the-life-spectra-dance-troupe', 'cm', 'frx', 'chtm-tigers-crew', 'pmas', 'sse');--> statement-breakpoint

UPDATE directory_records
SET data_json = json_set(data_json, '$.category', 'Education and Teaching', '$.values.category', 'Education and Teaching')
WHERE directory_slug = 'student-organizations'
  AND json_extract(data_json, '$.id') IN ('afea', 'glee', 'mean', 'plumap', 'see', 'seed', 'sfed', 'somaphed', 'yes', 'aeces', 'asm', 'kapimapa', 'mms', 'morfeme', 'samafil', 'seeds', 'smmes', 'sotles', 'univedcom');--> statement-breakpoint

UPDATE directory_records
SET data_json = json_set(data_json, '$.category', 'Engineering and Industrial Technology', '$.values.category', 'Engineering and Industrial Technology')
WHERE directory_slug = 'student-organizations'
  AND json_extract(data_json, '$.id') IN ('aits', 'aies', 'asset', 'artisan', 'fipo', 'icpep-se-bc', 'icpep-se', 'aats', 'aeysi-bulsu', 'aimees', 'cads', 'cit-creativ', 'fufas', 'icpepse-bulsu-main', 'ieee-bulsu-sb', 'iecep-bulsu-sc', 'iiee-bulsu-sc', 'isie-bulsu', 'pice-bulsu-sc', 'psme-bulsu-sc', 'sme-bulsu-sc', 'smts', 'spice', 'to', 'teecs');--> statement-breakpoint

UPDATE directory_records
SET data_json = json_set(data_json, '$.category', 'Fraternities and Sororities', '$.values.category', 'Fraternities and Sororities')
WHERE directory_slug = 'student-organizations'
  AND json_extract(data_json, '$.id') IN ('alpha-phi-omega-a-epsilon-kappa-chapter', 'alpha-sigma-phi-beta-chi-chapter-bulsu', 'oro');--> statement-breakpoint

UPDATE directory_records
SET data_json = json_set(data_json, '$.category', 'Gaming, Hobbies, and Fandom', '$.values.category', 'Gaming, Hobbies, and Fandom')
WHERE directory_slug = 'student-organizations'
  AND json_extract(data_json, '$.id') IN ('bulsu-top');--> statement-breakpoint

UPDATE directory_records
SET data_json = json_set(data_json, '$.category', 'Health and Allied Sciences', '$.values.category', 'Health and Allied Sciences')
WHERE directory_slug = 'student-organizations'
  AND json_extract(data_json, '$.id') IN ('leaph', 'lingap', 'mlsss-san-rafael-campus', 'cortex', 'ks', 'mlsss');--> statement-breakpoint

UPDATE directory_records
SET data_json = json_set(data_json, '$.category', 'Hospitality, Tourism, and Culinary', '$.values.category', 'Hospitality, Tourism, and Culinary')
WHERE directory_slug = 'student-organizations'
  AND json_extract(data_json, '$.id') IN ('abatharm', 'atlas', 'cehm', 'shatmo', 'best', 'charms', 'fast');--> statement-breakpoint

UPDATE directory_records
SET data_json = json_set(data_json, '$.category', 'Humanities, Law, and Social Sciences', '$.values.category', 'Humanities, Law, and Social Sciences')
WHERE directory_slug = 'student-organizations'
  AND json_extract(data_json, '$.id') IN ('kapisanan-ng-mga-nagpapakadalubhasa-sa-filipino', 'lfc', 'mahusayk', 'samanfil', 'alpas', 'css', 'lms', 'pages', 'sak');--> statement-breakpoint

UPDATE directory_records
SET data_json = json_set(data_json, '$.category', 'Media, Film, and Communication', '$.values.category', 'Media, Film, and Communication')
WHERE directory_slug = 'student-organizations'
  AND json_extract(data_json, '$.id') IN ('cmh', 'journsoc', 'bc', 'bulsu-tv');--> statement-breakpoint

UPDATE directory_records
SET data_json = json_set(data_json, '$.category', 'Mental Health and Wellness', '$.values.category', 'Mental Health and Wellness')
WHERE directory_slug = 'student-organizations'
  AND json_extract(data_json, '$.id') IN ('cpw-kalasag', 'bulsu-a-pfam');--> statement-breakpoint

UPDATE directory_records
SET data_json = json_set(data_json, '$.category', 'Music and Bands', '$.values.category', 'Music and Bands')
WHERE directory_slug = 'student-organizations'
  AND json_extract(data_json, '$.id') IN ('bagwis-ng-wani', 'himig-hiraya', 's-o-m-e', 'cs-band', 'calibrated', 'cit-band', 'cssp-band', 'lungs', 'the-magnates-band', 'tara', 'romasu');--> statement-breakpoint

UPDATE directory_records
SET data_json = json_set(data_json, '$.category', 'Science and Mathematics', '$.values.category', 'Science and Mathematics')
WHERE directory_slug = 'student-organizations'
  AND json_extract(data_json, '$.id') IN ('omg', 'scire', 'sipnayan-society', 'saribuhay', 'safp', 'us3', 'biosoc', 'ffts', 'mathsoc', 'paft-bulsu-chapter', 'jares', 'minds');--> statement-breakpoint

UPDATE directory_records
SET data_json = json_set(data_json, '$.category', 'Sports, Fitness, and Esports', '$.values.category', 'Sports, Fitness, and Esports')
WHERE directory_slug = 'student-organizations'
  AND json_extract(data_json, '$.id') IN ('bwp', 'stellar-esports', 'lsfa');
