-- ================================================================
-- LibraVerse v2 Migration
-- Run this in Supabase SQL Editor IF you already ran the old schema.
-- This safely upgrades borrow_records to the instant-issue model.
-- Safe to run multiple times (uses IF NOT EXISTS / IF EXISTS checks).
-- ================================================================

-- ─── 1. Add new columns to borrow_records (if missing) ───────────────────────
ALTER TABLE public.borrow_records
  ADD COLUMN IF NOT EXISTS issue_date   TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS return_date  TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS extended_by  UUID REFERENCES public.profiles(id);

-- ─── 2. Backfill issue_date from created_at ──────────────────────────────────
UPDATE public.borrow_records
SET issue_date = created_at
WHERE issue_date IS NULL;

-- ─── 3. Make issue_date NOT NULL with a sensible default ─────────────────────
ALTER TABLE public.borrow_records
  ALTER COLUMN issue_date SET DEFAULT now(),
  ALTER COLUMN issue_date SET NOT NULL;

-- ─── 4. Make due_date NOT NULL (backfill first) ───────────────────────────────
UPDATE public.borrow_records
SET due_date = COALESCE(due_date, issue_date + INTERVAL '14 days')
WHERE due_date IS NULL;

ALTER TABLE public.borrow_records
  ALTER COLUMN due_date SET NOT NULL;

-- ─── 5. Expand status CHECK to include new values ────────────────────────────
-- Drop old constraint first, then re-add with all valid values
ALTER TABLE public.borrow_records
  DROP CONSTRAINT IF EXISTS borrow_records_status_check;

ALTER TABLE public.borrow_records
  ADD CONSTRAINT borrow_records_status_check
  CHECK (status IN ('issued','returned','overdue','pending','approved','borrowed','rejected'));

-- ─── 6. Migrate existing borrowed/approved records to 'issued' ───────────────
UPDATE public.borrow_records
SET status = 'issued'
WHERE status IN ('borrowed', 'approved');

UPDATE public.borrow_records
SET status = 'returned'
WHERE status IN ('rejected') AND return_date IS NOT NULL;

-- ─── 7. Add source + external_id columns to books (if missing) ───────────────
ALTER TABLE public.books
  ADD COLUMN IF NOT EXISTS source      TEXT NOT NULL DEFAULT 'local'
    CHECK (source IN ('local','external')),
  ADD COLUMN IF NOT EXISTS external_id TEXT,
  ADD COLUMN IF NOT EXISTS ai_summary  TEXT,
  ADD COLUMN IF NOT EXISTS ai_summary_generated_at TIMESTAMPTZ;

-- ─── 8. Add reading_progress table (if missing) ──────────────────────────────
CREATE TABLE IF NOT EXISTS public.reading_progress (
  id           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id      UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  book_id      UUID NOT NULL REFERENCES public.books(id) ON DELETE CASCADE,
  location     TEXT NOT NULL DEFAULT '',
  percent_read NUMERIC(5,2) NOT NULL DEFAULT 0,
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, book_id)
);

ALTER TABLE public.reading_progress ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE tablename = 'reading_progress'
    AND policyname = 'users manage own reading progress'
  ) THEN
    EXECUTE 'CREATE POLICY "users manage own reading progress"
      ON public.reading_progress FOR ALL USING (auth.uid() = user_id)';
  END IF;
END $$;

-- ─── 9. Update DB trigger: use issue_date instead of borrowed_at ─────────────
CREATE OR REPLACE FUNCTION public.handle_borrow_insert()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  IF NEW.status = 'issued' THEN
    UPDATE public.books
    SET available_copies = GREATEST(available_copies - 1, 0),
        borrow_count     = borrow_count + 1
    WHERE id = NEW.book_id;

    INSERT INTO public.notifications (user_id, type, title, message)
    VALUES (
      NEW.user_id, 'borrow_issued',
      'Book Issued!',
      'Your book has been issued. Due back on ' || TO_CHAR(NEW.due_date, 'Mon DD, YYYY') || '.'
    );
  END IF;
  RETURN NEW;
END;
$$;

-- Recreate trigger if needed
DROP TRIGGER IF EXISTS on_borrow_insert ON public.borrow_records;
CREATE TRIGGER on_borrow_insert
  AFTER INSERT ON public.borrow_records
  FOR EACH ROW EXECUTE FUNCTION public.handle_borrow_insert();

-- ─── 10. Update return trigger to use return_date ────────────────────────────
CREATE OR REPLACE FUNCTION public.handle_borrow_update()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  IF NEW.status = 'returned' AND OLD.status != 'returned' THEN
    UPDATE public.books
    SET available_copies = LEAST(available_copies + 1, total_copies)
    WHERE id = NEW.book_id;

    UPDATE public.profiles
    SET books_read = books_read + 1
    WHERE id = NEW.user_id;

    INSERT INTO public.notifications (user_id, type, title, message)
    VALUES (
      NEW.user_id, 'return_confirmed',
      'Book Returned',
      'Thank you for returning your book!'
    );

    INSERT INTO public.notifications (user_id, type, title, message)
    SELECT w.user_id, 'wishlist_available',
           'Wishlisted Book Available!',
           'A book on your wishlist is now available.'
    FROM public.wishlists w
    WHERE w.book_id = NEW.book_id AND w.user_id != NEW.user_id;
  END IF;

  IF NEW.due_date != OLD.due_date AND NEW.status != 'returned' THEN
    INSERT INTO public.notifications (user_id, type, title, message)
    VALUES (
      NEW.user_id, 'due_extended',
      'Due Date Extended',
      'Your due date has been extended to ' || TO_CHAR(NEW.due_date, 'Mon DD, YYYY') || '.'
    );
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_borrow_update ON public.borrow_records;
CREATE TRIGGER on_borrow_update
  AFTER UPDATE ON public.borrow_records
  FOR EACH ROW EXECUTE FUNCTION public.handle_borrow_update();

-- ─── Done ─────────────────────────────────────────────────────────────────────
-- To promote admin:
-- UPDATE public.profiles SET role = 'admin' WHERE email = 'admin@libraverse.com';

-- ─── Fix: unique constraint on external_id for upsertExternal ────────────────
CREATE UNIQUE INDEX IF NOT EXISTS idx_books_external_id
  ON public.books(external_id)
  WHERE external_id IS NOT NULL;

-- ─── RLS: Allow authenticated members to insert EXTERNAL books only ───────────
-- This is needed for the Borrow flow (auto-insert external book before issuing)
-- Members can ONLY insert rows with source = 'external'
-- Local catalog books remain admin-only (existing policy unchanged)
CREATE POLICY "authenticated users insert external books" ON public.books
  FOR INSERT
  WITH CHECK (
    auth.role() = 'authenticated'
    AND source = 'external'
  );
