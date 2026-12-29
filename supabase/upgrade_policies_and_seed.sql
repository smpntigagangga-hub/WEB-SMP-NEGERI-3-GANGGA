-- ============================================================================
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
