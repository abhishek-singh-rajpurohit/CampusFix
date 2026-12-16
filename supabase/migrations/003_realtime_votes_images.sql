-- ============================================================================
-- CampusFix Migration 003: Realtime for Issue Votes & Evidence Images
-- Enables real-time "I'm affected too" supporter counts and photo evidence sync
-- ============================================================================

DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.issue_votes;
EXCEPTION
  WHEN duplicate_object THEN
    NULL;
END $$;

DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.issue_images;
EXCEPTION
  WHEN duplicate_object THEN
    NULL;
END $$;
