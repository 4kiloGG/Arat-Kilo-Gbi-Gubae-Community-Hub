-- Run as the Supabase database owner after enabling Supabase Storage.
-- Public access is read-only; upload policies are intentionally not created here.
INSERT INTO storage.buckets (id, name, public)
VALUES
  ('gallery', 'gallery', true),
  ('posters', 'posters', true),
  ('hymns', 'hymns', true),
  ('resources', 'resources', true)
ON CONFLICT (id) DO UPDATE
SET name = EXCLUDED.name,
    public = EXCLUDED.public;
