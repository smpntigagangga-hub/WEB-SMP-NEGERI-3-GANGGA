import { supabase } from './supabaseClient.js';
import { SUPABASE_CONFIG } from './config.js';
import { RBAC_MENUS, signOut } from './auth.js';
import { uploadPublicMedia, getAuthorizedPpdbSignedUrl } from './storage.js';
import { PPDB_STATUSES } from './ppdb.js';
import { escapeHtml, slugify, toCsv, downloadTextFile, showToast, formatDateId } from './uiHelpers.js';

const ADMIN_MODULES = [
  { id: 'dashboard', label: 'Dashboard', icon: 'bi-speedometer2' },
  { id: 'identitas', label: 'Identitas Sekolah', icon: 'bi-building' },
  { id: 'profil', label: 'Profil & Visi Misi', icon: 'bi-journal-richtext' },
  { id: 'menu', label: 'Manajemen Menu', icon: 'bi-list-nested' },
  { id: 'slider', label: 'Slider / Banner', icon: 'bi-images' },
  { id: 'berita', label: 'Berita Sekolah', icon: 'bi-newspaper' },
  { id: 'pengumuman', label: 'Pengumuman', icon: 'bi-megaphone' },
  { id: 'agenda', label: 'Agenda & Kalender', icon: 'bi-calendar-event' },
  { id: 'guru', label: 'Data Guru', icon: 'bi-person-workspace' },
  { id: 'tendik', label: 'Tenaga Kependidikan', icon: 'bi-people' },
  { id: 'siswa', label: 'Data Siswa', icon: 'bi-mortarboard' },
  { id: 'kelas', label: 'Data Kelas / Rombel', icon: 'bi-grid-3x3-gap' },
  { id: 'prestasi', label: 'Prestasi', icon: 'bi-trophy' },
  { id: 'ekskul', label: 'Ekstrakurikuler', icon: 'bi-stars' },
  { id: 'sarpras', label: 'Sarana & Prasarana', icon: 'bi-boxes' },
  { id: 'galeri-foto', label: 'Galeri Foto', icon: 'bi-camera' },
  { id: 'galeri-video', label: 'Galeri Video', icon: 'bi-play-btn' },
  { id: 'dokumen', label: 'Dokumen Download', icon: 'bi-file-earmark-arrow-down' },
  { id: 'ppdb', label: 'PPDB Online', icon: 'bi-clipboard2-check' },
  { id: 'pengguna', label: 'Pengguna & Hak Akses', icon: 'bi-shield-lock' },
  { id: 'backup', label: 'Backup JSON', icon: 'bi-download' },
  { id: 'audit', label: 'Log Aktivitas', icon: 'bi-clock-history' },
];

