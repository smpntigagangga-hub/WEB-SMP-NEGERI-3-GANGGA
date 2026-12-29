export const CANONICAL_31_TABLES = [
  'schools',
  'roles',
  'permissions',
  'role_permissions',
  'users',
  'login_attempts',
  'settings',
  'school_profiles',
  'teachers',
  'staff',
  'classes',
  'students',
  'news_categories',
  'news',
  'announcements',
  'pages',
  'menus',
  'sliders',
  'agendas',
  'achievements',
  'extracurriculars',
  'facilities',
  'galleries',
  'gallery_images',
  'documents',
  'ppdb_periods',
  'ppdb_applicants',
  'ppdb_documents',
  'ppdb_results',
  'visitor_logs',
  'activity_logs',
];

export function generatePostgresSchemaSql() {
  return `-- ============================================================================
-- SCHOOL PORTAL CMS v1.0 FIX — SUPABASE POSTGRESQL SCHEMA (31 TABEL + RLS)
-- Multi-School Ready (school_id), UUID/BIGINT PK, FK, Index, Trigger, 5-Role RBAC
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Helper Trigger updated_at
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 1. schools
CREATE TABLE IF NOT EXISTS public.schools (
  id BIGSERIAL PRIMARY KEY,
  name VARCHAR(180) NOT NULL,
  level VARCHAR(10) NOT NULL CHECK (level IN ('SD','SMP','SMA','SMK','MTs','MA')),
  npsn VARCHAR(20) NOT NULL UNIQUE,
  accreditation VARCHAR(50) DEFAULT 'A (Unggul)',
  tagline VARCHAR(255),
  logo_url TEXT,
  favicon_url TEXT,
  primary_color VARCHAR(20) DEFAULT '#1d4ed8',
  accent_color VARCHAR(20) DEFAULT '#38bdf8',
  dark_color VARCHAR(20) DEFAULT '#0f172a',
  address TEXT,
  phone VARCHAR(50),
  email VARCHAR(120),
  website VARCHAR(180),
  map_embed_url TEXT,
  principal_name VARCHAR(150),
  principal_nip VARCHAR(30),
  principal_photo_url TEXT,
  principal_greeting TEXT,
  facebook_url TEXT,
  instagram_url TEXT,
  youtube_url TEXT,
  tiktok_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. roles
CREATE TABLE IF NOT EXISTS public.roles (
  id BIGSERIAL PRIMARY KEY,
  code VARCHAR(40) NOT NULL UNIQUE,
  name VARCHAR(80) NOT NULL,
  description TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. permissions
CREATE TABLE IF NOT EXISTS public.permissions (
  id BIGSERIAL PRIMARY KEY,
  code VARCHAR(80) NOT NULL UNIQUE,
  module VARCHAR(60) NOT NULL,
  description TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. role_permissions
CREATE TABLE IF NOT EXISTS public.role_permissions (
  role_id BIGINT NOT NULL REFERENCES public.roles(id) ON DELETE CASCADE,
  permission_id BIGINT NOT NULL REFERENCES public.permissions(id) ON DELETE CASCADE,
  PRIMARY KEY (role_id, permission_id)
);

-- 5. users (linked to auth.users)
CREATE TABLE IF NOT EXISTS public.users (
  id BIGSERIAL PRIMARY KEY,
  auth_uid UUID UNIQUE,
  school_id BIGINT NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  role_id BIGINT NOT NULL REFERENCES public.roles(id),
  name VARCHAR(150) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  status VARCHAR(20) DEFAULT 'Aktif',
  last_login_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 6. login_attempts
CREATE TABLE IF NOT EXISTS public.login_attempts (
  id BIGSERIAL PRIMARY KEY,
  school_id BIGINT NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  email VARCHAR(150) NOT NULL,
  ip_address VARCHAR(64),
  success BOOLEAN DEFAULT FALSE,
  attempted_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_login_attempts_email_time ON public.login_attempts(email, attempted_at DESC);

-- 7. settings
CREATE TABLE IF NOT EXISTS public.settings (
  id BIGSERIAL PRIMARY KEY,
  school_id BIGINT NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  setting_key VARCHAR(100) NOT NULL,
  setting_value TEXT,
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (school_id, setting_key)
);

-- 8. school_profiles
CREATE TABLE IF NOT EXISTS public.school_profiles (
  id BIGSERIAL PRIMARY KEY,
  school_id BIGINT NOT NULL UNIQUE REFERENCES public.schools(id) ON DELETE CASCADE,
  overview TEXT,
  history TEXT,
  vision TEXT,
  mission JSONB DEFAULT '[]'::jsonb,
  organization_structure JSONB DEFAULT '[]'::jsonb,
  principal_profile JSONB DEFAULT '{}'::jsonb,
  academic_program TEXT,
  curriculum_summary TEXT,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 9. teachers
CREATE TABLE IF NOT EXISTS public.teachers (
  id BIGSERIAL PRIMARY KEY,
  school_id BIGINT NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  nip VARCHAR(25),
  nuptk VARCHAR(25),
  name VARCHAR(150) NOT NULL,
  gender CHAR(1) CHECK (gender IN ('L','P')),
  subject VARCHAR(120) NOT NULL,
  education VARCHAR(120),
  employment_status VARCHAR(30),
  email VARCHAR(150),
  phone VARCHAR(40),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 10. staff
CREATE TABLE IF NOT EXISTS public.staff (
  id BIGSERIAL PRIMARY KEY,
  school_id BIGINT NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  nip VARCHAR(25),
  nuptk VARCHAR(25),
  name VARCHAR(150) NOT NULL,
  gender CHAR(1) CHECK (gender IN ('L','P')),
  position VARCHAR(120) NOT NULL,
  unit VARCHAR(120),
  employment_status VARCHAR(30),
  phone VARCHAR(40),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 11. classes
CREATE TABLE IF NOT EXISTS public.classes (
  id BIGSERIAL PRIMARY KEY,
  school_id BIGINT NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  code VARCHAR(40) NOT NULL,
  name VARCHAR(100) NOT NULL,
  grade_level VARCHAR(20) NOT NULL,
  major VARCHAR(100),
  homeroom_teacher VARCHAR(150),
  capacity INT DEFAULT 36,
  student_count INT DEFAULT 0,
  academic_year VARCHAR(20) NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (school_id, code, academic_year)
);

-- 12. students
CREATE TABLE IF NOT EXISTS public.students (
  id BIGSERIAL PRIMARY KEY,
  school_id BIGINT NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  class_id BIGINT REFERENCES public.classes(id) ON DELETE SET NULL,
  nisn VARCHAR(15) NOT NULL,
  nis VARCHAR(25),
  name VARCHAR(150) NOT NULL,
  gender CHAR(1) CHECK (gender IN ('L','P')),
  grade_level VARCHAR(20),
  major VARCHAR(100),
  status VARCHAR(30) DEFAULT 'Aktif',
  parent_phone VARCHAR(40),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (school_id, nisn)
);

-- 13. news_categories
CREATE TABLE IF NOT EXISTS public.news_categories (
  id BIGSERIAL PRIMARY KEY,
  school_id BIGINT NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  name VARCHAR(100) NOT NULL,
  slug VARCHAR(120) NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (school_id, slug)
);

-- 14. news
CREATE TABLE IF NOT EXISTS public.news (
  id BIGSERIAL PRIMARY KEY,
  school_id BIGINT NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  category_id BIGINT REFERENCES public.news_categories(id) ON DELETE SET NULL,
  author_id BIGINT REFERENCES public.users(id) ON DELETE SET NULL,
  title VARCHAR(220) NOT NULL,
  slug VARCHAR(240) NOT NULL,
  excerpt TEXT,
  content TEXT NOT NULL,
  thumbnail_url TEXT,
  status VARCHAR(20) DEFAULT 'Published' CHECK (status IN ('Draft','Published','Scheduled')),
  published_at TIMESTAMPTZ,
  views INT DEFAULT 0,
  seo_title VARCHAR(220),
  seo_description TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (school_id, slug)
);

-- 15. announcements
CREATE TABLE IF NOT EXISTS public.announcements (
  id BIGSERIAL PRIMARY KEY,
  school_id BIGINT NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  title VARCHAR(220) NOT NULL,
  category VARCHAR(80),
  content TEXT NOT NULL,
  published_at DATE DEFAULT CURRENT_DATE,
  expires_at DATE,
  is_pinned BOOLEAN DEFAULT FALSE,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 16. pages
CREATE TABLE IF NOT EXISTS public.pages (
  id BIGSERIAL PRIMARY KEY,
  school_id BIGINT NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  slug VARCHAR(150) NOT NULL,
  title VARCHAR(200) NOT NULL,
  content TEXT NOT NULL,
  seo_description TEXT,
  status VARCHAR(20) DEFAULT 'Published',
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (school_id, slug)
);

-- 17. menus
CREATE TABLE IF NOT EXISTS public.menus (
  id BIGSERIAL PRIMARY KEY,
  school_id BIGINT NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  parent_id BIGINT REFERENCES public.menus(id) ON DELETE CASCADE,
  label VARCHAR(100) NOT NULL,
  target_page VARCHAR(180) NOT NULL,
  sort_order INT DEFAULT 0,
  is_active BOOLEAN DEFAULT TRUE,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 18. sliders
CREATE TABLE IF NOT EXISTS public.sliders (
  id BIGSERIAL PRIMARY KEY,
  school_id BIGINT NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  title VARCHAR(220) NOT NULL,
  subtitle TEXT,
  image_url TEXT NOT NULL,
  cta_label VARCHAR(80),
  cta_target VARCHAR(180),
  sort_order INT DEFAULT 0,
  is_active BOOLEAN DEFAULT TRUE,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 19. agendas
CREATE TABLE IF NOT EXISTS public.agendas (
  id BIGSERIAL PRIMARY KEY,
  school_id BIGINT NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  title VARCHAR(200) NOT NULL,
  agenda_type VARCHAR(50) DEFAULT 'Kegiatan Sekolah',
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  location VARCHAR(180),
  description TEXT,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 20. achievements
CREATE TABLE IF NOT EXISTS public.achievements (
  id BIGSERIAL PRIMARY KEY,
  school_id BIGINT NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  title VARCHAR(220) NOT NULL,
  student_or_team VARCHAR(180) NOT NULL,
  category VARCHAR(60),
  level VARCHAR(60),
  rank_label VARCHAR(80),
  year INT NOT NULL,
  organizer VARCHAR(160),
  photo_url TEXT,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 21. extracurriculars
CREATE TABLE IF NOT EXISTS public.extracurriculars (
  id BIGSERIAL PRIMARY KEY,
  school_id BIGINT NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  name VARCHAR(140) NOT NULL,
  coach VARCHAR(140),
  schedule VARCHAR(140),
  location VARCHAR(140),
  member_count INT DEFAULT 0,
  description TEXT,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 22. facilities
CREATE TABLE IF NOT EXISTS public.facilities (
  id BIGSERIAL PRIMARY KEY,
  school_id BIGINT NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  code VARCHAR(40) NOT NULL,
  name VARCHAR(160) NOT NULL,
  category VARCHAR(80),
  quantity INT DEFAULT 1,
  condition VARCHAR(40) DEFAULT 'Baik',
  capacity INT DEFAULT 0,
  notes TEXT,
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (school_id, code)
);

-- 23. galleries
CREATE TABLE IF NOT EXISTS public.galleries (
  id BIGSERIAL PRIMARY KEY,
  school_id BIGINT NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  title VARCHAR(180) NOT NULL,
  description TEXT,
  cover_url TEXT,
  event_date DATE,
  media_type VARCHAR(20) DEFAULT 'photo',
  youtube_url TEXT,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 24. gallery_images
CREATE TABLE IF NOT EXISTS public.gallery_images (
  id BIGSERIAL PRIMARY KEY,
  school_id BIGINT NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  gallery_id BIGINT NOT NULL REFERENCES public.galleries(id) ON DELETE CASCADE,
  title VARCHAR(180),
  image_url TEXT NOT NULL,
  thumbnail_url TEXT,
  caption TEXT,
  uploaded_at TIMESTAMPTZ DEFAULT NOW()
);

-- 25. documents
CREATE TABLE IF NOT EXISTS public.documents (
  id BIGSERIAL PRIMARY KEY,
  school_id BIGINT NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  title VARCHAR(200) NOT NULL,
  category VARCHAR(60),
  file_name VARCHAR(220) NOT NULL,
  file_url TEXT NOT NULL,
  file_size VARCHAR(30),
  downloads INT DEFAULT 0,
  description TEXT,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 26. ppdb_periods
CREATE TABLE IF NOT EXISTS public.ppdb_periods (
  id BIGSERIAL PRIMARY KEY,
  school_id BIGINT NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  academic_year VARCHAR(20) NOT NULL,
  title VARCHAR(200) NOT NULL,
  is_open BOOLEAN DEFAULT TRUE,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  announcement_date DATE,
  total_quota INT DEFAULT 300,
  tracks JSONB DEFAULT '[]'::jsonb,
  requirements JSONB DEFAULT '[]'::jsonb,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 27. ppdb_applicants
CREATE TABLE IF NOT EXISTS public.ppdb_applicants (
  id BIGSERIAL PRIMARY KEY,
  school_id BIGINT NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  period_id BIGINT NOT NULL REFERENCES public.ppdb_periods(id) ON DELETE CASCADE,
  registration_number VARCHAR(30) NOT NULL UNIQUE,
  pin_hash VARCHAR(128) NOT NULL,
  full_name VARCHAR(150) NOT NULL,
  nisn VARCHAR(15) NOT NULL,
  gender CHAR(1) CHECK (gender IN ('L','P')),
  birth_place VARCHAR(100),
  birth_date DATE,
  origin_school VARCHAR(160) NOT NULL,
  track VARCHAR(60) NOT NULL,
  average_score NUMERIC(5,2) DEFAULT 0,
  parent_name VARCHAR(150) NOT NULL,
  phone VARCHAR(40) NOT NULL,
  address TEXT,
  status VARCHAR(40) DEFAULT 'Menunggu verifikasi' CHECK (status IN (
    'Menunggu verifikasi','Perlu perbaikan dokumen','Terverifikasi',
    'Lulus seleksi','Tidak lulus','Daftar ulang'
  )),
  verification_notes TEXT,
  reregistered_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_ppdb_applicants_reg ON public.ppdb_applicants(registration_number);

-- 28. ppdb_documents (privat via Signed URL Supabase Storage)
CREATE TABLE IF NOT EXISTS public.ppdb_documents (
  id BIGSERIAL PRIMARY KEY,
  school_id BIGINT NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  applicant_id BIGINT NOT NULL REFERENCES public.ppdb_applicants(id) ON DELETE CASCADE,
  doc_type VARCHAR(60) NOT NULL,
  storage_path TEXT NOT NULL,
  original_name VARCHAR(200),
  verified BOOLEAN DEFAULT FALSE,
  uploaded_at TIMESTAMPTZ DEFAULT NOW()
);

-- 29. ppdb_results
CREATE TABLE IF NOT EXISTS public.ppdb_results (
  id BIGSERIAL PRIMARY KEY,
  school_id BIGINT NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  period_id BIGINT NOT NULL REFERENCES public.ppdb_periods(id) ON DELETE CASCADE,
  applicant_id BIGINT NOT NULL UNIQUE REFERENCES public.ppdb_applicants(id) ON DELETE CASCADE,
  final_score NUMERIC(6,2) DEFAULT 0,
  ranking INT,
  decision VARCHAR(30) NOT NULL CHECK (decision IN ('Lulus seleksi','Tidak lulus','Cadangan')),
  published_at TIMESTAMPTZ DEFAULT NOW()
);

-- 30. visitor_logs
CREATE TABLE IF NOT EXISTS public.visitor_logs (
  id BIGSERIAL PRIMARY KEY,
  school_id BIGINT NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  visit_date DATE NOT NULL DEFAULT CURRENT_DATE,
  page_path VARCHAR(200) NOT NULL,
  device_type VARCHAR(20) DEFAULT 'mobile',
  visitor_hash VARCHAR(64),
  created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_visitor_logs_date ON public.visitor_logs(school_id, visit_date);

-- 31. activity_logs
CREATE TABLE IF NOT EXISTS public.activity_logs (
  id BIGSERIAL PRIMARY KEY,
  school_id BIGINT NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  user_id BIGINT REFERENCES public.users(id) ON DELETE SET NULL,
  user_name VARCHAR(150),
  role_code VARCHAR(40),
  action VARCHAR(50) NOT NULL,
  module VARCHAR(80) NOT NULL,
  detail TEXT,
  ip_address VARCHAR(64),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================================
-- HELPER FUNCTION RBAC & ROW LEVEL SECURITY (RLS)
-- ============================================================================
CREATE OR REPLACE FUNCTION public.current_user_role()
RETURNS TEXT AS $$
  SELECT r.code
  FROM public.users u
  JOIN public.roles r ON r.id = u.role_id
  WHERE u.auth_uid = auth.uid() AND u.status = 'Aktif'
  LIMIT 1;
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- Aktifkan RLS di seluruh 31 tabel
DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'schools','roles','permissions','role_permissions','users','login_attempts',
    'settings','school_profiles','teachers','staff','classes','students',
    'news_categories','news','announcements','pages','menus','sliders','agendas',
    'achievements','extracurriculars','facilities','galleries','gallery_images',
    'documents','ppdb_periods','ppdb_applicants','ppdb_documents','ppdb_results',
    'visitor_logs','activity_logs'
  ] LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY;', tbl);
  END LOOP;
END $$;

-- Kebijakan Baca Publik untuk konten publik sekolah
DROP POLICY IF EXISTS "public_read_schools" ON public.schools;
CREATE POLICY "public_read_schools" ON public.schools FOR SELECT USING (true);
DROP POLICY IF EXISTS "public_read_profiles" ON public.school_profiles;
CREATE POLICY "public_read_profiles" ON public.school_profiles FOR SELECT USING (true);
DROP POLICY IF EXISTS "public_read_menus" ON public.menus;
CREATE POLICY "public_read_menus" ON public.menus FOR SELECT USING (is_active = true);
DROP POLICY IF EXISTS "public_read_news" ON public.news;
CREATE POLICY "public_read_news" ON public.news FOR SELECT USING (status = 'Published' OR public.current_user_role() IN ('super_admin','admin_sekolah','editor'));
DROP POLICY IF EXISTS "public_read_announcements" ON public.announcements;
CREATE POLICY "public_read_announcements" ON public.announcements FOR SELECT USING (true);
DROP POLICY IF EXISTS "public_read_agendas" ON public.agendas;
CREATE POLICY "public_read_agendas" ON public.agendas FOR SELECT USING (true);
DROP POLICY IF EXISTS "public_read_teachers" ON public.teachers;
CREATE POLICY "public_read_teachers" ON public.teachers FOR SELECT USING (true);
DROP POLICY IF EXISTS "public_read_classes" ON public.classes;
CREATE POLICY "public_read_classes" ON public.classes FOR SELECT USING (true);
DROP POLICY IF EXISTS "public_read_achievements" ON public.achievements;
CREATE POLICY "public_read_achievements" ON public.achievements FOR SELECT USING (true);
DROP POLICY IF EXISTS "public_read_extracurriculars" ON public.extracurriculars;
CREATE POLICY "public_read_extracurriculars" ON public.extracurriculars FOR SELECT USING (true);
DROP POLICY IF EXISTS "public_read_facilities" ON public.facilities;
CREATE POLICY "public_read_facilities" ON public.facilities FOR SELECT USING (true);
DROP POLICY IF EXISTS "public_read_galleries" ON public.galleries;
CREATE POLICY "public_read_galleries" ON public.galleries FOR SELECT USING (true);
DROP POLICY IF EXISTS "public_read_gallery_images" ON public.gallery_images;
CREATE POLICY "public_read_gallery_images" ON public.gallery_images FOR SELECT USING (true);
DROP POLICY IF EXISTS "public_read_documents" ON public.documents;
CREATE POLICY "public_read_documents" ON public.documents FOR SELECT USING (true);
DROP POLICY IF EXISTS "public_read_ppdb_periods" ON public.ppdb_periods;
CREATE POLICY "public_read_ppdb_periods" ON public.ppdb_periods FOR SELECT USING (true);
DROP POLICY IF EXISTS "public_read_ppdb_results" ON public.ppdb_results;
CREATE POLICY "public_read_ppdb_results" ON public.ppdb_results FOR SELECT USING (decision = 'Lulus seleksi' OR public.current_user_role() IN ('super_admin','admin_sekolah','panitia_ppdb'));

-- Kebijakan Tulis Berbasis 5 Role RBAC
DROP POLICY IF EXISTS "admin_manage_schools" ON public.schools;
CREATE POLICY "admin_manage_schools" ON public.schools FOR ALL USING (public.current_user_role() IN ('super_admin','admin_sekolah'));
DROP POLICY IF EXISTS "cms_manage_news" ON public.news;
CREATE POLICY "cms_manage_news" ON public.news FOR ALL USING (public.current_user_role() IN ('super_admin','admin_sekolah','editor'));
DROP POLICY IF EXISTS "operator_manage_students" ON public.students;
CREATE POLICY "operator_manage_students" ON public.students FOR ALL USING (public.current_user_role() IN ('super_admin','admin_sekolah','operator'));
DROP POLICY IF EXISTS "operator_manage_teachers" ON public.teachers;
CREATE POLICY "operator_manage_teachers" ON public.teachers FOR ALL USING (public.current_user_role() IN ('super_admin','admin_sekolah','operator'));
DROP POLICY IF EXISTS "ppdb_insert_public" ON public.ppdb_applicants;
CREATE POLICY "ppdb_insert_public" ON public.ppdb_applicants FOR INSERT WITH CHECK (true);
DROP POLICY IF EXISTS "ppdb_manage_committee" ON public.ppdb_applicants;
CREATE POLICY "ppdb_manage_committee" ON public.ppdb_applicants FOR ALL USING (public.current_user_role() IN ('super_admin','admin_sekolah','panitia_ppdb'));
DROP POLICY IF EXISTS "ppdb_docs_committee" ON public.ppdb_documents;
CREATE POLICY "ppdb_docs_committee" ON public.ppdb_documents FOR ALL USING (public.current_user_role() IN ('super_admin','admin_sekolah','panitia_ppdb'));
DROP POLICY IF EXISTS "superadmin_manage_users" ON public.users;
CREATE POLICY "superadmin_manage_users" ON public.users FOR ALL USING (public.current_user_role() = 'super_admin');
DROP POLICY IF EXISTS "superadmin_read_audit" ON public.activity_logs;
CREATE POLICY "superadmin_read_audit" ON public.activity_logs FOR SELECT USING (public.current_user_role() IN ('super_admin','admin_sekolah'));

-- Storage Buckets & Policies (public-media & ppdb-documents privat)
INSERT INTO storage.buckets (id, name, public) VALUES ('public-media', 'public-media', true) ON CONFLICT DO NOTHING;
INSERT INTO storage.buckets (id, name, public) VALUES ('ppdb-documents', 'ppdb-documents', false) ON CONFLICT DO NOTHING;

-- Seed 5 Roles & Default School
INSERT INTO public.roles (code, name, description) VALUES
  ('super_admin', 'Super Admin', 'Akses penuh seluruh 26 modul dan sistem'),
  ('admin_sekolah', 'Admin Sekolah', 'Kelola konten, data sekolah, galeri, dan PPDB'),
  ('editor', 'Editor', 'Kelola berita, halaman, galeri, dan dokumen'),
  ('operator', 'Operator', 'Kelola data guru, tendik, siswa, kelas, prestasi, ekskul, sarpras'),
  ('panitia_ppdb', 'Panitia PPDB', 'Kelola modul PPDB Online')
ON CONFLICT (code) DO NOTHING;

INSERT INTO public.schools (name, level, npsn, accreditation, tagline, email, phone, address, principal_name)
VALUES (
  'SMA Negeri 1 Nusantara', 'SMA', '20219876', 'A (Unggul)',
  'Unggul dalam Prestasi, Berkarakter Pancasila, dan Berwawasan Global',
  'info@sman1nusantara.sch.id', '(022) 720-4589',
  'Jl. Pendidikan Raya No. 45, Kota Bandung, Jawa Barat',
  'Dr. Hendra Wijaya, M.Pd.'
) ON CONFLICT (npsn) DO NOTHING;

${generatePostgresUpgradeSql()}
`;
}

