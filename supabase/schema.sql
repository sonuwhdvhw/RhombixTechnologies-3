-- ================================================================
-- LibraVerse v2 — Full Database Schema + RLS Policies
-- Instant-issue borrowing (no approval step)
-- Run this entire file in Supabase SQL Editor (fresh project)
-- ================================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ──────────────────────────────────────────────────────────────
-- 1. PROFILES
-- ──────────────────────────────────────────────────────────────
CREATE TABLE public.profiles (
  id            UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email         TEXT NOT NULL,
  full_name     TEXT NOT NULL DEFAULT '',
  avatar_url    TEXT,
  role          TEXT NOT NULL DEFAULT 'member' CHECK (role IN ('admin', 'member')),
  phone         TEXT,
  address       TEXT,
  joined_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  books_read    INTEGER NOT NULL DEFAULT 0,
  favorite_genre TEXT,
  is_active     BOOLEAN NOT NULL DEFAULT true
);

CREATE INDEX idx_profiles_role  ON public.profiles(role);
CREATE INDEX idx_profiles_email ON public.profiles(email);

-- Auto-create profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email,'@',1))
  );
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ──────────────────────────────────────────────────────────────
-- 2. CATEGORIES
-- ──────────────────────────────────────────────────────────────
CREATE TABLE public.categories (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name        TEXT NOT NULL UNIQUE,
  slug        TEXT NOT NULL UNIQUE,
  description TEXT,
  color       TEXT NOT NULL DEFAULT '#C9A24B',
  icon        TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_categories_slug ON public.categories(slug);

-- ──────────────────────────────────────────────────────────────
-- 3. BOOKS  (source: 'local' | 'external')
-- ──────────────────────────────────────────────────────────────
CREATE TABLE public.books (
  id               UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  title            TEXT NOT NULL,
  author           TEXT NOT NULL,
  isbn             TEXT UNIQUE,
  description      TEXT,
  cover_url        TEXT,
  publish_year     INTEGER,
  total_copies     INTEGER NOT NULL DEFAULT 1 CHECK (total_copies >= 0),
  available_copies INTEGER NOT NULL DEFAULT 1 CHECK (available_copies >= 0),
  category_id      UUID REFERENCES public.categories(id) ON DELETE SET NULL,
  average_rating   NUMERIC(3,2) NOT NULL DEFAULT 0,
  rating_count     INTEGER NOT NULL DEFAULT 0,
  borrow_count     INTEGER NOT NULL DEFAULT 0,
  source           TEXT NOT NULL DEFAULT 'local' CHECK (source IN ('local','external')),
  external_id      TEXT,   -- open library work key or gutenberg id
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_books_title    ON public.books USING gin(to_tsvector('english', title));
CREATE INDEX idx_books_author   ON public.books(author);
CREATE INDEX idx_books_isbn     ON public.books(isbn);
CREATE INDEX idx_books_category ON public.books(category_id);
CREATE INDEX idx_books_available ON public.books(available_copies);
CREATE INDEX idx_books_borrow_count ON public.books(borrow_count DESC);
CREATE INDEX idx_books_rating   ON public.books(average_rating DESC);
CREATE INDEX idx_books_source   ON public.books(source);

-- ──────────────────────────────────────────────────────────────
-- 4. BORROW RECORDS  (instant-issue — no pending/approval)
--    status: 'issued' | 'returned' | 'overdue'
-- ──────────────────────────────────────────────────────────────
CREATE TABLE public.borrow_records (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  book_id         UUID NOT NULL REFERENCES public.books(id) ON DELETE CASCADE,
  user_id         UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  status          TEXT NOT NULL DEFAULT 'issued'
                  CHECK (status IN ('issued','returned','overdue')),
  issue_date      TIMESTAMPTZ NOT NULL DEFAULT now(),
  due_date        TIMESTAMPTZ NOT NULL,
  return_date     TIMESTAMPTZ,
  extended_by     UUID REFERENCES public.profiles(id),  -- admin who extended
  condition_notes TEXT,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_borrow_user     ON public.borrow_records(user_id);
CREATE INDEX idx_borrow_book     ON public.borrow_records(book_id);
CREATE INDEX idx_borrow_status   ON public.borrow_records(status);
CREATE INDEX idx_borrow_due_date ON public.borrow_records(due_date);

-- Trigger: on INSERT with status='issued' → decrement available_copies
CREATE OR REPLACE FUNCTION public.handle_borrow_insert()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  IF NEW.status = 'issued' THEN
    UPDATE public.books
    SET available_copies = GREATEST(available_copies - 1, 0),
        borrow_count     = borrow_count + 1
    WHERE id = NEW.book_id;

    -- Notify member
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

CREATE TRIGGER on_borrow_insert
  AFTER INSERT ON public.borrow_records
  FOR EACH ROW EXECUTE FUNCTION public.handle_borrow_insert();

-- Trigger: on UPDATE → handle returns, overdue, due-date extension
CREATE OR REPLACE FUNCTION public.handle_borrow_update()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  -- Returned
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

    -- Notify wishlist holders
    INSERT INTO public.notifications (user_id, type, title, message)
    SELECT w.user_id, 'wishlist_available',
           'Wishlisted Book Available!',
           'A book on your wishlist is now available.'
    FROM public.wishlists w
    WHERE w.book_id = NEW.book_id AND w.user_id != NEW.user_id;
  END IF;

  -- Due date extended by admin
  IF NEW.due_date != OLD.due_date AND NEW.status != 'returned' THEN
    INSERT INTO public.notifications (user_id, type, title, message)
    VALUES (
      NEW.user_id, 'due_extended',
      'Due Date Extended',
      'Your due date has been extended to ' || TO_CHAR(NEW.due_date,'Mon DD, YYYY') || '.'
    );
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER on_borrow_update
  AFTER UPDATE ON public.borrow_records
  FOR EACH ROW EXECUTE FUNCTION public.handle_borrow_update();

-- ──────────────────────────────────────────────────────────────
-- 5. FINES
-- ──────────────────────────────────────────────────────────────
CREATE TABLE public.fines (
  id                UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  borrow_record_id  UUID NOT NULL REFERENCES public.borrow_records(id) ON DELETE CASCADE,
  user_id           UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  amount            NUMERIC(10,2) NOT NULL DEFAULT 0,
  days_overdue      INTEGER NOT NULL DEFAULT 0,
  is_paid           BOOLEAN NOT NULL DEFAULT false,
  is_waived         BOOLEAN NOT NULL DEFAULT false,
  paid_at           TIMESTAMPTZ,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT fines_borrow_record_unique UNIQUE (borrow_record_id)
);

CREATE INDEX idx_fines_user ON public.fines(user_id);
CREATE INDEX idx_fines_paid ON public.fines(is_paid, is_waived);

-- ──────────────────────────────────────────────────────────────
-- 6. WISHLISTS
-- ──────────────────────────────────────────────────────────────
CREATE TABLE public.wishlists (
  id         UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id    UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  book_id    UUID NOT NULL REFERENCES public.books(id) ON DELETE CASCADE,
  notified   BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, book_id)
);

CREATE INDEX idx_wishlist_user ON public.wishlists(user_id);
CREATE INDEX idx_wishlist_book ON public.wishlists(book_id);

-- ──────────────────────────────────────────────────────────────
-- 7. REVIEWS
-- ──────────────────────────────────────────────────────────────
CREATE TABLE public.reviews (
  id         UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  book_id    UUID NOT NULL REFERENCES public.books(id) ON DELETE CASCADE,
  user_id    UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  rating     INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment    TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (book_id, user_id)
);

CREATE INDEX idx_reviews_book ON public.reviews(book_id);

CREATE OR REPLACE FUNCTION public.update_book_rating()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  UPDATE public.books
  SET average_rating = (SELECT AVG(rating) FROM public.reviews WHERE book_id = NEW.book_id),
      rating_count   = (SELECT COUNT(*)    FROM public.reviews WHERE book_id = NEW.book_id)
  WHERE id = NEW.book_id;
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_review_change
  AFTER INSERT OR UPDATE ON public.reviews
  FOR EACH ROW EXECUTE FUNCTION public.update_book_rating();

-- ──────────────────────────────────────────────────────────────
-- 8. NOTIFICATIONS
-- ──────────────────────────────────────────────────────────────
CREATE TABLE public.notifications (
  id         UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id    UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  type       TEXT NOT NULL,
  title      TEXT NOT NULL,
  message    TEXT NOT NULL,
  is_read    BOOLEAN NOT NULL DEFAULT false,
  link       TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_notifications_user ON public.notifications(user_id);
CREATE INDEX idx_notifications_read ON public.notifications(is_read);

-- ================================================================
-- ROW LEVEL SECURITY
-- ================================================================
ALTER TABLE public.profiles        ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories      ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.books           ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.borrow_records  ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fines           ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wishlists       ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reviews         ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications   ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER AS $$
  SELECT role = 'admin' FROM public.profiles WHERE id = auth.uid();
$$;

-- PROFILES
CREATE POLICY "read own or admin" ON public.profiles
  FOR SELECT USING (auth.uid() = id OR public.is_admin());
CREATE POLICY "update own" ON public.profiles
  FOR UPDATE USING (auth.uid() = id);

-- CATEGORIES
CREATE POLICY "anyone reads categories" ON public.categories
  FOR SELECT USING (true);
CREATE POLICY "admins manage categories" ON public.categories
  FOR ALL USING (public.is_admin());

-- BOOKS
CREATE POLICY "anyone reads books" ON public.books
  FOR SELECT USING (true);
CREATE POLICY "admins insert books" ON public.books
  FOR INSERT WITH CHECK (public.is_admin());
CREATE POLICY "admins update books" ON public.books
  FOR UPDATE USING (public.is_admin());
CREATE POLICY "admins delete books" ON public.books
  FOR DELETE USING (public.is_admin());

-- BORROW RECORDS
CREATE POLICY "members see own borrows" ON public.borrow_records
  FOR SELECT USING (auth.uid() = user_id OR public.is_admin());
CREATE POLICY "members insert borrows" ON public.borrow_records
  FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "members or admins update borrows" ON public.borrow_records
  FOR UPDATE USING (public.is_admin() OR auth.uid() = user_id);

-- FINES
CREATE POLICY "members see own fines" ON public.fines
  FOR SELECT USING (auth.uid() = user_id OR public.is_admin());
CREATE POLICY "admins manage fines" ON public.fines
  FOR ALL USING (public.is_admin());

-- WISHLISTS
CREATE POLICY "members manage own wishlist" ON public.wishlists
  FOR ALL USING (auth.uid() = user_id);

-- REVIEWS
CREATE POLICY "anyone reads reviews" ON public.reviews
  FOR SELECT USING (true);
CREATE POLICY "members write reviews" ON public.reviews
  FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "members update own reviews" ON public.reviews
  FOR UPDATE USING (auth.uid() = user_id);

-- NOTIFICATIONS
CREATE POLICY "users see own notifs" ON public.notifications
  FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "users update own notifs" ON public.notifications
  FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "system inserts notifs" ON public.notifications
  FOR INSERT WITH CHECK (true);

-- ================================================================
-- REALTIME
-- ================================================================
ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;
ALTER PUBLICATION supabase_realtime ADD TABLE public.borrow_records;

-- ================================================================
-- STORAGE
-- ================================================================
INSERT INTO storage.buckets (id, name, public)
VALUES ('avatars','avatars',true) ON CONFLICT DO NOTHING;

CREATE POLICY "avatar uploads" ON storage.objects
  FOR INSERT WITH CHECK (bucket_id='avatars' AND auth.role()='authenticated');
CREATE POLICY "avatar reads" ON storage.objects
  FOR SELECT USING (bucket_id='avatars');

-- ================================================================
-- OVERDUE PROCESSING FUNCTION (call via RPC or pg_cron)
-- ================================================================
CREATE OR REPLACE FUNCTION public.process_overdue_borrows()
RETURNS void LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE rec RECORD; days_late INTEGER; fine_amt NUMERIC(10,2);
BEGIN
  FOR rec IN
    SELECT id, user_id, book_id, due_date
    FROM public.borrow_records
    WHERE status = 'issued' AND due_date < NOW()
  LOOP
    days_late := EXTRACT(DAY FROM (NOW() - rec.due_date))::INTEGER;
    fine_amt  := days_late * 0.50;

    UPDATE public.borrow_records SET status = 'overdue' WHERE id = rec.id;

    INSERT INTO public.fines (borrow_record_id, user_id, amount, days_overdue)
    VALUES (rec.id, rec.user_id, fine_amt, days_late)
    ON CONFLICT (borrow_record_id) DO UPDATE
      SET amount = EXCLUDED.amount, days_overdue = EXCLUDED.days_overdue;
  END LOOP;
END;
$$;

-- ================================================================
-- HELPER: promote a user to admin
-- UPDATE public.profiles SET role = 'admin' WHERE email = 'admin@libraverse.com';
-- ================================================================

-- ================================================================
-- PHASE B — Reading Progress
-- ================================================================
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
CREATE POLICY "users manage own reading progress" ON public.reading_progress
  FOR ALL USING (auth.uid() = user_id);

-- ================================================================
-- PHASE D — AI Summary columns on books
-- ================================================================
ALTER TABLE public.books
  ADD COLUMN IF NOT EXISTS ai_summary TEXT,
  ADD COLUMN IF NOT EXISTS ai_summary_generated_at TIMESTAMPTZ;
4