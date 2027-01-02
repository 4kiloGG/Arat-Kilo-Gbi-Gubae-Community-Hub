-- Safe, repeatable Phase 1 seed data.
-- Sample content stays unpublished/private until reviewed by its owning ክፍል.
BEGIN;

INSERT INTO gg.divisions (slug, name_am, sort_order)
VALUES
  ('members-care', 'አባላት እንክብካቤ ክፍል', 1),
  ('apologetics', 'እቅበተ እምነት ክፍል', 2),
  ('batch', 'ባች ክፍል', 3),
  ('vocation-charity', 'ሙያ እና በጎ አድራጎት ክፍል', 4),
  ('development', 'ልማት ክፍል', 5),
  ('information', 'መረጃ ክፍል', 6),
  ('communication', 'ግንኙነት ክፍል', 7),
  ('language-special-needs', 'ቋንቋ እና ልዩ ፍላጎት', 8),
  ('finance-property', 'ሒሳብ እና ንብረት ክፍል', 9),
  ('mezmur', 'መዝሙር ክፍል', 10),
  ('education', 'ትምህርት ክፍል', 11),
  ('audit', 'ኦዲት ክፍል', 12)
ON CONFLICT (slug) DO UPDATE
SET name_am = EXCLUDED.name_am,
    sort_order = EXCLUDED.sort_order;

WITH child_divisions(parent_slug, slug, name_am, sort_order) AS (
  VALUES
    ('apologetics', 'apologetics-bete-hesasiyan', 'ቤተ ኃሳስያን', 1),
    ('apologetics', 'apologetics-bete-metsihaf', 'ቤተ መጽሐፍ ቅዱስ', 2),
    ('batch', 'batch-media', 'ሚዲያ ክፍል', 1),
    ('batch', 'batch-mobilization', 'ቅስቀሳ ክፍል', 2),
    ('batch', 'batch-venue-preparation', 'ቦታ ዝግጅት ክፍል', 3),
    ('batch', 'batch-tsiwa', 'ጽዋ ክፍል', 4),
    ('batch', 'batch-representatives', 'የ1ኛ–4ኛ ዓመት ባች ተወካዮች', 5),
    ('finance-property', 'finance-budget', 'የሒሳብና በጀት ክፍል', 1),
    ('finance-property', 'property', 'የንብረት ክፍል', 2),
    ('communication', 'communication-educational', 'የትምህርታዊ አገልግሎት', 1),
    ('communication', 'communication-professional', 'የሙያዊ አገልግሎት', 2),
    ('communication', 'communication-alumni', 'የቀድሞ ምሩቃን ማስተባበርያ', 3),
    ('communication', 'communication-apostolic', 'የሐዋርያዊ አገልግሎት', 4)
)
INSERT INTO gg.divisions (parent_id, slug, name_am, sort_order)
SELECT parent.id, child.slug, child.name_am, child.sort_order
FROM child_divisions AS child
JOIN gg.divisions AS parent ON parent.slug = child.parent_slug
ON CONFLICT (slug) DO UPDATE
SET parent_id = EXCLUDED.parent_id,
    name_am = EXCLUDED.name_am,
    sort_order = EXCLUDED.sort_order;

INSERT INTO gg.events (division_id, title, category, recurrence, is_public)
SELECT division.id, '[Seed sample] Program draft', 'other', 'none', false
FROM gg.divisions AS division
WHERE division.slug = 'batch'
  AND NOT EXISTS (
    SELECT 1 FROM gg.events WHERE title = '[Seed sample] Program draft'
  );

INSERT INTO gg.resources (category, title, description, is_available, is_published)
SELECT 'spiritual', '[Seed sample] Spiritual resource', 'Seed-only placeholder; replace with approved content.', true, false
WHERE NOT EXISTS (
  SELECT 1 FROM gg.resources WHERE title = '[Seed sample] Spiritual resource'
);

INSERT INTO gg.resources (category, title, description, is_available, is_published)
SELECT 'academic', '[Seed sample] Academic resource', 'Seed-only placeholder; replace with approved content.', true, false
WHERE NOT EXISTS (
  SELECT 1 FROM gg.resources WHERE title = '[Seed sample] Academic resource'
);

INSERT INTO gg.hymns (title, is_featured, is_published)
SELECT '[Seed sample] Hymn entry', false, false
WHERE NOT EXISTS (
  SELECT 1 FROM gg.hymns WHERE title = '[Seed sample] Hymn entry'
);

COMMIT;
