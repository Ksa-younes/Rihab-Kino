-- ============================================================================
-- Rihab Management System (Kino Theatro) - Supabase PostgreSQL Schema
-- RLS is intentionally DISABLED on all tables (no security policies created).
-- ============================================================================

-- 1. Club Roles table
CREATE TABLE IF NOT EXISTS public.club_roles (
  name TEXT PRIMARY KEY,
  sort_order INTEGER NOT NULL DEFAULT 100,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.club_roles DISABLE ROW LEVEL SECURITY;

-- 2. Club Members table
CREATE TABLE IF NOT EXISTS public.club_members (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  phone TEXT NOT NULL DEFAULT '',
  member_group TEXT NOT NULL DEFAULT 'members' CHECK (member_group IN ('board', 'members')),
  role TEXT NOT NULL DEFAULT 'Member',
  in_workshop BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.club_members DISABLE ROW LEVEL SECURITY;

-- 3. Workshops table
CREATE TABLE IF NOT EXISTS public.workshops (
  id TEXT PRIMARY KEY,
  date TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.workshops DISABLE ROW LEVEL SECURITY;

-- 4. Attendance Entries table
CREATE TABLE IF NOT EXISTS public.attendance_entries (
  workshop_id TEXT NOT NULL REFERENCES public.workshops(id) ON DELETE CASCADE,
  member_id TEXT NOT NULL REFERENCES public.club_members(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'unmarked' CHECK (status IN ('present', 'absent', 'unmarked')),
  reason TEXT NOT NULL DEFAULT '',
  justified BOOLEAN NOT NULL DEFAULT FALSE,
  PRIMARY KEY (workshop_id, member_id)
);

ALTER TABLE public.attendance_entries DISABLE ROW LEVEL SECURITY;

-- Helpful indexes for ordering and lookups
CREATE INDEX IF NOT EXISTS idx_club_members_created_at ON public.club_members (created_at);
CREATE INDEX IF NOT EXISTS idx_workshops_date_created_at ON public.workshops (date DESC, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_attendance_entries_member_id ON public.attendance_entries (member_id);

-- Ensure API roles can read/write directly with RLS disabled
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT ALL ON TABLE public.club_roles TO anon, authenticated;
GRANT ALL ON TABLE public.club_members TO anon, authenticated;
GRANT ALL ON TABLE public.workshops TO anon, authenticated;
GRANT ALL ON TABLE public.attendance_entries TO anon, authenticated;

-- Optional initial default roles & members matching original defaults
INSERT INTO public.club_roles (name, sort_order) VALUES
  ('President', 1),
  ('RH', 2),
  ('Media', 3),
  ('Member', 4)
ON CONFLICT (name) DO NOTHING;

INSERT INTO public.club_members (id, name, phone, member_group, role, in_workshop) VALUES
  ('m-1', 'Rihab Benali', '', 'board', 'President', TRUE),
  ('m-2', 'Youssef Amrani', '', 'board', 'RH', TRUE),
  ('m-3', 'Salma Idrissi', '', 'board', 'Media', TRUE),
  ('m-4', 'Adam Tazi', '', 'members', 'Member', TRUE),
  ('m-5', 'Lina Berrada', '', 'members', 'Member', TRUE),
  ('m-6', 'Omar Chraibi', '', 'members', 'Media', TRUE)
ON CONFLICT (id) DO NOTHING;