export function generatePostgresUpgradeSql() {
  return `-- ============================================================================
-- LENGKAPAN KEBIJAKAN RLS, STORAGE & SEED KONTEN AWAL (AMAN DIJALANKAN ULANG)
-- Jalankan di Supabase SQL Editor agar seluruh menu publik & CRUD Admin aktif.
-- ============================================================================

-- 1. Kebijakan baca publik tambahan
DROP POLICY IF EXISTS "public_read_roles" ON public.roles;
CREATE POLICY "public_read_roles" ON public.roles FOR SELECT USING (true);

DROP POLICY IF EXISTS "public_read_settings" ON public.settings;
CREATE POLICY "public_read_settings" ON public.settings FOR SELECT USING (true);

DROP POLICY IF EXISTS "public_read_staff" ON public.staff;
CREATE POLICY "public_read_staff" ON public.staff FOR SELECT USING (true);

DROP POLICY IF EXISTS "public_read_news_categories" ON public.news_categories;
CREATE POLICY "public_read_news_categories" ON public.news_categories FOR SELECT USING (true);

DROP POLICY IF EXISTS "public_read_pages" ON public.pages;
CREATE POLICY "public_read_pages" ON public.pages FOR SELECT USING (status = 'Published' OR public.current_user_role() IN ('super_admin','admin_sekolah','editor'));

DROP POLICY IF EXISTS "public_read_sliders" ON public.sliders;
CREATE POLICY "public_read_sliders" ON public.sliders FOR SELECT USING (is_active = true OR public.current_user_role() IN ('super_admin','admin_sekolah','editor'));

DROP POLICY IF EXISTS "users_read_self_or_super" ON public.users;
CREATE POLICY "users_read_self_or_super" ON public.users FOR SELECT USING (auth.uid() = auth_uid OR public.current_user_role() IN ('super_admin','admin_sekolah'));

-- 2. Kebijakan tulis CRUD Admin sesuai 5 peran RBAC
DROP POLICY IF EXISTS "admin_manage_profiles" ON public.school_profiles;
CREATE POLICY "admin_manage_profiles" ON public.school_profiles FOR ALL USING (public.current_user_role() IN ('super_admin','admin_sekolah'));

DROP POLICY IF EXISTS "admin_manage_settings" ON public.settings;
CREATE POLICY "admin_manage_settings" ON public.settings FOR ALL USING (public.current_user_role() IN ('super_admin','admin_sekolah'));

DROP POLICY IF EXISTS "admin_manage_menus" ON public.menus;
CREATE POLICY "admin_manage_menus" ON public.menus FOR ALL USING (public.current_user_role() IN ('super_admin','admin_sekolah'));

DROP POLICY IF EXISTS "cms_manage_pages" ON public.pages;
CREATE POLICY "cms_manage_pages" ON public.pages FOR ALL USING (public.current_user_role() IN ('super_admin','admin_sekolah','editor'));

DROP POLICY IF EXISTS "cms_manage_sliders" ON public.sliders;
CREATE POLICY "cms_manage_sliders" ON public.sliders FOR ALL USING (public.current_user_role() IN ('super_admin','admin_sekolah','editor'));

DROP POLICY IF EXISTS "cms_manage_news_categories" ON public.news_categories;
CREATE POLICY "cms_manage_news_categories" ON public.news_categories FOR ALL USING (public.current_user_role() IN ('super_admin','admin_sekolah','editor'));

DROP POLICY IF EXISTS "cms_manage_announcements" ON public.announcements;
CREATE POLICY "cms_manage_announcements" ON public.announcements FOR ALL USING (public.current_user_role() IN ('super_admin','admin_sekolah','editor'));

DROP POLICY IF EXISTS "cms_manage_agendas" ON public.agendas;
CREATE POLICY "cms_manage_agendas" ON public.agendas FOR ALL USING (public.current_user_role() IN ('super_admin','admin_sekolah','editor'));

DROP POLICY IF EXISTS "cms_manage_galleries" ON public.galleries;
CREATE POLICY "cms_manage_galleries" ON public.galleries FOR ALL USING (public.current_user_role() IN ('super_admin','admin_sekolah','editor'));

DROP POLICY IF EXISTS "cms_manage_gallery_images" ON public.gallery_images;
CREATE POLICY "cms_manage_gallery_images" ON public.gallery_images FOR ALL USING (public.current_user_role() IN ('super_admin','admin_sekolah','editor'));

DROP POLICY IF EXISTS "cms_manage_documents" ON public.documents;
CREATE POLICY "cms_manage_documents" ON public.documents FOR ALL USING (public.current_user_role() IN ('super_admin','admin_sekolah','editor'));

DROP POLICY IF EXISTS "operator_manage_staff" ON public.staff;
CREATE POLICY "operator_manage_staff" ON public.staff FOR ALL USING (public.current_user_role() IN ('super_admin','admin_sekolah','operator'));

DROP POLICY IF EXISTS "operator_manage_classes" ON public.classes;
CREATE POLICY "operator_manage_classes" ON public.classes FOR ALL USING (public.current_user_role() IN ('super_admin','admin_sekolah','operator'));

DROP POLICY IF EXISTS "operator_manage_achievements" ON public.achievements;
CREATE POLICY "operator_manage_achievements" ON public.achievements FOR ALL USING (public.current_user_role() IN ('super_admin','admin_sekolah','operator'));

DROP POLICY IF EXISTS "operator_manage_extracurriculars" ON public.extracurriculars;
CREATE POLICY "operator_manage_extracurriculars" ON public.extracurriculars FOR ALL USING (public.current_user_role() IN ('super_admin','admin_sekolah','operator'));

DROP POLICY IF EXISTS "operator_manage_facilities" ON public.facilities;
CREATE POLICY "operator_manage_facilities" ON public.facilities FOR ALL USING (public.current_user_role() IN ('super_admin','admin_sekolah','operator'));

DROP POLICY IF EXISTS "ppdb_manage_periods" ON public.ppdb_periods;
CREATE POLICY "ppdb_manage_periods" ON public.ppdb_periods FOR ALL USING (public.current_user_role() IN ('super_admin','admin_sekolah','panitia_ppdb'));

DROP POLICY IF EXISTS "ppdb_manage_results" ON public.ppdb_results;
CREATE POLICY "ppdb_manage_results" ON public.ppdb_results FOR ALL USING (public.current_user_role() IN ('super_admin','admin_sekolah','panitia_ppdb'));

DROP POLICY IF EXISTS "audit_insert_authenticated" ON public.activity_logs;
CREATE POLICY "audit_insert_authenticated" ON public.activity_logs FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "visitor_insert_public" ON public.visitor_logs;
CREATE POLICY "visitor_insert_public" ON public.visitor_logs FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "visitor_read_admin" ON public.visitor_logs;
CREATE POLICY "visitor_read_admin" ON public.visitor_logs FOR SELECT USING (public.current_user_role() IN ('super_admin','admin_sekolah'));

-- 3. Kebijakan Storage (public-media & ppdb-documents)
DROP POLICY IF EXISTS "public_media_read" ON storage.objects;
CREATE POLICY "public_media_read" ON storage.objects FOR SELECT USING (bucket_id = 'public-media');

DROP POLICY IF EXISTS "public_media_write_admin" ON storage.objects;
CREATE POLICY "public_media_write_admin" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'public-media' AND auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "ppdb_docs_insert_public" ON storage.objects;
CREATE POLICY "ppdb_docs_insert_public" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'ppdb-documents');

DROP POLICY IF EXISTS "ppdb_docs_read_admin" ON storage.objects;
CREATE POLICY "ppdb_docs_read_admin" ON storage.objects FOR SELECT USING (bucket_id = 'ppdb-documents' AND auth.uid() IS NOT NULL);

-- 4. Seed konten awal bila tabel masih kosong (aman dengan cast tipe PostgreSQL & school_id dinamis)
INSERT INTO public.school_profiles (school_id, overview, history, vision, mission, academic_program)
SELECT s.id,
  'Portal resmi sekolah terpadu untuk layanan informasi akademik, berita, prestasi, galeri, dan PPDB Online.',
  'Sekolah kami berkomitmen menghadirkan layanan pendidikan berkualitas, inklusif, dan berbasis karakter Pancasila.',
  'Terwujudnya peserta didik yang beriman, berkarakter, berprestasi, dan berwawasan global.',
  '["Menyelenggarakan pembelajaran aktif, kreatif, dan menyenangkan.","Mengembangkan budaya literasi, riset, dan teknologi digital.","Membina karakter disiplin, jujur, dan peduli lingkungan."]'::jsonb,
  'Implementasi Kurikulum Merdeka dengan penguatan proyek profil pelajar Pancasila dan kegiatan ekstrakurikuler.'
FROM (SELECT id FROM public.schools ORDER BY id LIMIT 1) s
WHERE NOT EXISTS (SELECT 1 FROM public.school_profiles WHERE school_id = s.id);

INSERT INTO public.menus (school_id, parent_id, label, target_page, sort_order, is_active)
SELECT s.id, NULL::BIGINT, v.label, v.target_page, v.sort_order::INT, true
FROM (SELECT id FROM public.schools ORDER BY id LIMIT 1) s
CROSS JOIN (VALUES
  ('Beranda', 'beranda', 1),
  ('Profil', 'profil', 2),
  ('Visi & Misi', 'visi-misi', 3),
  ('Guru & Tendik', 'guru-tendik', 4),
  ('Statistik Siswa', 'statistik-siswa', 5),
  ('Berita', 'berita', 6),
  ('Pengumuman', 'pengumuman', 7),
  ('Prestasi', 'prestasi', 8),
  ('Agenda', 'agenda', 9),
  ('Galeri Foto', 'galeri-foto', 10),
  ('Download', 'download', 11),
  ('Kontak', 'kontak', 12)
) AS v(label, target_page, sort_order)
WHERE NOT EXISTS (SELECT 1 FROM public.menus WHERE school_id = s.id);

INSERT INTO public.ppdb_periods (school_id, academic_year, title, is_open, start_date, end_date, announcement_date, total_quota, tracks, requirements)
SELECT s.id, '2026/2027', 'PPDB Online Tahun Pelajaran 2026/2027', true, '2026-07-01'::DATE, '2026-07-20'::DATE, '2026-07-23'::DATE, 300,
  '[{"name":"Zonasi","quota":150},{"name":"Prestasi","quota":90},{"name":"Afirmasi","quota":45},{"name":"Perpindahan Orang Tua","quota":15}]'::jsonb,
  '["Scan/Foto Kartu Keluarga (KK)","Scan/Foto Rapor / Surat Keterangan Lulus","Pas Foto terbaru 3x4","Sertifikat prestasi (khusus jalur Prestasi)"]'::jsonb
FROM (SELECT id FROM public.schools ORDER BY id LIMIT 1) s
WHERE NOT EXISTS (SELECT 1 FROM public.ppdb_periods WHERE school_id = s.id);

INSERT INTO public.news_categories (school_id, name, slug)
SELECT s.id, c.name, c.slug
FROM (SELECT id FROM public.schools ORDER BY id LIMIT 1) s
CROSS JOIN (VALUES
  ('Berita Sekolah', 'berita-sekolah'),
  ('Akademik', 'akademik'),
  ('Prestasi', 'prestasi')
) AS c(name, slug)
ON CONFLICT (school_id, slug) DO NOTHING;

INSERT INTO public.news (school_id, category_id, title, slug, excerpt, content, status, published_at)
SELECT s.id, (SELECT id FROM public.news_categories WHERE school_id = s.id ORDER BY id LIMIT 1),
  'Selamat Datang di Portal Resmi Sekolah',
  'selamat-datang-portal-resmi',
  'Portal sekolah resmi kini aktif dengan informasi akademik, pengumuman, galeri, dan layanan PPDB Online.',
  'Melalui portal resmi ini, peserta didik, orang tua, guru, dan masyarakat dapat mengakses informasi sekolah terbaru, jadwal kegiatan, dokumen resmi, serta pendaftaran PPDB Online dengan mudah dan transparan.',
  'Published', NOW()
FROM (SELECT id FROM public.schools ORDER BY id LIMIT 1) s
WHERE NOT EXISTS (SELECT 1 FROM public.news WHERE school_id = s.id);

INSERT INTO public.announcements (school_id, title, category, content, published_at, is_pinned)
SELECT s.id, 'Pendaftaran PPDB Online TA 2026/2027 Dibuka', 'PPDB',
  'Pendaftaran peserta didik baru dilakukan secara daring melalui menu PPDB Online pada portal resmi sekolah ini.',
  CURRENT_DATE, true
FROM (SELECT id FROM public.schools ORDER BY id LIMIT 1) s
WHERE NOT EXISTS (SELECT 1 FROM public.announcements WHERE school_id = s.id);

INSERT INTO public.agendas (school_id, title, agenda_type, start_date, end_date, location, description)
SELECT s.id, 'Pendaftaran & Verifikasi PPDB Online', 'Kalender Pendidikan', CURRENT_DATE, CURRENT_DATE + 14,
  'Portal PPDB Online & Ruang Layanan Sekolah', 'Tahap pendaftaran daring dan verifikasi berkas calon peserta didik baru.'
FROM (SELECT id FROM public.schools ORDER BY id LIMIT 1) s
WHERE NOT EXISTS (SELECT 1 FROM public.agendas WHERE school_id = s.id);
`;
}