const CRUD_CONFIG = {
  menu: { table: 'menus', title: 'Manajemen Menu Navigasi', cols: ['label', 'target_page', 'sort_order'], fields: [
    { name: 'label', label: 'Label Menu', required: true },
    { name: 'target_page', label: 'Target Halaman (beranda/profil/berita/kontak/dll)', required: true },
    { name: 'sort_order', label: 'Urutan', type: 'number', value: '1' },
  ], defaults: { is_active: true } },
  slider: { table: 'sliders', title: 'Slider / Banner Beranda', cols: ['title', 'cta_label', 'sort_order'], fields: [
    { name: 'title', label: 'Judul Utama', required: true },
    { name: 'subtitle', label: 'Subjudul' },
    { name: 'image_url', label: 'URL Gambar Banner', required: true },
    { name: 'cta_label', label: 'Teks Tombol', value: 'Daftar PPDB Online' },
    { name: 'cta_target', label: 'Target Tombol', value: 'ppdb' },
    { name: 'sort_order', label: 'Urutan', type: 'number', value: '1' },
  ], defaults: { is_active: true } },
  pengumuman: { table: 'announcements', title: 'Pengumuman Sekolah', cols: ['title', 'category', 'published_at'], fields: [
    { name: 'title', label: 'Judul Pengumuman', required: true },
    { name: 'category', label: 'Kategori', value: 'Umum' },
    { name: 'published_at', label: 'Tanggal', type: 'date' },
    { name: 'content', label: 'Isi Pengumuman', type: 'textarea', required: true },
  ] },
  agenda: { table: 'agendas', title: 'Agenda & Kalender Pendidikan', cols: ['title', 'start_date', 'location'], fields: [
    { name: 'title', label: 'Nama Kegiatan', required: true },
    { name: 'agenda_type', label: 'Jenis', value: 'Kegiatan Sekolah' },
    { name: 'start_date', label: 'Tanggal Mulai', type: 'date', required: true },
    { name: 'end_date', label: 'Tanggal Selesai', type: 'date', required: true },
    { name: 'location', label: 'Lokasi' },
    { name: 'description', label: 'Keterangan', type: 'textarea' },
  ] },
  guru: { table: 'teachers', title: 'Data Guru', cols: ['name', 'nip', 'subject', 'employment_status'], fields: [
    { name: 'name', label: 'Nama Lengkap', required: true },
    { name: 'nip', label: 'NIP' },
    { name: 'nuptk', label: 'NUPTK' },
    { name: 'gender', label: 'L/P', value: 'L' },
    { name: 'subject', label: 'Mata Pelajaran', required: true },
    { name: 'employment_status', label: 'Status (PNS/PPPK/Honorer)', value: 'PNS' },
  ] },
  tendik: { table: 'staff', title: 'Tenaga Kependidikan', cols: ['name', 'position', 'unit', 'employment_status'], fields: [
    { name: 'name', label: 'Nama Lengkap', required: true },
    { name: 'position', label: 'Jabatan', required: true },
    { name: 'unit', label: 'Unit Kerja' },
    { name: 'employment_status', label: 'Status', value: 'PPPK' },
  ] },
  siswa: { table: 'students', title: 'Data Siswa', cols: ['nisn', 'name', 'grade_level', 'status'], fields: [
    { name: 'nisn', label: 'NISN (10 digit)', required: true },
    { name: 'name', label: 'Nama Lengkap', required: true },
    { name: 'gender', label: 'L/P', value: 'L' },
    { name: 'grade_level', label: 'Tingkat (VII/VIII/IX/X/XI/XII)' },
    { name: 'status', label: 'Status', value: 'Aktif' },
  ] },
  kelas: { table: 'classes', title: 'Data Kelas / Rombel', cols: ['code', 'name', 'grade_level', 'student_count'], fields: [
    { name: 'code', label: 'Kode Kelas', required: true },
    { name: 'name', label: 'Nama Kelas', required: true },
    { name: 'grade_level', label: 'Tingkat', required: true },
    { name: 'homeroom_teacher', label: 'Wali Kelas' },
    { name: 'capacity', label: 'Kapasitas', type: 'number', value: '32' },
    { name: 'student_count', label: 'Jumlah Siswa', type: 'number', value: '30' },
    { name: 'academic_year', label: 'Tahun Ajaran', value: '2026/2027', required: true },
  ] },
  prestasi: { table: 'achievements', title: 'Prestasi Sekolah & Siswa', cols: ['title', 'student_or_team', 'level', 'year'], fields: [
    { name: 'title', label: 'Nama Prestasi', required: true },
    { name: 'student_or_team', label: 'Nama Siswa / Tim', required: true },
    { name: 'level', label: 'Tingkat (Kabupaten/Provinsi/Nasional)', value: 'Kabupaten' },
    { name: 'rank_label', label: 'Peringkat (Juara 1/Emas)', value: 'Juara 1' },
    { name: 'year', label: 'Tahun', type: 'number', value: '2026', required: true },
  ] },
  ekskul: { table: 'extracurriculars', title: 'Ekstrakurikuler', cols: ['name', 'coach', 'schedule'], fields: [
    { name: 'name', label: 'Nama Ekstrakurikuler', required: true },
    { name: 'coach', label: 'Pembina' },
    { name: 'schedule', label: 'Jadwal Latihan' },
    { name: 'description', label: 'Deskripsi', type: 'textarea' },
  ] },
  sarpras: { table: 'facilities', title: 'Sarana & Prasarana', cols: ['code', 'name', 'quantity', 'condition'], fields: [
    { name: 'code', label: 'Kode', required: true },
    { name: 'name', label: 'Nama Sarana', required: true },
    { name: 'category', label: 'Kategori', value: 'Ruang Kelas' },
    { name: 'quantity', label: 'Jumlah', type: 'number', value: '1' },
    { name: 'condition', label: 'Kondisi', value: 'Baik' },
  ] },
  'galeri-foto': { table: 'galleries', title: 'Galeri Foto', cols: ['title', 'event_date', 'cover_url'], fields: [
    { name: 'title', label: 'Judul Album / Foto', required: true },
    { name: 'cover_url', label: 'URL Foto (atau upload file di bawah)' },
    { name: 'event_date', label: 'Tanggal', type: 'date' },
    { name: 'description', label: 'Keterangan' },
  ], defaults: { media_type: 'photo' }, hasImageUpload: true },
  'galeri-video': { table: 'galleries', title: 'Galeri Video YouTube', cols: ['title', 'youtube_url', 'event_date'], fields: [
    { name: 'title', label: 'Judul Video', required: true },
    { name: 'youtube_url', label: 'URL YouTube', required: true },
    { name: 'event_date', label: 'Tanggal', type: 'date' },
  ], defaults: { media_type: 'video' } },
  dokumen: { table: 'documents', title: 'Dokumen Download', cols: ['title', 'category', 'file_name'], fields: [
    { name: 'title', label: 'Judul Dokumen', required: true },
    { name: 'category', label: 'Kategori', value: 'Akademik' },
    { name: 'file_name', label: 'Nama File', required: true },
    { name: 'file_url', label: 'URL Unduhan (Google Drive / Storage)', required: true },
    { name: 'description', label: 'Deskripsi' },
  ] },
};

