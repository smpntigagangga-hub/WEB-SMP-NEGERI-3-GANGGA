# School Portal CMS v1.0 Fix — Mode Supabase + GitHub Pages (Lengkap)

## Fitur Lengkap Tanpa Build Step
- Website publik lengkap (Beranda, Profil, Sejarah, Visi & Misi, Struktur, Kepsek, Akademik, Guru & Tendik, Statistik Siswa Chart.js, Rombel, Berita + Detail, Pengumuman, Agenda, Prestasi, Ekstrakurikuler, Sarpras, Galeri Foto Lightbox, Galeri Video YouTube, Download Dokumen, PPDB Online + Upload Berkas Privat, Kontak, dan Pencarian Global).
- Header Desktop 2 Baris rapi + dropdown **Lainnya** otomatis (>8 menu) + **Mobile Offcanvas Drawer** scrollable mulus.
- Dashboard Admin SaaS lengkap langsung terhubung ke **Supabase PostgreSQL**, **Supabase Auth**, dan **2 bucket Storage** (`public-media` & `ppdb-documents`).

## Langkah Deploy Baru
1. Buat proyek di [Supabase](https://supabase.com).
2. Jalankan seluruh isi `supabase/schema_postgresql.sql` di **SQL Editor**.
3. Buat akun Super Admin di **Authentication -> Users**, lalu tautkan ke tabel `public.users` (`role_id = 1`).
4. Isi `SUPABASE_URL` dan `SUPABASE_ANON_KEY` di `js/config.js`.
5. Push seluruh file ke repositori GitHub dan aktifkan **Settings -> Pages**.

## Upgrade dari Versi Starter Lama (Data Aman)
Jika Anda sudah menjalankan `schema_postgresql.sql` versi sebelumnya:
1. Cukup jalankan `supabase/upgrade_policies_and_seed.sql` di **SQL Editor** Supabase (aman dijalankan ulang, tidak menghapus data).
2. Timpa file `index.html`, `css/`, dan `js/` di repositori GitHub Anda (jangan lupa pertahankan `js/config.js` milik Anda!).