export function generateMysqlSchemaSql() {
  return `-- ============================================================================
-- SCHOOL PORTAL CMS v1.0 FIX — MYSQL 8.x FINAL SCHEMA (31 TABEL + SEED)
-- Engine: InnoDB | Charset: utf8mb4_unicode_ci | Multi-School Ready (school_id)
-- ============================================================================

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

CREATE TABLE IF NOT EXISTS schools (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(180) NOT NULL,
  level ENUM('SD','SMP','SMA','SMK','MTs','MA') NOT NULL DEFAULT 'SMA',
  npsn VARCHAR(20) NOT NULL UNIQUE,
  accreditation VARCHAR(50) DEFAULT 'A (Unggul)',
  tagline VARCHAR(255) DEFAULT NULL,
  logo_url VARCHAR(255) DEFAULT NULL,
  favicon_url VARCHAR(255) DEFAULT NULL,
  primary_color VARCHAR(20) DEFAULT '#1d4ed8',
  accent_color VARCHAR(20) DEFAULT '#38bdf8',
  dark_color VARCHAR(20) DEFAULT '#0f172a',
  address TEXT,
  phone VARCHAR(50),
  email VARCHAR(120),
  website VARCHAR(180),
  map_embed_url TEXT,
  principal_name VARCHAR(150),
  principal_nip VARCHAR(30),
  principal_photo_url VARCHAR(255),
  principal_greeting TEXT,
  facebook_url VARCHAR(255),
  instagram_url VARCHAR(255),
  youtube_url VARCHAR(255),
  tiktok_url VARCHAR(255),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS roles (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(40) NOT NULL UNIQUE,
  name VARCHAR(80) NOT NULL,
  description TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS permissions (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(80) NOT NULL UNIQUE,
  module VARCHAR(60) NOT NULL,
  description TEXT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS role_permissions (
  role_id BIGINT UNSIGNED NOT NULL,
  permission_id BIGINT UNSIGNED NOT NULL,
  PRIMARY KEY (role_id, permission_id),
  CONSTRAINT fk_rp_role FOREIGN KEY (role_id) REFERENCES roles(id) ON DELETE CASCADE,
  CONSTRAINT fk_rp_perm FOREIGN KEY (permission_id) REFERENCES permissions(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS users (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  school_id BIGINT UNSIGNED NOT NULL,
  role_id BIGINT UNSIGNED NOT NULL,
  name VARCHAR(150) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  status ENUM('Aktif','Nonaktif') DEFAULT 'Aktif',
  last_login_at DATETIME DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_users_school FOREIGN KEY (school_id) REFERENCES schools(id) ON DELETE CASCADE,
  CONSTRAINT fk_users_role FOREIGN KEY (role_id) REFERENCES roles(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS login_attempts (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  school_id BIGINT UNSIGNED NOT NULL,
  email VARCHAR(150) NOT NULL,
  ip_address VARCHAR(64) DEFAULT NULL,
  success TINYINT(1) DEFAULT 0,
  attempted_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_login_email_time (email, attempted_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS settings (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  school_id BIGINT UNSIGNED NOT NULL,
  setting_key VARCHAR(100) NOT NULL,
  setting_value TEXT,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_school_setting (school_id, setting_key),
  CONSTRAINT fk_settings_school FOREIGN KEY (school_id) REFERENCES schools(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS school_profiles (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  school_id BIGINT UNSIGNED NOT NULL UNIQUE,
  overview TEXT,
  history TEXT,
  vision TEXT,
  mission JSON,
  organization_structure JSON,
  principal_profile JSON,
  academic_program TEXT,
  curriculum_summary TEXT,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_profiles_school FOREIGN KEY (school_id) REFERENCES schools(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS teachers (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  school_id BIGINT UNSIGNED NOT NULL,
  nip VARCHAR(25) DEFAULT NULL,
  nuptk VARCHAR(25) DEFAULT NULL,
  name VARCHAR(150) NOT NULL,
  gender ENUM('L','P') NOT NULL DEFAULT 'L',
  subject VARCHAR(120) NOT NULL,
  education VARCHAR(120),
  employment_status VARCHAR(30),
  email VARCHAR(150),
  phone VARCHAR(40),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_teachers_school (school_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS staff (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  school_id BIGINT UNSIGNED NOT NULL,
  nip VARCHAR(25) DEFAULT NULL,
  nuptk VARCHAR(25) DEFAULT NULL,
  name VARCHAR(150) NOT NULL,
  gender ENUM('L','P') NOT NULL DEFAULT 'L',
  position VARCHAR(120) NOT NULL,
  unit VARCHAR(120),
  employment_status VARCHAR(30),
  phone VARCHAR(40),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS classes (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  school_id BIGINT UNSIGNED NOT NULL,
  code VARCHAR(40) NOT NULL,
  name VARCHAR(100) NOT NULL,
  grade_level VARCHAR(20) NOT NULL,
  major VARCHAR(100),
  homeroom_teacher VARCHAR(150),
  capacity INT DEFAULT 36,
  student_count INT DEFAULT 0,
  academic_year VARCHAR(20) NOT NULL,
  UNIQUE KEY uq_class_code (school_id, code, academic_year)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS students (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  school_id BIGINT UNSIGNED NOT NULL,
  class_id BIGINT UNSIGNED DEFAULT NULL,
  nisn VARCHAR(15) NOT NULL,
  nis VARCHAR(25),
  name VARCHAR(150) NOT NULL,
  gender ENUM('L','P') NOT NULL DEFAULT 'L',
  grade_level VARCHAR(20),
  major VARCHAR(100),
  status ENUM('Aktif','Lulus','Mutasi') DEFAULT 'Aktif',
  parent_phone VARCHAR(40),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_student_nisn (school_id, nisn)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS news_categories (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  school_id BIGINT UNSIGNED NOT NULL,
  name VARCHAR(100) NOT NULL,
  slug VARCHAR(120) NOT NULL,
  UNIQUE KEY uq_news_cat (school_id, slug)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS news (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  school_id BIGINT UNSIGNED NOT NULL,
  category_id BIGINT UNSIGNED DEFAULT NULL,
  author_id BIGINT UNSIGNED DEFAULT NULL,
  title VARCHAR(220) NOT NULL,
  slug VARCHAR(240) NOT NULL,
  excerpt TEXT,
  content LONGTEXT NOT NULL,
  thumbnail_url VARCHAR(255),
  status ENUM('Draft','Published','Scheduled') DEFAULT 'Published',
  published_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  views INT DEFAULT 0,
  seo_title VARCHAR(220),
  seo_description TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_news_slug (school_id, slug)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS announcements (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  school_id BIGINT UNSIGNED NOT NULL,
  title VARCHAR(220) NOT NULL,
  category VARCHAR(80),
  content TEXT NOT NULL,
  published_at DATE,
  expires_at DATE,
  is_pinned TINYINT(1) DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS pages (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  school_id BIGINT UNSIGNED NOT NULL,
  slug VARCHAR(150) NOT NULL,
  title VARCHAR(200) NOT NULL,
  content LONGTEXT NOT NULL,
  seo_description TEXT,
  status ENUM('Published','Draft') DEFAULT 'Published',
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_page_slug (school_id, slug)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS menus (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  school_id BIGINT UNSIGNED NOT NULL,
  parent_id BIGINT UNSIGNED DEFAULT NULL,
  label VARCHAR(100) NOT NULL,
  target_page VARCHAR(180) NOT NULL,
  sort_order INT DEFAULT 0,
  is_active TINYINT(1) DEFAULT 1
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS sliders (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  school_id BIGINT UNSIGNED NOT NULL,
  title VARCHAR(220) NOT NULL,
  subtitle TEXT,
  image_url VARCHAR(255) NOT NULL,
  cta_label VARCHAR(80),
  cta_target VARCHAR(180),
  sort_order INT DEFAULT 0,
  is_active TINYINT(1) DEFAULT 1
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS agendas (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  school_id BIGINT UNSIGNED NOT NULL,
  title VARCHAR(200) NOT NULL,
  agenda_type VARCHAR(50) DEFAULT 'Kegiatan Sekolah',
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  location VARCHAR(180),
  description TEXT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS achievements (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  school_id BIGINT UNSIGNED NOT NULL,
  title VARCHAR(220) NOT NULL,
  student_or_team VARCHAR(180) NOT NULL,
  category VARCHAR(60),
  level VARCHAR(60),
  rank_label VARCHAR(80),
  year INT NOT NULL,
  organizer VARCHAR(160),
  photo_url VARCHAR(255)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS extracurriculars (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  school_id BIGINT UNSIGNED NOT NULL,
  name VARCHAR(140) NOT NULL,
  coach VARCHAR(140),
  schedule VARCHAR(140),
  location VARCHAR(140),
  member_count INT DEFAULT 0,
  description TEXT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS facilities (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  school_id BIGINT UNSIGNED NOT NULL,
  code VARCHAR(40) NOT NULL,
  name VARCHAR(160) NOT NULL,
  category VARCHAR(80),
  quantity INT DEFAULT 1,
  condition_label VARCHAR(40) DEFAULT 'Baik',
  capacity INT DEFAULT 0,
  notes TEXT,
  UNIQUE KEY uq_facility_code (school_id, code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS galleries (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  school_id BIGINT UNSIGNED NOT NULL,
  title VARCHAR(180) NOT NULL,
  description TEXT,
  cover_url VARCHAR(255),
  event_date DATE,
  media_type ENUM('photo','video') DEFAULT 'photo',
  youtube_url VARCHAR(255)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS gallery_images (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  school_id BIGINT UNSIGNED NOT NULL,
  gallery_id BIGINT UNSIGNED NOT NULL,
  title VARCHAR(180),
  image_url VARCHAR(255) NOT NULL,
  thumbnail_url VARCHAR(255),
  caption TEXT,
  uploaded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_gi_gallery FOREIGN KEY (gallery_id) REFERENCES galleries(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS documents (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  school_id BIGINT UNSIGNED NOT NULL,
  title VARCHAR(200) NOT NULL,
  category VARCHAR(60),
  file_name VARCHAR(220) NOT NULL,
  file_path VARCHAR(255) NOT NULL,
  file_size VARCHAR(30),
  downloads INT DEFAULT 0,
  description TEXT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS ppdb_periods (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  school_id BIGINT UNSIGNED NOT NULL,
  academic_year VARCHAR(20) NOT NULL,
  title VARCHAR(200) NOT NULL,
  is_open TINYINT(1) DEFAULT 1,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  announcement_date DATE,
  total_quota INT DEFAULT 324,
  tracks JSON,
  requirements JSON
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS ppdb_applicants (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  school_id BIGINT UNSIGNED NOT NULL,
  period_id BIGINT UNSIGNED NOT NULL,
  registration_number VARCHAR(30) NOT NULL UNIQUE,
  pin_hash VARCHAR(255) NOT NULL,
  full_name VARCHAR(150) NOT NULL,
  nisn VARCHAR(15) NOT NULL,
  gender ENUM('L','P') NOT NULL DEFAULT 'L',
  birth_place VARCHAR(100),
  birth_date DATE,
  origin_school VARCHAR(160) NOT NULL,
  track VARCHAR(60) NOT NULL,
  average_score DECIMAL(5,2) DEFAULT 0,
  parent_name VARCHAR(150) NOT NULL,
  phone VARCHAR(40) NOT NULL,
  address TEXT,
  status ENUM('Menunggu verifikasi','Perlu perbaikan dokumen','Terverifikasi','Lulus seleksi','Tidak lulus','Daftar ulang') DEFAULT 'Menunggu verifikasi',
  verification_notes TEXT,
  reregistered_at DATETIME DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS ppdb_documents (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  school_id BIGINT UNSIGNED NOT NULL,
  applicant_id BIGINT UNSIGNED NOT NULL,
  doc_type VARCHAR(60) NOT NULL,
  stored_filename VARCHAR(255) NOT NULL,
  original_name VARCHAR(200),
  verified TINYINT(1) DEFAULT 0,
  uploaded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_ppdb_doc_app FOREIGN KEY (applicant_id) REFERENCES ppdb_applicants(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS ppdb_results (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  school_id BIGINT UNSIGNED NOT NULL,
  period_id BIGINT UNSIGNED NOT NULL,
  applicant_id BIGINT UNSIGNED NOT NULL UNIQUE,
  final_score DECIMAL(6,2) DEFAULT 0,
  ranking INT DEFAULT NULL,
  decision ENUM('Lulus seleksi','Tidak lulus','Cadangan') NOT NULL,
  published_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS visitor_logs (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  school_id BIGINT UNSIGNED NOT NULL,
  visit_date DATE NOT NULL,
  page_path VARCHAR(200) NOT NULL,
  device_type VARCHAR(20) DEFAULT 'mobile',
  visitor_hash VARCHAR(64),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_vlogs_date (school_id, visit_date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS activity_logs (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  school_id BIGINT UNSIGNED NOT NULL,
  user_id BIGINT UNSIGNED DEFAULT NULL,
  user_name VARCHAR(150),
  role_code VARCHAR(40),
  action VARCHAR(50) NOT NULL,
  module VARCHAR(80) NOT NULL,
  detail TEXT,
  ip_address VARCHAR(64),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Seed Data Awal
INSERT IGNORE INTO roles (id, code, name, description) VALUES
(1, 'super_admin', 'Super Admin', 'Akses penuh 26 modul'),
(2, 'admin_sekolah', 'Admin Sekolah', 'Kelola seluruh konten, data, galeri, PPDB'),
(3, 'editor', 'Editor', 'Kelola konten CMS, galeri, dokumen'),
(4, 'operator', 'Operator', 'Kelola data guru, tendik, siswa, kelas, prestasi, ekskul, sarpras'),
(5, 'panitia_ppdb', 'Panitia PPDB', 'Khusus modul PPDB Online');

INSERT IGNORE INTO schools (id, name, level, npsn, accreditation, tagline, address, phone, email, principal_name) VALUES
(1, 'SMA Negeri 1 Nusantara', 'SMA', '20219876', 'A (Unggul)', 'Unggul dalam Prestasi, Berkarakter Pancasila, dan Berwawasan Global', 'Jl. Pendidikan Raya No. 45, Kota Bandung', '(022) 720-4589', 'info@sman1nusantara.sch.id', 'Dr. Hendra Wijaya, M.Pd.');

INSERT IGNORE INTO menus (id, school_id, parent_id, label, target_page, sort_order, is_active) VALUES
(1, 1, NULL, 'Beranda', '', 1, 1),
(2, 1, NULL, 'Profil', 'profil', 2, 1),
(3, 1, NULL, 'Akademik', 'akademik', 3, 1),
(4, 1, NULL, 'Guru & Tendik', 'guru-tendik', 4, 1),
(5, 1, NULL, 'Berita', 'berita', 5, 1),
(6, 1, NULL, 'Pengumuman', 'pengumuman', 6, 1),
(7, 1, NULL, 'Prestasi', 'prestasi', 7, 1),
(8, 1, NULL, 'Galeri', 'galeri-foto', 8, 1),
(9, 1, NULL, 'Agenda', 'agenda', 9, 1),
(10, 1, NULL, 'Sarpras', 'sarpras', 10, 1),
(11, 1, NULL, 'Download', 'download', 11, 1),
(12, 1, NULL, 'Kontak', 'kontak', 12, 1);

SET FOREIGN_KEY_CHECKS = 1;
`;
}