async function logAudit(profile, action, moduleName, detail) {
  try {
    await supabase.from('activity_logs').insert({
      school_id: SUPABASE_CONFIG.SCHOOL_ID,
      user_id: profile?.id || null,
      user_name: profile?.name || 'Admin',
      role_code: profile?.roles?.code || 'super_admin',
      action: action,
      module: moduleName,
      detail: detail,
    });
  } catch (e) { /* silent */ }
}

export async function renderAdminShell(root, data, profile, activeModule, onExitToPublic, onRefreshData) {
  const roleCode = profile?.roles?.code || 'editor';
  const allowed = RBAC_MENUS[roleCode] || RBAC_MENUS.editor;
  const menus = ADMIN_MODULES.filter(function (m) { return allowed.indexOf(m.id) !== -1; });
  const mod = menus.some(function (m) { return m.id === activeModule; }) ? activeModule : 'dashboard';

  root.innerHTML =
    '<div class="admin-layout d-flex min-vh-100">' +
    '<aside class="admin-sidebar d-flex flex-column p-3 text-white">' +
    '<div class="d-flex align-items-center gap-2 pb-3 mb-3 border-bottom border-secondary border-opacity-25">' +
    '<div class="rounded-3 d-flex align-items-center justify-content-center fw-bold" style="width:36px;height:36px;background:var(--primary)">' + escapeHtml((data.school.level || 'S').slice(0, 3)) + '</div>' +
    '<div class="overflow-hidden"><div class="fw-bold small text-truncate">' + escapeHtml(data.school.name) + '</div><div class="text-white-50" style="font-size:11px">Admin CMS Supabase</div></div></div>' +
    '<nav class="nav flex-column gap-1 flex-grow-1 overflow-auto">' +
    menus.map(function (m) {
      return '<button type="button" data-admin-mod="' + m.id + '" class="btn btn-sm text-start d-flex align-items-center gap-2 px-3 py-2 ' + (m.id === mod ? 'btn-primary text-white fw-semibold' : 'text-white-50 admin-nav-btn') + '"><i class="bi ' + m.icon + '"></i><span>' + escapeHtml(m.label) + '</span></button>';
    }).join('') +
    '</nav>' +
    '<div class="pt-3 mt-3 border-top border-secondary border-opacity-25 d-grid gap-2">' +
    '<button id="btnAdminBackPublic" class="btn btn-outline-light btn-sm"><i class="bi bi-box-arrow-up-right me-1"></i>Website Publik</button>' +
    '<button id="btnAdminLogout" class="btn btn-danger btn-sm"><i class="bi bi-box-arrow-right me-1"></i>Keluar</button>' +
    '</div></aside>' +
    '<div class="flex-grow-1 d-flex flex-column bg-light overflow-hidden">' +
    '<header class="bg-white border-bottom px-4 py-3 d-flex flex-wrap justify-content-between align-items-center gap-2">' +
    '<div><div class="text-muted small">Dashboard Admin / ' + escapeHtml(profile?.roles?.name || roleCode) + '</div><h1 class="h5 fw-bold mb-0">' + escapeHtml((ADMIN_MODULES.find(function (m) { return m.id === mod; }) || {}).label || 'Dashboard') + '</h1></div>' +
    '<div class="small text-muted"><i class="bi bi-person-circle me-1"></i>' + escapeHtml(profile?.name || profile?.email) + '</div></header>' +
    '<main class="p-4 flex-grow-1 overflow-auto" id="adminMainBody"><div class="text-muted small">Memuat modul...</div></main>' +
    '</div></div>';

  root.querySelectorAll('[data-admin-mod]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      renderAdminShell(root, data, profile, btn.getAttribute('data-admin-mod'), onExitToPublic, onRefreshData);
    });
  });
  document.getElementById('btnAdminBackPublic')?.addEventListener('click', onExitToPublic);
  document.getElementById('btnAdminLogout')?.addEventListener('click', async function () {
    await signOut();
    location.hash = '#beranda';
    location.reload();
  });

  const body = document.getElementById('adminMainBody');
  await renderAdminModule(body, mod, data, profile, onRefreshData);
}

