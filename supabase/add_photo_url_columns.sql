-- Menambahkan kolom photo_url pada tabel Guru (teachers) dan Tenaga Kependidikan (staff)
-- Jalankan sekali di Supabase Dashboard -> SQL Editor

ALTER TABLE public.teachers
  ADD COLUMN IF NOT EXISTS photo_url TEXT;

ALTER TABLE public.staff
  ADD COLUMN IF NOT EXISTS photo_url TEXT;

-- Segarkan schema cache PostgREST agar kolom langsung terbaca oleh website
NOTIFY pgrst, 'reload schema';