async function renderAdminModule(body, mod, data, profile, onRefreshData) {
  const sid = SUPABASE_CONFIG.SCHOOL_ID;

  // 1. DASHBOARD
  if (mod === 'dashboard') {
    const { count: ppdbCount } = await supabase.from('ppdb_applicants').select('*', { count: 'exact', head: true }).eq('school_id', sid);
    body.innerHTML =
      '<div class="row g-3 mb-4">' +
      '<div class="col-6 col-lg-3"><div class="card border-0 shadow-sm p-3"><div class="small text-muted">Berita Terbit</div><div class="h3 fw-bold mb-0">' + data.news.length + '</div></div></div>' +
      '<div class="col-6 col-lg-3"><div class="card border-0 shadow-sm p-3"><div class="small text-muted">Guru &amp; Tendik</div><div class="h3 fw-bold mb-0">' + (data.teachers.length + data.staff.length) + '</div></div></div>' +
      '<div class="col-6 col-lg-3"><div class="card border-0 shadow-sm p-3"><div class="small text-muted">Rombel</div><div class="h3 fw-bold mb-0">' + data.classes.length + '</div></div></div>' +
      '<div class="col-6 col-lg-3"><div class="card border-0 shadow-sm p-3"><div class="small text-muted">Pendaftar PPDB</div><div class="h3 fw-bold mb-0">' + (ppdbCount || 0) + '</div></div></div></div>' +
      '<div class="card border-0 shadow-sm p-4"><h2 class="h6 fw-bold mb-2">Selamat Datang di Dashboard Admin CMS</h2>' +
      '<p class="small text-muted mb-0">Seluruh perubahan yang Anda simpan di sini langsung tersimpan ke database <strong>Supabase PostgreSQL</strong> dan tampil secara real-time untuk seluruh pengunjung website publik. Mulailah dengan membuka menu <strong>Identitas Sekolah</strong> untuk mengganti nama sekolah, jenjang, NPSN, alamat, kontak, dan warna tema.</p></div>';
    return;
  }

  // 2. IDENTITAS SEKOLAH
  if (mod === 'identitas') {
    const s = data.school;
    body.innerHTML =
      '<form id="formIdentitas" class="card border-0 shadow-sm p-4"><div class="row g-3">' +
      '<div class="col-md-6"><label class="form-label small fw-semibold">Nama Sekolah</label><input name="name" value="' + escapeHtml(s.name) + '" required class="form-control form-control-sm"></div>' +
      '<div class="col-md-3"><label class="form-label small fw-semibold">Jenjang</label><select name="level" class="form-select form-select-sm">' + ['SD','SMP','SMA','SMK','MTs','MA'].map(function (lv) { return '<option' + (s.level === lv ? ' selected' : '') + '>' + lv + '</option>'; }).join('') + '</select></div>' +
      '<div class="col-md-3"><label class="form-label small fw-semibold">NPSN</label><input name="npsn" value="' + escapeHtml(s.npsn) + '" required class="form-control form-control-sm"></div>' +
      '<div class="col-md-4"><label class="form-label small fw-semibold">Akreditasi</label><input name="accreditation" value="' + escapeHtml(s.accreditation || '') + '" class="form-control form-control-sm"></div>' +
      '<div class="col-md-8"><label class="form-label small fw-semibold">Tagline / Slogan</label><input name="tagline" value="' + escapeHtml(s.tagline || '') + '" class="form-control form-control-sm"></div>' +
      '<div class="col-md-4"><label class="form-label small fw-semibold">Email Resmi</label><input name="email" type="email" value="' + escapeHtml(s.email || '') + '" class="form-control form-control-sm"></div>' +
      '<div class="col-md-4"><label class="form-label small fw-semibold">Telepon</label><input name="phone" value="' + escapeHtml(s.phone || '') + '" class="form-control form-control-sm"></div>' +
      '<div class="col-md-4"><label class="form-label small fw-semibold">Warna Tema Utama</label><input name="primary_color" type="color" value="' + escapeHtml(s.primary_color || '#1d4ed8') + '" class="form-control form-control-sm form-control-color w-100"></div>' +
      '<div class="col-12"><label class="form-label small fw-semibold">Alamat Lengkap</label><input name="address" value="' + escapeHtml(s.address || '') + '" class="form-control form-control-sm"></div>' +
      '<div class="col-md-6"><label class="form-label small fw-semibold">Nama Kepala Sekolah</label><input name="principal_name" value="' + escapeHtml(s.principal_name || '') + '" class="form-control form-control-sm"></div>' +
      '<div class="col-md-6"><label class="form-label small fw-semibold">NIP Kepala Sekolah</label><input name="principal_nip" value="' + escapeHtml(s.principal_nip || '') + '" class="form-control form-control-sm"></div>' +
      '<div class="col-md-6"><label class="form-label small fw-semibold">URL Foto Kepala Sekolah</label><input name="principal_photo_url" value="' + escapeHtml(s.principal_photo_url || '') + '" placeholder="https://..." class="form-control form-control-sm"></div>' +
      '<div class="col-md-6"><label class="form-label small fw-semibold">Atau Upload Foto Kepala Sekolah (public-media)</label><input name="principal_photo_file" type="file" accept="image/*" class="form-control form-control-sm"></div>' +
      '<div class="col-12"><label class="form-label small fw-semibold">Sambutan Kepala Sekolah</label><textarea name="principal_greeting" rows="3" class="form-control form-control-sm">' + escapeHtml(s.principal_greeting || '') + '</textarea></div>' +
      '<div class="col-md-6"><label class="form-label small fw-semibold">URL Logo Sekolah</label><input name="logo_url" value="' + escapeHtml(s.logo_url || '') + '" placeholder="https://..." class="form-control form-control-sm"></div>' +
      '<div class="col-md-6"><label class="form-label small fw-semibold">Atau Upload Logo Sekolah (public-media)</label><input name="logo_file" type="file" accept="image/*" class="form-control form-control-sm"></div>' +
      '<div class="col-12"><label class="form-label small fw-semibold">URL Embed Peta (iframe src)</label><input name="map_embed_url" value="' + escapeHtml(s.map_embed_url || '') + '" placeholder="https://www.google.com/maps/embed?..." class="form-control form-control-sm"></div>' +
      '<div class="col-12"><button type="submit" class="btn btn-primary fw-semibold px-4">Simpan Identitas Sekolah</button></div></div></form>';
    document.getElementById('formIdentitas').addEventListener('submit', async function (e) {
      e.preventDefault();
      const fd = new FormData(e.target);
      const logoFile = fd.get('logo_file');
      const photoFile = fd.get('principal_photo_file');
      const payload = {
        name: fd.get('name'),
        level: fd.get('level'),
        npsn: fd.get('npsn'),
        accreditation: fd.get('accreditation'),
        tagline: fd.get('tagline'),
        email: fd.get('email'),
        phone: fd.get('phone'),
        primary_color: fd.get('primary_color'),
        address: fd.get('address'),
        principal_name: fd.get('principal_name'),
        principal_nip: fd.get('principal_nip'),
        principal_photo_url: fd.get('principal_photo_url'),
        principal_greeting: fd.get('principal_greeting'),
        logo_url: fd.get('logo_url'),
        map_embed_url: fd.get('map_embed_url'),
      };
      if (logoFile && logoFile.size > 0) {
        try { payload.logo_url = (await uploadPublicMedia(logoFile, 'branding')).publicUrl; }
        catch (err) { showToast('Upload logo gagal: ' + err.message, 'warning'); }
      }
      if (photoFile && photoFile.size > 0) {
        try { payload.principal_photo_url = (await uploadPublicMedia(photoFile, 'principal')).publicUrl; }
        catch (err) { showToast('Upload foto gagal: ' + err.message, 'warning'); }
      }
      const { error } = await supabase.from('schools').update(payload).eq('id', sid);
      if (error) return showToast('Gagal menyimpan: ' + error.message, 'danger');
      await logAudit(profile, 'UPDATE', 'Identitas Sekolah', 'Memperbarui identitas ' + payload.name);
      showToast('Identitas sekolah berhasil disimpan permanen ke Supabase!', 'success');
      const fresh = await onRefreshData();
      if (fresh) Object.assign(data, fresh);
    });
    return;
  }

  // 3. PROFIL SEKOLAH
  if (mod === 'profil') {
    const p = data.profile || {};
    const pp = p.principal_profile || {};
    body.innerHTML =
      '<form id="formProfil" class="card border-0 shadow-sm p-4"><div class="row g-3">' +
      '<div class="col-12"><label class="form-label small fw-semibold">Profil Singkat</label><textarea name="overview" rows="3" class="form-control form-control-sm">' + escapeHtml(p.overview || '') + '</textarea></div>' +
      '<div class="col-12"><label class="form-label small fw-semibold">Sejarah Sekolah</label><textarea name="history" rows="3" class="form-control form-control-sm">' + escapeHtml(p.history || '') + '</textarea></div>' +
      '<div class="col-12"><label class="form-label small fw-semibold">Visi</label><textarea name="vision" rows="2" class="form-control form-control-sm">' + escapeHtml(p.vision || '') + '</textarea></div>' +
      '<div class="col-12"><label class="form-label small fw-semibold">Misi (1 poin per baris)</label><textarea name="mission" rows="4" class="form-control form-control-sm">' + escapeHtml((Array.isArray(p.mission) ? p.mission : []).join('\n')) + '</textarea></div>' +
      '<div class="col-12"><label class="form-label small fw-semibold">Program Akademik</label><textarea name="academic_program" rows="3" class="form-control form-control-sm">' + escapeHtml(p.academic_program || '') + '</textarea></div>' +
      '<div class="col-12 border-top pt-3 mt-2"><h2 class="h6 fw-bold mb-1">Profil Kepala Sekolah</h2><p class="small text-muted mb-0">Ditampilkan pada halaman publik <strong>Profil → Kepala Sekolah</strong>.</p></div>' +
      '<div class="col-12"><label class="form-label small fw-semibold">Riwayat Pendidikan Kepala Sekolah</label><textarea name="principal_education" rows="2" class="form-control form-control-sm">' + escapeHtml(pp.education || '') + '</textarea></div>' +
      '<div class="col-12"><label class="form-label small fw-semibold">Pengalaman / Ringkasan Karier</label><textarea name="principal_career" rows="3" class="form-control form-control-sm">' + escapeHtml(pp.career_summary || pp.careerSummary || '') + '</textarea></div>' +
      '<div class="col-12"><label class="form-label small fw-semibold">Motto Kepemimpinan</label><textarea name="principal_motto" rows="2" class="form-control form-control-sm">' + escapeHtml(pp.motto || '') + '</textarea></div>' +
      '<div class="col-12"><button type="submit" class="btn btn-primary fw-semibold px-4">Simpan Profil Sekolah</button></div></div></form>';
    document.getElementById('formProfil').addEventListener('submit', async function (e) {
      e.preventDefault();
      const fd = new FormData(e.target);
      const missionArr = String(fd.get('mission') || '').split('\n').map(function (x) { return x.trim(); }).filter(Boolean);
      const payload = {
        school_id: sid,
        overview: fd.get('overview'),
        history: fd.get('history'),
        vision: fd.get('vision'),
        mission: missionArr,
        academic_program: fd.get('academic_program'),
        principal_profile: {
          education: String(fd.get('principal_education') || '').trim(),
          career_summary: String(fd.get('principal_career') || '').trim(),
          motto: String(fd.get('principal_motto') || '').trim(),
        },
      };
      const { error } = await supabase.from('school_profiles').upsert(payload, { onConflict: 'school_id' });
      if (error) return showToast('Gagal menyimpan: ' + error.message, 'danger');
      showToast('Profil & profil kepala sekolah berhasil disimpan permanen ke Supabase!', 'success');
      const fresh = await onRefreshData();
      if (fresh) Object.assign(data, fresh);
    });
    return;
  }

  // 4. BERITA (dengan upload gambar ke public-media)
  if (mod === 'berita') {
    const { data: rows } = await supabase.from('news').select('*').eq('school_id', sid).order('id', { ascending: false });
    body.innerHTML =
      '<form id="formNews" class="card border-0 shadow-sm p-4 mb-4"><h2 class="h6 fw-bold mb-3">Tulis Berita Baru</h2><div class="row g-3">' +
      '<div class="col-md-8"><input name="title" required placeholder="Judul berita..." class="form-control form-control-sm"></div>' +
      '<div class="col-md-4"><select name="status" class="form-select form-select-sm"><option value="Published">Published</option><option value="Draft">Draft</option></select></div>' +
      '<div class="col-12"><input name="excerpt" placeholder="Ringkasan singkat..." class="form-control form-control-sm"></div>' +
      '<div class="col-12"><textarea name="content" rows="4" required placeholder="Isi lengkap berita..." class="form-control form-control-sm"></textarea></div>' +
      '<div class="col-md-6"><input name="thumbnail_url" placeholder="URL gambar utama (opsional)" class="form-control form-control-sm"></div>' +
      '<div class="col-md-6"><input name="image_file" type="file" accept="image/*" class="form-control form-control-sm"></div>' +
      '<div class="col-12"><button type="submit" class="btn btn-primary btn-sm fw-semibold px-4">Terbitkan Berita</button></div></div></form>' +
      '<div class="card border-0 shadow-sm overflow-hidden"><div class="table-responsive"><table class="table table-hover small mb-0"><thead class="table-light"><tr><th>Judul</th><th>Status</th><th>Tanggal</th><th class="text-end">Aksi</th></tr></thead><tbody>' +
      (rows || []).map(function (r) {
        return '<tr><td class="fw-semibold">' + escapeHtml(r.title) + '</td><td>' + escapeHtml(r.status) + '</td><td>' + escapeHtml(formatDateId(r.published_at)) + '</td><td class="text-end"><button data-del-news="' + r.id + '" class="btn btn-outline-danger btn-sm py-0">Hapus</button></td></tr>';
      }).join('') + '</tbody></table></div></div>';

    document.getElementById('formNews').addEventListener('submit', async function (e) {
      e.preventDefault();
      const fd = new FormData(e.target);
      let thumb = String(fd.get('thumbnail_url') || '');
      const imgFile = fd.get('image_file');
      if (imgFile && imgFile.size > 0) {
        try {
          const up = await uploadPublicMedia(imgFile, 'news');
          thumb = up.publicUrl;
        } catch (err) {
          showToast('Upload gambar gagal: ' + err.message, 'warning');
        }
      }
      const { error } = await supabase.from('news').insert({
        school_id: sid,
        title: fd.get('title'),
        slug: slugify(fd.get('title')) + '-' + String(Date.now()).slice(-4),
        excerpt: fd.get('excerpt'),
        content: fd.get('content'),
        thumbnail_url: thumb || null,
        status: fd.get('status'),
        published_at: new Date().toISOString(),
      });
      if (error) return showToast('Gagal menambah berita: ' + error.message, 'danger');
      showToast('Berita berhasil disimpan!', 'success');
      await onRefreshData();
      renderAdminModule(body, 'berita', data, profile, onRefreshData);
    });
    body.querySelectorAll('[data-del-news]').forEach(function (btn) {
      btn.addEventListener('click', async function () {
        await supabase.from('news').delete().eq('id', btn.getAttribute('data-del-news'));
        showToast('Berita dihapus.', 'success');
        await onRefreshData();
        renderAdminModule(body, 'berita', data, profile, onRefreshData);
      });
    });
    return;
  }

  // 5. PPDB ONLINE ADMIN
  if (mod === 'ppdb') {
    const { data: apps } = await supabase.from('ppdb_applicants').select('*').eq('school_id', sid).order('id', { ascending: false });
    body.innerHTML =
      '<div class="d-flex justify-content-between align-items-center mb-3"><div class="small text-muted">Total pendaftar: <strong>' + (apps || []).length + '</strong></div>' +
      '<button id="btnExportPpdbCsv" class="btn btn-outline-primary btn-sm"><i class="bi bi-download me-1"></i>Export CSV</button></div>' +
      '<div class="card border-0 shadow-sm overflow-hidden"><div class="table-responsive"><table class="table table-hover small mb-0"><thead class="table-light"><tr><th>No. Reg</th><th>Nama</th><th>NISN</th><th>Jalur</th><th>Status</th></tr></thead><tbody>' +
      ((apps && apps.length) ? apps.map(function (a) {
        return '<tr><td class="fw-semibold">' + escapeHtml(a.registration_number) + '</td><td>' + escapeHtml(a.full_name) + '</td><td>' + escapeHtml(a.nisn) + '</td><td>' + escapeHtml(a.track) + '</td><td><select data-ppdb-id="' + a.id + '" class="form-select form-select-sm">' + PPDB_STATUSES.map(function (st) { return '<option' + (a.status === st ? ' selected' : '') + '>' + st + '</option>'; }).join('') + '</select></td></tr>';
      }).join('') : '<tr><td colspan="5" class="text-center text-muted py-4">Belum ada pendaftar PPDB.</td></tr>') +
      '</tbody></table></div></div>';
    body.querySelectorAll('[data-ppdb-id]').forEach(function (sel) {
      sel.addEventListener('change', async function () {
        const { error } = await supabase.from('ppdb_applicants').update({ status: sel.value }).eq('id', sel.getAttribute('data-ppdb-id'));
        if (error) return showToast('Gagal update status: ' + error.message, 'danger');
        showToast('Status pendaftar diperbarui.', 'success');
      });
    });
    document.getElementById('btnExportPpdbCsv')?.addEventListener('click', function () {
      const csv = toCsv(['NoReg', 'Nama', 'NISN', 'AsalSekolah', 'Jalur', 'Status'], (apps || []).map(function (a) { return [a.registration_number, a.full_name, a.nisn, a.origin_school, a.track, a.status]; }));
      downloadTextFile('laporan_ppdb.csv', csv, 'text/csv;charset=utf-8');
    });
    return;
  }

  // 6. PENGGUNA & HAK AKSES
  if (mod === 'pengguna') {
    const { data: users } = await supabase.from('users').select('id, name, email, status, role_id, roles(code, name)').order('id');
    body.innerHTML =
      '<div class="alert alert-info small">Untuk menambah atau mengganti email/password login admin, kelola akun di dashboard Supabase pada menu <strong>Authentication → Users</strong>, lalu tautkan ke tabel <code>public.users</code>.</div>' +
      '<div class="card border-0 shadow-sm overflow-hidden"><div class="table-responsive"><table class="table table-hover small mb-0"><thead class="table-light"><tr><th>Nama</th><th>Email</th><th>Peran</th><th>Status</th></tr></thead><tbody>' +
      (users || []).map(function (u) { return '<tr><td class="fw-semibold">' + escapeHtml(u.name) + '</td><td>' + escapeHtml(u.email) + '</td><td>' + escapeHtml(u.roles?.name || '-') + '</td><td>' + escapeHtml(u.status) + '</td></tr>'; }).join('') +
      '</tbody></table></div></div>';
    return;
  }

  // 7. BACKUP JSON
  if (mod === 'backup') {
    body.innerHTML = '<div class="card border-0 shadow-sm p-4"><h2 class="h6 fw-bold mb-2">Backup Data Portal (JSON)</h2><p class="small text-muted">Unduh seluruh data sekolah, berita, pengumuman, agenda, guru, siswa, galeri, dan dokumen dari Supabase ke satu berkas JSON.</p><button id="btnBackupJson" class="btn btn-primary btn-sm fw-semibold">Unduh Backup JSON</button></div>';
    document.getElementById('btnBackupJson').addEventListener('click', function () {
      downloadTextFile('backup_school_portal_' + new Date().toISOString().slice(0, 10) + '.json', JSON.stringify(data, null, 2), 'application/json');
      showToast('Backup JSON berhasil diunduh.', 'success');
    });
    return;
  }

  // 8. AUDIT LOG
  if (mod === 'audit') {
    const { data: logs } = await supabase.from('activity_logs').select('*').eq('school_id', sid).order('id', { ascending: false }).limit(50);
    body.innerHTML = '<div class="card border-0 shadow-sm overflow-hidden"><div class="table-responsive"><table class="table table-hover small mb-0"><thead class="table-light"><tr><th>Waktu</th><th>Pengguna</th><th>Modul</th><th>Aksi</th><th>Detail</th></tr></thead><tbody>' +
      ((logs && logs.length) ? logs.map(function (l) { return '<tr><td>' + escapeHtml(formatDateId(l.created_at)) + '</td><td class="fw-semibold">' + escapeHtml(l.user_name) + '</td><td>' + escapeHtml(l.module) + '</td><td>' + escapeHtml(l.action) + '</td><td>' + escapeHtml(l.detail) + '</td></tr>'; }).join('') : '<tr><td colspan="5" class="text-center text-muted py-4">Belum ada log aktivitas.</td></tr>') + '</tbody></table></div></div>';
    return;
  }

  // 9. GENERIC CRUD UNTUK MODUL LAINNYA
  const cfg = CRUD_CONFIG[mod];
  if (cfg) {
    let q = supabase.from(cfg.table).select('*').eq('school_id', sid).order('id', { ascending: false });
    if (cfg.defaults && cfg.defaults.media_type) q = q.eq('media_type', cfg.defaults.media_type);
    const { data: rows, error: loadErr } = await q;
    body.innerHTML =
      (loadErr ? '<div class="alert alert-warning small">Catatan akses: ' + escapeHtml(loadErr.message) + '. Pastikan Anda sudah menjalankan <code>supabase/upgrade_policies_and_seed.sql</code> di Supabase SQL Editor.</div>' : '') +
      '<form id="formCrud" class="card border-0 shadow-sm p-4 mb-4"><h2 class="h6 fw-bold mb-3">Tambah ' + escapeHtml(cfg.title) + '</h2><div class="row g-3">' +
      cfg.fields.map(function (f) {
        return '<div class="' + (f.type === 'textarea' ? 'col-12' : 'col-md-6') + '"><label class="form-label small fw-semibold">' + escapeHtml(f.label) + '</label>' +
          (f.type === 'textarea' ? '<textarea name="' + f.name + '" rows="3"' + (f.required ? ' required' : '') + ' class="form-control form-control-sm"></textarea>' : '<input name="' + f.name + '" type="' + (f.type || 'text') + '" value="' + escapeHtml(f.value || '') + '"' + (f.required ? ' required' : '') + ' class="form-control form-control-sm">') + '</div>';
      }).join('') +
      (cfg.hasImageUpload ? '<div class="col-12"><label class="form-label small fw-semibold">Atau Upload File Gambar ke Bucket public-media</label><input name="upload_file" type="file" accept="image/*" class="form-control form-control-sm"></div>' : '') +
      '<div class="col-12"><button type="submit" class="btn btn-primary btn-sm fw-semibold px-4">Simpan Data</button></div></div></form>' +
      '<div class="card border-0 shadow-sm overflow-hidden"><div class="table-responsive"><table class="table table-hover small mb-0"><thead class="table-light"><tr>' +
      cfg.cols.map(function (c) { return '<th>' + escapeHtml(c) + '</th>'; }).join('') + '<th class="text-end">Aksi</th></tr></thead><tbody>' +
      ((rows && rows.length) ? rows.map(function (r) {
        return '<tr>' + cfg.cols.map(function (c) { return '<td>' + escapeHtml(r[c] ?? '-') + '</td>'; }).join('') + '<td class="text-end"><button data-del-id="' + r.id + '" class="btn btn-outline-danger btn-sm py-0">Hapus</button></td></tr>';
      }).join('') : '<tr><td colspan="' + (cfg.cols.length + 1) + '" class="text-center text-muted py-4">Belum ada data.</td></tr>') + '</tbody></table></div></div>';

    document.getElementById('formCrud').addEventListener('submit', async function (e) {
      e.preventDefault();
      const fd = new FormData(e.target);
      const payload = Object.assign({ school_id: sid }, cfg.defaults || {});
      cfg.fields.forEach(function (f) {
        const val = fd.get(f.name);
        payload[f.name] = f.type === 'number' ? Number(val || 0) : (val || null);
      });
      if (cfg.hasImageUpload) {
        const file = fd.get('upload_file');
        if (file && file.size > 0) {
          try {
            const up = await uploadPublicMedia(file, mod);
            payload.cover_url = up.publicUrl;
          } catch (err) {
            showToast('Upload gagal: ' + err.message, 'warning');
          }
        }
      }
      const { error } = await supabase.from(cfg.table).insert(payload);
      if (error) return showToast('Gagal menyimpan: ' + error.message, 'danger');
      showToast('Data berhasil ditambahkan!', 'success');
      await onRefreshData();
      renderAdminModule(body, mod, data, profile, onRefreshData);
    });
    body.querySelectorAll('[data-del-id]').forEach(function (btn) {
      btn.addEventListener('click', async function () {
        const { error } = await supabase.from(cfg.table).delete().eq('id', btn.getAttribute('data-del-id'));
        if (error) return showToast('Gagal menghapus: ' + error.message, 'danger');
        showToast('Data berhasil dihapus.', 'success');
        await onRefreshData();
        renderAdminModule(body, mod, data, profile, onRefreshData);
      });
    });
  }
}
