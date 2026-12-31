import { supabase } from './supabaseClient.js';
import { SUPABASE_CONFIG } from './config.js';
import { RBAC_MENUS, signOut } from './auth.js';
import { uploadPublicMedia, getAuthorizedPpdbSignedUrl } from './storage.js';
import { PPDB_STATUSES } from './ppdb.js';
import { escapeHtml, slugify, getInitials, toCsv, downloadTextFile, showToast, formatDateId, toDateInputValue, fromDateInputToIso, parseImageWithPos, buildImageWithPos, imageFrameStyle, sanitizeUrl, exportToExcelOrCsv, confirmActionModal, isMissingSchemaError } from './uiHelpers.js';
import { IMPORT_CONFIGS, readSpreadsheetFile, mapRowsForModule, downloadTemplateXlsx, downloadTemplateCsv } from './excelImport.js';
import { formatBytesId } from './imageCompress.js';

function notifyCompressed(label, comp) {
  if (comp && comp.didCompress) {
    showToast(label + ' dikompres otomatis: ' + formatBytesId(comp.originalBytes) + ' → ' + formatBytesId(comp.compressedBytes) + ' (-' + comp.savedPercent + '%)', 'success');
  }
}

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
  { id: 'pesan', label: 'Pesan Masuk', icon: 'bi-envelope-paper' },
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
    { name: 'image_url', label: 'URL Gambar Banner (atau unggah file di bawah)', fullWidth: true },
    { name: 'cta_label', label: 'Teks Tombol', value: 'Daftar PPDB Online' },
    { name: 'cta_target', label: 'Target Tombol', value: 'ppdb' },
    { name: 'sort_order', label: 'Urutan', type: 'number', value: '1' },
  ], defaults: { is_active: true }, hasImageUpload: true, imageField: 'image_url' },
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
    { name: 'photo_url', label: 'URL Foto Guru (atau unggah file di bawah)', fullWidth: true },
  ], hasImageUpload: true, imageField: 'photo_url', showPhotoThumb: true },
  tendik: { table: 'staff', title: 'Tenaga Kependidikan', cols: ['name', 'position', 'unit', 'employment_status'], fields: [
    { name: 'name', label: 'Nama Lengkap', required: true },
    { name: 'position', label: 'Jabatan', required: true },
    { name: 'unit', label: 'Unit Kerja' },
    { name: 'employment_status', label: 'Status', value: 'PPPK' },
    { name: 'photo_url', label: 'URL Foto Tendik (atau unggah file di bawah)', fullWidth: true },
  ], hasImageUpload: true, imageField: 'photo_url', showPhotoThumb: true },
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

export async function renderAdminShell(root, data, profile, activeModule, onExitToPublic, onRefreshData, editContext) {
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
    '<main class="p-4 flex-grow-1 overflow-auto" id="adminMainBody">' +
    (profile && profile.unlinked
      ? '<div class="alert alert-warning rounded-3 small d-flex align-items-start gap-2 mb-3"><i class="bi bi-exclamation-triangle-fill mt-1"></i><div><strong>Akun belum tertaut ke tabel <code>public.users</code>:</strong> Anda masuk sebagai Editor terbatas. Agar akses penuh aktif, minta Super Admin menautkan Auth UID (<code>' + escapeHtml(profile.auth_uid || '-') + '</code>) di tabel <code>public.users</code> Supabase.</div></div>'
      : '') +
    '<div id="adminModuleContent"><div class="text-muted small">Memuat modul...</div></div></main>' +
    '</div></div>';

  root.querySelectorAll('[data-admin-mod]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      renderAdminShell(root, data, profile, btn.getAttribute('data-admin-mod'), onExitToPublic, onRefreshData, null);
    });
  });
  document.getElementById('btnAdminBackPublic')?.addEventListener('click', onExitToPublic);
  document.getElementById('btnAdminLogout')?.addEventListener('click', async function () {
    await signOut();
    location.hash = '#beranda';
    location.reload();
  });

  const body = document.getElementById('adminModuleContent') || document.getElementById('adminMainBody');
  await renderAdminModule(body, mod, data, profile, onRefreshData, editContext, onExitToPublic);
}

async function renderAdminModule(body, mod, data, profile, onRefreshData, editContext, onExitToPublic) {
  const sid = SUPABASE_CONFIG.SCHOOL_ID;

  // 1. DASHBOARD (KPI + Chart.js + Aktivitas Terbaru)
  if (mod === 'dashboard') {
    const [ppdbRes, studentRes, msgRes, logRes] = await Promise.all([
      supabase.from('ppdb_applicants').select('status').eq('school_id', sid),
      supabase.from('students').select('*', { count: 'exact', head: true }).eq('school_id', sid),
      supabase.from('contact_messages').select('*', { count: 'exact', head: true }).eq('school_id', sid).eq('is_read', false),
      supabase.from('activity_logs').select('*').eq('school_id', sid).order('id', { ascending: false }).limit(5),
    ]);
    const ppdbRows = ppdbRes.data || [];
    const totalSiswaDb = Number(studentRes.count) || data.classes.reduce(function (sum, c) { return sum + (Number(c.student_count) || 0); }, 0);
    const unreadMsgCount = msgRes.error ? 0 : (Number(msgRes.count) || 0);
    const recentLogs = logRes.data || [];

    const statusCounts = {};
    PPDB_STATUSES.forEach(function (st) { statusCounts[st] = 0; });
    ppdbRows.forEach(function (r) {
      const k = r.status || 'Menunggu verifikasi';
      statusCounts[k] = (statusCounts[k] || 0) + 1;
    });

    body.innerHTML =
      '<div class="row g-3 mb-4">' +
      '<div class="col-6 col-xl-2 col-lg-4"><div class="card border-0 shadow-sm p-3 h-100"><div class="small text-muted">Berita Terbit</div><div class="h3 fw-bold mb-0 text-primary">' + data.news.length + '</div></div></div>' +
      '<div class="col-6 col-xl-2 col-lg-4"><div class="card border-0 shadow-sm p-3 h-100"><div class="small text-muted">Guru &amp; Tendik</div><div class="h3 fw-bold mb-0">' + (data.teachers.length + data.staff.length) + '</div></div></div>' +
      '<div class="col-6 col-xl-2 col-lg-4"><div class="card border-0 shadow-sm p-3 h-100"><div class="small text-muted">Data Siswa</div><div class="h3 fw-bold mb-0 text-success">' + totalSiswaDb + '</div></div></div>' +
      '<div class="col-6 col-xl-2 col-lg-4"><div class="card border-0 shadow-sm p-3 h-100"><div class="small text-muted">Rombel</div><div class="h3 fw-bold mb-0">' + data.classes.length + '</div></div></div>' +
      '<div class="col-6 col-xl-2 col-lg-4"><div class="card border-0 shadow-sm p-3 h-100"><div class="small text-muted">Pendaftar PPDB</div><div class="h3 fw-bold mb-0 text-warning">' + ppdbRows.length + '</div></div></div>' +
      '<div class="col-6 col-xl-2 col-lg-4"><div class="card border-0 shadow-sm p-3 h-100"><div class="small text-muted">Pesan Belum Dibaca</div><div class="h3 fw-bold mb-0 text-danger">' + unreadMsgCount + '</div></div></div></div>' +
      '<div class="row g-3 mb-4">' +
      '<div class="col-lg-7"><div class="card border-0 shadow-sm p-4 h-100 admin-chart-card"><h2 class="h6 fw-bold mb-3"><i class="bi bi-bar-chart-fill text-primary me-2"></i>Distribusi Siswa per Rombel</h2><div style="height:240px"><canvas id="adminChartClasses"></canvas></div></div></div>' +
      '<div class="col-lg-5"><div class="card border-0 shadow-sm p-4 h-100 admin-chart-card"><h2 class="h6 fw-bold mb-3"><i class="bi bi-pie-chart-fill text-success me-2"></i>Status Pendaftar PPDB</h2><div style="height:240px"><canvas id="adminChartPpdb"></canvas></div></div></div></div>' +
      '<div class="card border-0 shadow-sm overflow-hidden">' +
      '<div class="px-4 py-3 border-bottom d-flex justify-content-between align-items-center"><h2 class="h6 fw-bold mb-0"><i class="bi bi-clock-history text-secondary me-2"></i>Aktivitas Terbaru</h2><span class="small text-muted">5 aktivitas terakhir</span></div>' +
      '<div class="table-responsive"><table class="table table-hover small mb-0"><thead class="table-light"><tr><th>Waktu</th><th>Pengguna</th><th>Modul</th><th>Aksi</th><th>Detail</th></tr></thead><tbody>' +
      (recentLogs.length ? recentLogs.map(function (l) {
        return '<tr><td class="text-nowrap">' + escapeHtml(formatDateId(l.created_at)) + '</td><td class="fw-semibold">' + escapeHtml(l.user_name) + '</td><td>' + escapeHtml(l.module) + '</td><td><span class="badge bg-light text-dark border">' + escapeHtml(l.action) + '</span></td><td>' + escapeHtml(l.detail) + '</td></tr>';
      }).join('') : '<tr><td colspan="5" class="text-center text-muted py-4">Belum ada log aktivitas tercatat.</td></tr>') +
      '</tbody></table></div></div>';

    if (window.Chart) {
      const c1 = document.getElementById('adminChartClasses');
      if (c1) {
        new window.Chart(c1, {
          type: 'bar',
          data: {
            labels: data.classes.length ? data.classes.map(function (c) { return c.name; }) : ['Belum Ada'],
            datasets: [{ label: 'Siswa', data: data.classes.length ? data.classes.map(function (c) { return Number(c.student_count) || 0; }) : [0], backgroundColor: '#1d4ed8', borderRadius: 6 }],
          },
          options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } } },
        });
      }
      const c2 = document.getElementById('adminChartPpdb');
      if (c2) {
        const labels = Object.keys(statusCounts).filter(function (k) { return statusCounts[k] > 0; });
        const vals = labels.map(function (k) { return statusCounts[k]; });
        new window.Chart(c2, {
          type: 'doughnut',
          data: {
            labels: labels.length ? labels : ['Belum Ada Pendaftar'],
            datasets: [{ data: vals.length ? vals : [1], backgroundColor: vals.length ? ['#f59e0b', '#ef4444', '#0ea5e9', '#10b981', '#64748b', '#1d4ed8'] : ['#e2e8f0'] }],
          },
          options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom', labels: { boxWidth: 12, font: { size: 11 } } } } },
        });
      }
    }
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
      '<div class="col-12 border-top pt-3 mt-2"><h2 class="h6 fw-bold mb-1"><i class="bi bi-share text-primary me-1"></i>WhatsApp &amp; Media Sosial Resmi (Opsional)</h2><p class="small text-muted mb-0">Kosongkan kolom yang tidak digunakan. Akan tampil otomatis di footer dan halaman Kontak.</p></div>' +
      '<div class="col-md-4"><label class="form-label small fw-semibold">Nomor WhatsApp Sekolah</label><input name="whatsapp_number" value="' + escapeHtml(s.whatsapp_number || '') + '" placeholder="0812xxxxxxxx" class="form-control form-control-sm"></div>' +
      '<div class="col-md-4"><label class="form-label small fw-semibold">Instagram URL</label><input name="instagram_url" value="' + escapeHtml(s.instagram_url || '') + '" placeholder="https://instagram.com/..." class="form-control form-control-sm"></div>' +
      '<div class="col-md-4"><label class="form-label small fw-semibold">YouTube URL</label><input name="youtube_url" value="' + escapeHtml(s.youtube_url || '') + '" placeholder="https://youtube.com/@..." class="form-control form-control-sm"></div>' +
      '<div class="col-md-6"><label class="form-label small fw-semibold">Facebook URL</label><input name="facebook_url" value="' + escapeHtml(s.facebook_url || '') + '" placeholder="https://facebook.com/..." class="form-control form-control-sm"></div>' +
      '<div class="col-md-6"><label class="form-label small fw-semibold">TikTok URL</label><input name="tiktok_url" value="' + escapeHtml(s.tiktok_url || '') + '" placeholder="https://tiktok.com/@..." class="form-control form-control-sm"></div>' +
      '<div class="col-12"><button type="submit" class="btn btn-primary fw-semibold px-4">Simpan Identitas Sekolah</button></div></div></form>';
    document.getElementById('formIdentitas').addEventListener('submit', async function (e) {
      e.preventDefault();
      const fd = new FormData(e.target);
      const logoFile = fd.get('logo_file');
      const photoFile = fd.get('principal_photo_file');
      const basePayload = {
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
      const socialPayload = {
        whatsapp_number: String(fd.get('whatsapp_number') || '').trim() || null,
        instagram_url: String(fd.get('instagram_url') || '').trim() || null,
        youtube_url: String(fd.get('youtube_url') || '').trim() || null,
        facebook_url: String(fd.get('facebook_url') || '').trim() || null,
        tiktok_url: String(fd.get('tiktok_url') || '').trim() || null,
      };
      if (logoFile && logoFile.size > 0) {
        try {
          const upLogo = await uploadPublicMedia(logoFile, 'branding');
          basePayload.logo_url = upLogo.publicUrl;
          notifyCompressed('Logo sekolah', upLogo.compression);
        } catch (err) { showToast('Upload logo gagal: ' + err.message, 'warning'); }
      }
      if (photoFile && photoFile.size > 0) {
        try {
          const upPhoto = await uploadPublicMedia(photoFile, 'principal');
          basePayload.principal_photo_url = upPhoto.publicUrl;
          notifyCompressed('Foto kepala sekolah', upPhoto.compression);
        } catch (err) { showToast('Upload foto gagal: ' + err.message, 'warning'); }
      }
      let { error } = await supabase.from('schools').update(Object.assign({}, basePayload, socialPayload)).eq('id', sid);
      let usedFallback = false;
      if (error && isMissingSchemaError(error)) {
        const retry = await supabase.from('schools').update(basePayload).eq('id', sid);
        error = retry.error;
        usedFallback = !error;
      }
      if (error) return showToast('Gagal menyimpan: ' + error.message, 'danger');
      await logAudit(profile, 'UPDATE', 'Identitas Sekolah', 'Memperbarui identitas ' + basePayload.name);
      if (usedFallback) {
        showToast('Identitas utama tersimpan! Jalankan supabase/upgrade_features_v2.sql di Supabase untuk mengaktifkan kolom WhatsApp & media sosial.', 'warning');
      } else {
        showToast('Identitas sekolah berhasil disimpan permanen ke Supabase!', 'success');
      }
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

  // 4. BERITA (Edit + Tanggal Publikasi + Upload + Atur Posisi Gambar & Pratinjau Langsung)
  if (mod === 'berita') {
    const { data: rows } = await supabase.from('news').select('*').eq('school_id', sid).order('published_at', { ascending: false }).order('id', { ascending: false });
    const list = rows || [];
    const targetEditId = editContext && editContext.id ? String(editContext.id) : '';
    const initialEdit = targetEditId ? list.find(function (r) { return String(r.id) === targetEditId; }) || null : null;
    const initialDateVal = initialEdit && initialEdit.published_at ? toDateInputValue(initialEdit.published_at) : toDateInputValue(new Date());
    const initImg = parseImageWithPos(initialEdit ? initialEdit.thumbnail_url : '');
    let editingId = initialEdit ? initialEdit.id : null;
    let imgState = {
      x: initImg.x,
      y: initImg.y,
      fit: initImg.fit,
      layout: initImg.layout,
      height: initImg.height,
    };
    let localPreviewUrl = '';

    const layoutOptions = [
      { key: 'top', label: 'Atas (Banner)', icon: 'bi-layout-text-window-reverse' },
      { key: 'left', label: 'Kiri Teks', icon: 'bi-layout-sidebar' },
      { key: 'right', label: 'Kanan Teks', icon: 'bi-layout-sidebar-reverse' },
      { key: 'full', label: 'Lebar Penuh', icon: 'bi-aspect-ratio' },
      { key: 'bottom', label: 'Bawah Teks', icon: 'bi-layout-text-window' },
    ];
    const presets = [
      { x: 0, y: 0, icon: 'bi-arrow-up-left', label: 'Kiri Atas' },
      { x: 50, y: 0, icon: 'bi-arrow-up', label: 'Atas Tengah' },
      { x: 100, y: 0, icon: 'bi-arrow-up-right', label: 'Kanan Atas' },
      { x: 0, y: 50, icon: 'bi-arrow-left', label: 'Kiri Tengah' },
      { x: 50, y: 50, icon: 'bi-crosshair', label: 'Tengah' },
      { x: 100, y: 50, icon: 'bi-arrow-right', label: 'Kanan Tengah' },
      { x: 0, y: 100, icon: 'bi-arrow-down-left', label: 'Kiri Bawah' },
      { x: 50, y: 100, icon: 'bi-arrow-down', label: 'Bawah Tengah' },
      { x: 100, y: 100, icon: 'bi-arrow-down-right', label: 'Kanan Bawah' },
    ];

    body.innerHTML =
      '<form id="formNews" class="card border-0 shadow-sm p-4 mb-4">' +
      '<div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">' +
      '<div><h2 class="h6 fw-bold mb-0">' + (initialEdit ? '<i class="bi bi-pencil-square text-primary me-1"></i>Edit Berita Sekolah' : '<i class="bi bi-plus-circle text-primary me-1"></i>Tulis Berita Baru') + '</h2>' +
      (initialEdit ? '<div class="small text-muted">Sedang mengedit: <strong>' + escapeHtml(initialEdit.title) + '</strong></div>' : '<div class="small text-muted">Atur teks, unggah gambar, dan geser posisi gambar sebelum diterbitkan.</div>') +
      '</div>' +
      '<div class="d-flex gap-2">' +
      (initialEdit && initialEdit.status === 'Published' ? '<a href="#berita/' + escapeHtml(initialEdit.slug || initialEdit.id) + '" id="btnViewNewsPublic" class="btn btn-outline-primary btn-sm"><i class="bi bi-eye me-1"></i>Lihat di Web</a>' : '') +
      (initialEdit ? '<button type="button" id="btnCancelEditNews" class="btn btn-outline-secondary btn-sm">Batal Edit</button>' : '') +
      '</div></div>' +

      '<div class="row g-3">' +
      '<div class="col-md-6"><label class="form-label small fw-semibold">Judul Berita *</label><input name="title" required value="' + escapeHtml(initialEdit ? initialEdit.title : '') + '" placeholder="Judul berita..." class="form-control form-control-sm"></div>' +
      '<div class="col-md-3"><label class="form-label small fw-semibold">Tanggal Publikasi *</label><input name="published_at" type="date" required value="' + escapeHtml(initialDateVal) + '" class="form-control form-control-sm"></div>' +
      '<div class="col-md-3"><label class="form-label small fw-semibold">Status</label><select name="status" class="form-select form-select-sm"><option value="Published"' + (initialEdit && initialEdit.status === 'Draft' ? '' : ' selected') + '>Published (Terbit)</option><option value="Draft"' + (initialEdit && initialEdit.status === 'Draft' ? ' selected' : '') + '>Draft (Konsep)</option></select></div>' +
      '<div class="col-12"><label class="form-label small fw-semibold">Ringkasan Singkat</label><input name="excerpt" value="' + escapeHtml(initialEdit ? (initialEdit.excerpt || '') : '') + '" placeholder="Ringkasan singkat yang tampil di kartu berita..." class="form-control form-control-sm"></div>' +
      '<div class="col-12"><label class="form-label small fw-semibold">Isi Lengkap Berita *</label><textarea name="content" rows="5" required placeholder="Isi lengkap berita..." class="form-control form-control-sm">' + escapeHtml(initialEdit ? (initialEdit.content || '') : '') + '</textarea></div>' +
      '<div class="col-md-6"><label class="form-label small fw-semibold">URL Gambar Utama (opsional)</label><input name="thumbnail_url" value="' + escapeHtml(initImg.url) + '" placeholder="https://..." class="form-control form-control-sm"></div>' +
      '<div class="col-md-6"><label class="form-label small fw-semibold">Atau Upload Gambar (public-media)</label><input name="image_file" type="file" accept="image/*" class="form-control form-control-sm"></div>' +

      // Panel Interaktif Atur Posisi Gambar
      '<div class="col-12"><div class="img-pos-studio p-3 p-md-4 mt-1">' +
      '<div class="d-flex flex-column flex-sm-row justify-content-between align-items-sm-center gap-2 mb-3">' +
      '<div class="min-w-0"><div class="fw-bold small text-dark"><i class="bi bi-bounding-box-circles text-primary me-1"></i>Atur Posisi &amp; Tata Letak Gambar Berita</div>' +
      '<div class="text-muted" style="font-size:12px">Seret atau klik pada gambar pratinjau untuk menggeser titik fokus agar bagian penting (misalnya wajah) tidak terpotong.</div></div>' +
      '<button type="button" id="btnResetImgPos" class="btn btn-outline-secondary btn-sm py-1 text-nowrap flex-shrink-0"><i class="bi bi-arrow-counterclockwise me-1"></i>Reset Posisi</button></div>' +

      '<div class="mb-3"><label class="form-label small fw-semibold mb-2">Posisi Gambar di Halaman Berita</label><div class="d-flex flex-wrap gap-2" id="imgLayoutBtns">' +
      layoutOptions.map(function (opt) {
        return '<button type="button" data-img-layout="' + opt.key + '" class="img-pos-layout-btn ' + (imgState.layout === opt.key ? 'active' : '') + '"><i class="bi ' + opt.icon + ' me-1"></i>' + escapeHtml(opt.label) + '</button>';
      }).join('') +
      '</div></div>' +

      '<div class="row g-3 align-items-start">' +
      '<div class="col-lg-6">' +
      '<div class="small fw-semibold mb-1 d-flex justify-content-between"><span>Kanvas Atur Fokus Gambar</span><span class="text-primary tabular-nums" id="imgPosReadout">X: ' + imgState.x + '% · Y: ' + imgState.y + '%</span></div>' +
      '<div class="img-pos-stage" id="imgPosStage" style="height:260px">' +
      '<img id="imgPosPreviewEl" src="" alt="Pratinjau posisi gambar" class="d-none">' +
      '<div id="imgPosEmptyHint" class="h-100 d-flex flex-column align-items-center justify-content-center text-muted small p-3 text-center"><i class="bi bi-image fs-2 mb-1 opacity-50"></i><span>Isi URL gambar atau upload foto di atas untuk mengatur posisinya.</span></div>' +
      '<div id="imgPosMarker" class="img-pos-marker d-none"></div>' +
      '</div></div>' +

      '<div class="col-lg-6"><div class="row g-3">' +
      '<div class="col-sm-6"><div class="small fw-semibold mb-2">Preset 9 Titik</div><div class="img-pos-grid" id="imgPosPresets">' +
      presets.map(function (pt) {
        return '<button type="button" class="img-pos-grid-btn" data-pos-x="' + pt.x + '" data-pos-y="' + pt.y + '" title="' + pt.label + '"><i class="bi ' + pt.icon + '"></i></button>';
      }).join('') +
      '</div></div>' +
      '<div class="col-sm-6"><label class="form-label small fw-semibold mb-2">Mode Bingkai</label>' +
      '<select id="imgFitSelect" class="form-select form-select-sm mb-2">' +
      '<option value="cover"' + (imgState.fit === 'cover' ? ' selected' : '') + '>Penuhi Bingkai (Cover)</option>' +
      '<option value="contain"' + (imgState.fit === 'contain' ? ' selected' : '') + '>Tampilkan Utuh (Contain)</option>' +
      '</select>' +
      '<label class="form-label small fw-semibold mb-1 d-flex justify-content-between"><span>Tinggi Gambar</span><span class="text-primary tabular-nums" id="imgHeightReadout">' + imgState.height + 'px</span></label>' +
      '<input id="imgHeightRange" type="range" min="220" max="620" step="20" value="' + imgState.height + '" class="form-range">' +
      '</div>' +
      '<div class="col-6"><label class="form-label small fw-semibold mb-1 d-flex justify-content-between"><span>Horizontal (X)</span><span class="tabular-nums" id="imgXVal">' + imgState.x + '%</span></label><input id="imgPosXRange" type="range" min="0" max="100" value="' + imgState.x + '" class="form-range"></div>' +
      '<div class="col-6"><label class="form-label small fw-semibold mb-1 d-flex justify-content-between"><span>Vertikal (Y)</span><span class="tabular-nums" id="imgYVal">' + imgState.y + '%</span></label><input id="imgPosYRange" type="range" min="0" max="100" value="' + imgState.y + '" class="form-range"></div>' +
      '</div></div></div>' +

      '<div class="mt-3 pt-3 border-top"><div class="small fw-semibold mb-2 text-muted"><i class="bi bi-eye me-1"></i>Pratinjau Tata Letak Sebelum Diterbitkan</div>' +
      '<div id="newsMiniLivePreview" class="img-pos-live-preview p-3"></div></div>' +
      '</div></div>' +

      '<div class="col-12 d-flex flex-wrap gap-2 pt-1">' +
      '<button type="submit" class="btn btn-primary btn-sm fw-semibold px-4 py-2"><i class="bi bi-check2-circle me-1"></i>' + (initialEdit ? 'Simpan Perubahan' : 'Terbitkan Berita') + '</button>' +
      (initialEdit ? '<button type="button" id="btnCancelEditNews2" class="btn btn-outline-secondary btn-sm px-3">Batal</button>' : '') +
      '</div></div></form>' +

      '<div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2">' +
      '<div class="input-group input-group-sm" style="max-width:320px"><span class="input-group-text bg-white border-end-0 text-muted"><i class="bi bi-search"></i></span><input id="adminNewsSearch" type="search" class="form-control border-start-0" placeholder="Cari judul berita..."></div>' +
      '<button type="button" id="btnExportNewsExcel" class="btn btn-outline-success btn-sm fw-semibold"><i class="bi bi-file-earmark-excel me-1"></i>Export Excel</button>' +
      '</div>' +
      '<div class="card border-0 shadow-sm overflow-hidden"><div class="table-responsive"><table id="adminNewsTable" class="table table-hover align-middle small mb-0"><thead class="table-light"><tr><th style="width:74px">Gambar</th><th>Judul</th><th>Posisi</th><th>Status</th><th>Tanggal</th><th class="text-end">Aksi</th></tr></thead><tbody>' +
      (list.length ? list.map(function (r) {
        const pi = parseImageWithPos(r.thumbnail_url);
        const layoutLabel = (layoutOptions.find(function (o) { return o.key === pi.layout; }) || {}).label || 'Atas';
        return '<tr data-search-row="' + escapeHtml((r.title + ' ' + r.status).toLowerCase()) + '"' + (editingId === r.id ? ' class="table-primary"' : '') + '>' +
          '<td>' + (pi.url ? '<img src="' + escapeHtml(pi.url) + '" alt="" class="rounded-2 border" style="width:58px;height:40px;object-fit:' + pi.fit + ';object-position:' + pi.x + '% ' + pi.y + '%">' : '<div class="rounded-2 bg-light border d-flex align-items-center justify-content-center text-muted" style="width:58px;height:40px"><i class="bi bi-image"></i></div>') + '</td>' +
          '<td class="fw-semibold">' + escapeHtml(r.title) + '</td>' +
          '<td class="text-muted">' + escapeHtml(layoutLabel) + (pi.url ? ' <span class="tabular-nums">(' + pi.x + '%,' + pi.y + '%)</span>' : '') + '</td>' +
          '<td><span class="' + (r.status === 'Published' ? 'text-success fw-semibold' : 'text-secondary') + '">' + escapeHtml(r.status) + '</span></td>' +
          '<td class="text-nowrap">' + escapeHtml(formatDateId(r.published_at)) + '</td>' +
          '<td class="text-end text-nowrap">' +
          '<button type="button" data-edit-news="' + r.id + '" class="btn btn-outline-primary btn-sm py-0 me-1"><i class="bi bi-pencil me-1"></i>Edit</button>' +
          (r.status === 'Published' ? '<a href="#berita/' + escapeHtml(r.slug || r.id) + '" data-view-news class="btn btn-outline-secondary btn-sm py-0 me-1" title="Lihat halaman terbit"><i class="bi bi-eye"></i></a>' : '') +
          '<button type="button" data-del-news="' + r.id + '" data-del-label="' + escapeHtml(r.title) + '" class="btn btn-outline-danger btn-sm py-0">Hapus</button></td></tr>';
      }).join('') : '<tr><td colspan="6" class="text-center text-muted py-4">Belum ada berita.</td></tr>') +
      '</tbody></table></div></div>';

    const form = document.getElementById('formNews');
    const urlInput = form.querySelector('[name="thumbnail_url"]');
    const fileInput = form.querySelector('[name="image_file"]');
    const titleInput = form.querySelector('[name="title"]');
    const dateInput = form.querySelector('[name="published_at"]');
    const contentInput = form.querySelector('[name="content"]');
    const stage = document.getElementById('imgPosStage');
    const previewEl = document.getElementById('imgPosPreviewEl');
    const emptyHint = document.getElementById('imgPosEmptyHint');
    const marker = document.getElementById('imgPosMarker');
    const xRange = document.getElementById('imgPosXRange');
    const yRange = document.getElementById('imgPosYRange');
    const heightRange = document.getElementById('imgHeightRange');
    const fitSelect = document.getElementById('imgFitSelect');
    const miniPreview = document.getElementById('newsMiniLivePreview');

    function getActivePreviewSrc() {
      if (localPreviewUrl) return localPreviewUrl;
      return sanitizeUrl(String(urlInput.value || '').split('#imgpos=')[0].trim());
    }

    function updateImageStudioUI() {
      const src = getActivePreviewSrc();
      const posStr = imgState.x + '% ' + imgState.y + '%';
      document.getElementById('imgPosReadout').textContent = 'X: ' + imgState.x + '% · Y: ' + imgState.y + '%';
      document.getElementById('imgXVal').textContent = imgState.x + '%';
      document.getElementById('imgYVal').textContent = imgState.y + '%';
      document.getElementById('imgHeightReadout').textContent = imgState.height + 'px';
      xRange.value = String(imgState.x);
      yRange.value = String(imgState.y);
      heightRange.value = String(imgState.height);
      fitSelect.value = imgState.fit;

      if (src) {
        if (previewEl.getAttribute('src') !== src) previewEl.setAttribute('src', src);
        previewEl.classList.remove('d-none');
        emptyHint.classList.add('d-none');
        previewEl.style.objectFit = imgState.fit;
        previewEl.style.objectPosition = posStr;
        marker.classList.remove('d-none');
        marker.style.left = imgState.x + '%';
        marker.style.top = imgState.y + '%';
      } else {
        previewEl.classList.add('d-none');
        emptyHint.classList.remove('d-none');
        marker.classList.add('d-none');
      }

      body.querySelectorAll('[data-img-layout]').forEach(function (b) {
        b.classList.toggle('active', b.getAttribute('data-img-layout') === imgState.layout);
      });
      body.querySelectorAll('[data-pos-x]').forEach(function (b) {
        b.classList.toggle('active', Number(b.getAttribute('data-pos-x')) === imgState.x && Number(b.getAttribute('data-pos-y')) === imgState.y);
      });

      // Live mini article layout preview
      const previewTitle = escapeHtml(titleInput.value || 'Judul Berita Sekolah Anda');
      const previewDate = escapeHtml(formatDateId(fromDateInputToIso(dateInput?.value, initialEdit ? initialEdit.published_at : null)));
      const previewText = escapeHtml((contentInput.value || 'Isi lengkap berita akan tampil berdampingan atau di bawah gambar sesuai tata letak yang Anda pilih di atas.').slice(0, 180));
      const miniHeight = Math.max(100, Math.round(imgState.height * 0.34));
      const imgBlock = src
        ? '<img src="' + escapeHtml(src) + '" alt="" class="rounded-3 w-100 border" style="height:' + miniHeight + 'px;object-fit:' + imgState.fit + ';object-position:' + posStr + ';background:#f1f5f9">'
        : '<div class="rounded-3 d-flex align-items-center justify-content-center text-muted border bg-light" style="height:105px;font-size:12px"><i class="bi bi-image me-1"></i>Belum ada gambar</div>';
      const textBlock = '<div><div class="text-muted mb-1" style="font-size:11px"><i class="bi bi-calendar3 me-1"></i>' + previewDate + '</div><div class="fw-bold small mb-1">' + previewTitle + '</div><div class="text-muted" style="font-size:11.5px;line-height:1.55">' + previewText + '</div></div>';

      if (imgState.layout === 'left') {
        miniPreview.innerHTML = '<div class="row g-3 align-items-start"><div class="col-5">' + imgBlock + '</div><div class="col-7">' + textBlock + '</div></div>';
      } else if (imgState.layout === 'right') {
        miniPreview.innerHTML = '<div class="row g-3 align-items-start"><div class="col-7">' + textBlock + '</div><div class="col-5">' + imgBlock + '</div></div>';
      } else if (imgState.layout === 'bottom') {
        miniPreview.innerHTML = '<div class="d-grid gap-2">' + textBlock + imgBlock + '</div>';
      } else {
        miniPreview.innerHTML = '<div class="d-grid gap-2">' + imgBlock + textBlock + '</div>';
      }
    }

    // Drag / click focal point
    let dragging = false;
    function setFocalFromPointer(clientX, clientY) {
      if (!getActivePreviewSrc()) return;
      const rect = stage.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      imgState.x = Math.round(Math.min(100, Math.max(0, ((clientX - rect.left) / rect.width) * 100)));
      imgState.y = Math.round(Math.min(100, Math.max(0, ((clientY - rect.top) / rect.height) * 100)));
      updateImageStudioUI();
    }
    stage.addEventListener('pointerdown', function (e) {
      if (!getActivePreviewSrc()) return;
      dragging = true;
      stage.setPointerCapture?.(e.pointerId);
      setFocalFromPointer(e.clientX, e.clientY);
    });
    stage.addEventListener('pointermove', function (e) {
      if (dragging) setFocalFromPointer(e.clientX, e.clientY);
    });
    stage.addEventListener('pointerup', function () { dragging = false; });
    stage.addEventListener('pointercancel', function () { dragging = false; });

    body.querySelectorAll('[data-img-layout]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        imgState.layout = btn.getAttribute('data-img-layout');
        updateImageStudioUI();
      });
    });
    body.querySelectorAll('[data-pos-x]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        imgState.x = Number(btn.getAttribute('data-pos-x'));
        imgState.y = Number(btn.getAttribute('data-pos-y'));
        updateImageStudioUI();
      });
    });
    xRange.addEventListener('input', function () { imgState.x = Number(xRange.value); updateImageStudioUI(); });
    yRange.addEventListener('input', function () { imgState.y = Number(yRange.value); updateImageStudioUI(); });
    heightRange.addEventListener('input', function () { imgState.height = Number(heightRange.value); updateImageStudioUI(); });
    fitSelect.addEventListener('change', function () { imgState.fit = fitSelect.value; updateImageStudioUI(); });
    urlInput.addEventListener('input', function () {
      const parsed = parseImageWithPos(urlInput.value);
      if (urlInput.value.indexOf('#imgpos=') !== -1) {
        imgState = { x: parsed.x, y: parsed.y, fit: parsed.fit, layout: parsed.layout, height: parsed.height };
      }
      updateImageStudioUI();
    });
    titleInput.addEventListener('input', updateImageStudioUI);
    dateInput?.addEventListener('input', updateImageStudioUI);
    dateInput?.addEventListener('change', updateImageStudioUI);
    contentInput.addEventListener('input', updateImageStudioUI);
    fileInput.addEventListener('change', function () {
      if (localPreviewUrl) { URL.revokeObjectURL(localPreviewUrl); localPreviewUrl = ''; }
      const f = fileInput.files && fileInput.files[0];
      if (f) localPreviewUrl = URL.createObjectURL(f);
      updateImageStudioUI();
    });
    document.getElementById('btnResetImgPos')?.addEventListener('click', function () {
      imgState = { x: 50, y: 50, fit: 'cover', layout: 'top', height: 400 };
      updateImageStudioUI();
    });
    updateImageStudioUI();

    const cancelEditHandler = function () {
      if (localPreviewUrl) URL.revokeObjectURL(localPreviewUrl);
      renderAdminModule(body, 'berita', data, profile, onRefreshData, null, onExitToPublic);
    };
    document.getElementById('btnCancelEditNews')?.addEventListener('click', cancelEditHandler);
    document.getElementById('btnCancelEditNews2')?.addEventListener('click', cancelEditHandler);
    document.getElementById('btnViewNewsPublic')?.addEventListener('click', function () {
      if (onExitToPublic) onExitToPublic();
    });
    body.querySelectorAll('[data-view-news]').forEach(function (a) {
      a.addEventListener('click', function () {
        if (onExitToPublic) onExitToPublic();
      });
    });

    form.addEventListener('submit', async function (e) {
      e.preventDefault();
      const fd = new FormData(form);
      let baseThumb = String(fd.get('thumbnail_url') || '').split('#imgpos=')[0].trim();
      const imgFile = fd.get('image_file');
      if (imgFile && imgFile.size > 0) {
        try {
          const up = await uploadPublicMedia(imgFile, 'news');
          baseThumb = up.publicUrl;
          notifyCompressed('Gambar berita', up.compression);
        } catch (err) {
          showToast('Upload gambar gagal: ' + err.message, 'warning');
        }
      }
      const finalThumb = baseThumb ? buildImageWithPos(baseThumb, imgState) : null;
      const payload = {
        school_id: sid,
        title: fd.get('title'),
        excerpt: fd.get('excerpt'),
        content: fd.get('content'),
        thumbnail_url: finalThumb,
        status: fd.get('status'),
        published_at: fromDateInputToIso(fd.get('published_at'), initialEdit ? initialEdit.published_at : null),
      };
      let error = null;
      if (editingId) {
        const res = await supabase.from('news').update(payload).eq('id', editingId);
        error = res.error;
      } else {
        payload.slug = slugify(fd.get('title')) + '-' + String(Date.now()).slice(-4);
        const res = await supabase.from('news').insert(payload);
        error = res.error;
      }
      if (error) return showToast('Gagal menyimpan berita: ' + error.message, 'danger');
      if (localPreviewUrl) URL.revokeObjectURL(localPreviewUrl);
      await logAudit(profile, editingId ? 'UPDATE' : 'CREATE', 'Berita Sekolah', (editingId ? 'Mengedit ' : 'Menulis ') + payload.title);
      showToast(editingId ? 'Perubahan berita & posisi gambar berhasil disimpan!' : 'Berita berhasil diterbitkan!', 'success');
      const fresh = await onRefreshData();
      if (fresh) Object.assign(data, fresh);
      renderAdminModule(body, 'berita', data, profile, onRefreshData, null, onExitToPublic);
    });

    body.querySelectorAll('[data-edit-news]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (localPreviewUrl) URL.revokeObjectURL(localPreviewUrl);
        renderAdminModule(body, 'berita', data, profile, onRefreshData, { id: btn.getAttribute('data-edit-news') }, onExitToPublic);
        body.scrollTo?.({ top: 0, behavior: 'smooth' });
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    });

    document.getElementById('adminNewsSearch')?.addEventListener('input', function (e) {
      const q = String(e.target.value || '').trim().toLowerCase();
      body.querySelectorAll('#adminNewsTable tbody tr[data-search-row]').forEach(function (tr) {
        tr.classList.toggle('d-none', Boolean(q) && !tr.getAttribute('data-search-row').includes(q));
      });
    });
    document.getElementById('btnExportNewsExcel')?.addEventListener('click', function () {
      const fmt = exportToExcelOrCsv(
        'berita_sekolah_' + new Date().toISOString().slice(0, 10),
        'Berita',
        ['Judul', 'Status', 'Tanggal Publikasi', 'Ringkasan', 'Slug'],
        list.map(function (r) { return [r.title, r.status, toDateInputValue(r.published_at), r.excerpt || '', r.slug || '']; })
      );
      showToast('Data berita diekspor ke .' + fmt, 'success');
    });

    body.querySelectorAll('[data-del-news]').forEach(function (btn) {
      btn.addEventListener('click', async function () {
        const label = btn.getAttribute('data-del-label') || 'berita ini';
        const ok = await confirmActionModal({
          title: 'Hapus Berita',
          message: 'Apakah Anda yakin ingin menghapus "' + label + '"? Tindakan ini tidak dapat dibatalkan.',
          confirmLabel: 'Ya, Hapus Berita',
        });
        if (!ok) return;
        const { error } = await supabase.from('news').delete().eq('id', btn.getAttribute('data-del-news'));
        if (error) return showToast('Gagal menghapus: ' + error.message, 'danger');
        await logAudit(profile, 'DELETE', 'Berita Sekolah', 'Menghapus ' + label);
        showToast('Berita dihapus.', 'success');
        const fresh = await onRefreshData();
        if (fresh) Object.assign(data, fresh);
        renderAdminModule(body, 'berita', data, profile, onRefreshData, null, onExitToPublic);
      });
    });
    return;
  }

  // 5. PPDB ONLINE ADMIN (Search + Export Excel + Lihat Berkas Signed URL)
  if (mod === 'ppdb') {
    const [{ data: apps }, { data: docs }] = await Promise.all([
      supabase.from('ppdb_applicants').select('*').eq('school_id', sid).order('id', { ascending: false }),
      supabase.from('ppdb_documents').select('*').eq('school_id', sid),
    ]);
    const appList = apps || [];
    const docMap = {};
    (docs || []).forEach(function (d) {
      if (!docMap[d.applicant_id]) docMap[d.applicant_id] = [];
      docMap[d.applicant_id].push(d);
    });
    body.innerHTML =
      '<div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">' +
      '<div class="d-flex flex-wrap align-items-center gap-2">' +
      '<div class="input-group input-group-sm" style="width:260px"><span class="input-group-text bg-white border-end-0 text-muted"><i class="bi bi-search"></i></span><input id="adminPpdbSearch" type="search" class="form-control border-start-0" placeholder="Cari nama / NISN / no. reg..."></div>' +
      '<div class="small text-muted">Total pendaftar: <strong>' + appList.length + '</strong></div></div>' +
      '<button id="btnExportPpdbExcel" class="btn btn-outline-success btn-sm fw-semibold"><i class="bi bi-file-earmark-excel me-1"></i>Export Excel</button></div>' +
      '<div id="ppdbDocViewerBox" class="d-none alert alert-light border shadow-sm small mb-3"></div>' +
      '<div class="card border-0 shadow-sm overflow-hidden"><div class="table-responsive"><table id="adminPpdbTable" class="table table-hover align-middle small mb-0"><thead class="table-light"><tr><th>No. Reg</th><th>Nama</th><th>NISN</th><th>Jalur</th><th>Berkas</th><th>Status</th></tr></thead><tbody>' +
      (appList.length ? appList.map(function (a) {
        const aDocs = docMap[a.id] || [];
        const docBtn = aDocs.length
          ? '<button type="button" data-view-ppdb-docs="' + a.id + '" class="btn btn-outline-info btn-sm py-0 text-nowrap"><i class="bi bi-paperclip me-1"></i>Lihat (' + aDocs.length + ')</button>'
          : '<span class="text-muted">-</span>';
        return '<tr data-search-row="' + escapeHtml((a.registration_number + ' ' + a.full_name + ' ' + a.nisn + ' ' + (a.track || '')).toLowerCase()) + '"><td class="fw-semibold font-monospace">' + escapeHtml(a.registration_number) + '</td><td>' + escapeHtml(a.full_name) + '<div class="text-muted" style="font-size:11px">' + escapeHtml(a.origin_school || '') + '</div></td><td class="tabular-nums">' + escapeHtml(a.nisn) + '</td><td>' + escapeHtml(a.track) + '</td><td>' + docBtn + '</td><td><select data-ppdb-id="' + a.id + '" class="form-select form-select-sm" style="min-width:170px">' + PPDB_STATUSES.map(function (st) { return '<option' + (a.status === st ? ' selected' : '') + '>' + st + '</option>'; }).join('') + '</select></td></tr>';
      }).join('') : '<tr><td colspan="6" class="text-center text-muted py-4">Belum ada pendaftar PPDB.</td></tr>') +
      '</tbody></table></div></div>';

    document.getElementById('adminPpdbSearch')?.addEventListener('input', function (e) {
      const q = String(e.target.value || '').trim().toLowerCase();
      body.querySelectorAll('#adminPpdbTable tbody tr[data-search-row]').forEach(function (tr) {
        tr.classList.toggle('d-none', Boolean(q) && !tr.getAttribute('data-search-row').includes(q));
      });
    });

    body.querySelectorAll('[data-view-ppdb-docs]').forEach(function (btn) {
      btn.addEventListener('click', async function () {
        const appId = btn.getAttribute('data-view-ppdb-docs');
        const listDocs = docMap[appId] || [];
        const viewer = document.getElementById('ppdbDocViewerBox');
        if (!viewer || !listDocs.length) return;
        viewer.classList.remove('d-none');
        viewer.innerHTML = '<div class="text-muted">Membuat tautan berkas aman...</div>';
        const links = [];
        for (const d of listDocs) {
          try {
            const signed = await getAuthorizedPpdbSignedUrl(d.storage_path);
            links.push('<a href="' + escapeHtml(signed) + '" target="_blank" rel="noopener noreferrer" class="btn btn-sm btn-outline-primary rounded-pill me-2 mb-1"><i class="bi bi-file-earmark-arrow-down me-1"></i>' + escapeHtml(d.original_name || d.doc_type) + '</a>');
          } catch (err) {
            links.push('<span class="text-danger me-2">' + escapeHtml(d.original_name || d.doc_type) + ' (gagal: ' + escapeHtml(err.message) + ')</span>');
          }
        }
        viewer.innerHTML = '<div class="d-flex justify-content-between align-items-start gap-2"><div><div class="fw-bold mb-2"><i class="bi bi-shield-check text-success me-1"></i>Berkas Pendaftar (Tautan sementara aman)</div>' + links.join('') + '</div><button type="button" class="btn-close btn-sm" aria-label="Tutup" id="closePpdbDocViewer"></button></div>';
        document.getElementById('closePpdbDocViewer')?.addEventListener('click', function () { viewer.classList.add('d-none'); });
      });
    });

    body.querySelectorAll('[data-ppdb-id]').forEach(function (sel) {
      sel.addEventListener('change', async function () {
        const { error } = await supabase.from('ppdb_applicants').update({ status: sel.value }).eq('id', sel.getAttribute('data-ppdb-id'));
        if (error) return showToast('Gagal update status: ' + error.message, 'danger');
        showToast('Status pendaftar diperbarui.', 'success');
      });
    });
    document.getElementById('btnExportPpdbExcel')?.addEventListener('click', function () {
      const fmt = exportToExcelOrCsv(
        'laporan_ppdb_' + new Date().toISOString().slice(0, 10),
        'PPDB',
        ['No. Reg', 'Nama', 'NISN', 'Asal Sekolah', 'Jalur', 'Rata-rata', 'Orang Tua', 'No. HP', 'Status'],
        appList.map(function (a) { return [a.registration_number, a.full_name, a.nisn, a.origin_school, a.track, a.average_score, a.parent_name, a.phone, a.status]; })
      );
      showToast('Laporan PPDB diekspor ke .' + fmt, 'success');
    });
    return;
  }

  // 5B. PESAN MASUK (CONTACT MESSAGES)
  if (mod === 'pesan') {
    const { data: msgs, error: msgErr } = await supabase.from('contact_messages').select('*').eq('school_id', sid).order('created_at', { ascending: false });
    if (msgErr) {
      body.innerHTML = '<div class="alert alert-warning rounded-3 small"><strong>Tabel Pesan Masuk belum tersedia di Supabase.</strong> Jalankan file <code>supabase/upgrade_features_v2.sql</code> di Supabase → SQL Editor untuk mengaktifkan fitur pesan dari halaman Kontak.</div>';
      return;
    }
    const listMsgs = msgs || [];
    body.innerHTML =
      '<div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">' +
      '<div class="small text-muted">Total pesan masuk: <strong>' + listMsgs.length + '</strong></div>' +
      '<button type="button" id="btnExportMsgs" class="btn btn-outline-success btn-sm fw-semibold"><i class="bi bi-file-earmark-excel me-1"></i>Export Excel</button></div>' +
      '<div class="card border-0 shadow-sm overflow-hidden"><div class="table-responsive"><table class="table table-hover align-middle small mb-0"><thead class="table-light"><tr><th>Status</th><th>Tanggal</th><th>Pengirim</th><th>Perihal &amp; Pesan</th><th class="text-end">Aksi</th></tr></thead><tbody>' +
      (listMsgs.length ? listMsgs.map(function (m) {
        return '<tr class="' + (m.is_read ? '' : 'table-warning') + '">' +
          '<td>' + (m.is_read ? '<span class="badge bg-secondary-subtle text-secondary">Dibaca</span>' : '<span class="badge bg-danger">Baru</span>') + '</td>' +
          '<td class="text-nowrap">' + escapeHtml(formatDateId(m.created_at)) + '</td>' +
          '<td><div class="fw-semibold">' + escapeHtml(m.sender_name) + '</div><div class="text-muted" style="font-size:11px">' + escapeHtml(m.sender_contact) + '</div></td>' +
          '<td style="max-width:360px"><div class="fw-semibold">' + escapeHtml(m.subject) + '</div><div class="text-muted" style="white-space:pre-line">' + escapeHtml(m.message) + '</div></td>' +
          '<td class="text-end text-nowrap">' +
          '<button type="button" data-toggle-msg="' + m.id + '" data-msg-read="' + (m.is_read ? '1' : '0') + '" class="btn btn-outline-primary btn-sm py-0 me-1">' + (m.is_read ? 'Tandai Baru' : 'Tandai Dibaca') + '</button>' +
          '<button type="button" data-del-msg="' + m.id + '" class="btn btn-outline-danger btn-sm py-0">Hapus</button></td></tr>';
      }).join('') : '<tr><td colspan="5" class="text-center text-muted py-4">Belum ada pesan masuk dari pengunjung.</td></tr>') +
      '</tbody></table></div></div>';

    document.getElementById('btnExportMsgs')?.addEventListener('click', function () {
      const fmt = exportToExcelOrCsv(
        'pesan_masuk_' + new Date().toISOString().slice(0, 10),
        'Pesan',
        ['Tanggal', 'Nama', 'Kontak', 'Perihal', 'Pesan', 'Status'],
        listMsgs.map(function (m) { return [formatDateId(m.created_at), m.sender_name, m.sender_contact, m.subject, m.message, m.is_read ? 'Dibaca' : 'Baru']; })
      );
      showToast('Pesan masuk diekspor ke .' + fmt, 'success');
    });
    body.querySelectorAll('[data-toggle-msg]').forEach(function (btn) {
      btn.addEventListener('click', async function () {
        const nextRead = btn.getAttribute('data-msg-read') !== '1';
        const { error } = await supabase.from('contact_messages').update({ is_read: nextRead }).eq('id', btn.getAttribute('data-toggle-msg'));
        if (error) return showToast('Gagal memperbarui pesan: ' + error.message, 'danger');
        renderAdminModule(body, 'pesan', data, profile, onRefreshData, null, onExitToPublic);
      });
    });
    body.querySelectorAll('[data-del-msg]').forEach(function (btn) {
      btn.addEventListener('click', async function () {
        const ok = await confirmActionModal({
          title: 'Hapus Pesan Masuk',
          message: 'Apakah Anda yakin ingin menghapus pesan ini?',
          confirmLabel: 'Ya, Hapus',
        });
        if (!ok) return;
        const { error } = await supabase.from('contact_messages').delete().eq('id', btn.getAttribute('data-del-msg'));
        if (error) return showToast('Gagal menghapus pesan: ' + error.message, 'danger');
        showToast('Pesan dihapus.', 'success');
        renderAdminModule(body, 'pesan', data, profile, onRefreshData, null, onExitToPublic);
      });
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

  // 9. GENERIC CRUD UNTUK MODUL LAINNYA (Tambah + Edit + Hapus)
  const cfg = CRUD_CONFIG[mod];
  if (cfg) {
    let q = supabase.from(cfg.table).select('*').eq('school_id', sid).order('id', { ascending: false });
    if (cfg.defaults && cfg.defaults.media_type) q = q.eq('media_type', cfg.defaults.media_type);
    const { data: rows, error: loadErr } = await q;
    const list = rows || [];
    const targetEditId = editContext && editContext.id ? String(editContext.id) : '';
    const initialEdit = targetEditId ? list.find(function (r) { return String(r.id) === targetEditId; }) || null : null;
    const editingId = initialEdit ? initialEdit.id : null;

    function fieldVal(f) {
      if (!initialEdit) return f.value || '';
      const raw = initialEdit[f.name];
      if (raw === null || raw === undefined) return '';
      if (f.type === 'date') return String(raw).slice(0, 10);
      if (cfg.showPhotoThumb && f.name === (cfg.imageField || 'photo_url')) return parseImageWithPos(raw).url;
      return String(raw);
    }

    const initCrudPhoto = (cfg.hasImageUpload && cfg.showPhotoThumb)
      ? parseImageWithPos(initialEdit ? initialEdit[cfg.imageField || 'photo_url'] : '')
      : { url: '', x: 50, y: 20, fit: 'cover', zoom: 100 };
    let crudPhotoState = {
      x: initCrudPhoto.url ? initCrudPhoto.x : 50,
      y: initCrudPhoto.url ? initCrudPhoto.y : 20,
      fit: initCrudPhoto.fit || 'cover',
      zoom: initCrudPhoto.zoom || 100,
    };

    const importCfg = IMPORT_CONFIGS[mod] || null;
    const importCardHtml = importCfg ? (
      '<section class="excel-import-card p-3 p-md-4 mb-4" aria-label="Import Excel ' + escapeHtml(importCfg.title) + '">' +
      '<div class="d-flex flex-column flex-lg-row justify-content-between align-items-lg-center gap-3 mb-3">' +
      '<div class="d-flex align-items-start gap-3">' +
      '<div class="excel-import-icon" aria-hidden="true"><i class="bi bi-file-earmark-spreadsheet"></i></div>' +
      '<div>' +
      '<h2 class="h6 fw-bold mb-1">Import Excel ' + escapeHtml(importCfg.title) + '</h2>' +
      '<p class="small text-muted mb-0">Unggah file <strong>.xlsx</strong>, <strong>.xls</strong>, atau <strong>.csv</strong> untuk menambah banyak data sekaligus.' +
      (importCfg.uniqueKey ? ' <strong>NISN yang sudah ada akan diperbarui otomatis.</strong>' : '') +
      '</p>' +
      '</div></div>' +
      '<div class="d-flex flex-wrap gap-2 flex-shrink-0">' +
      '<button type="button" id="btnDownloadXlsx" class="btn btn-teal btn-sm fw-semibold text-nowrap"><i class="bi bi-download me-1"></i>Download Template Excel (.xlsx)</button>' +
      '<button type="button" id="btnDownloadCsv" class="btn btn-outline-secondary btn-sm fw-semibold text-nowrap bg-white"><i class="bi bi-filetype-csv me-1"></i>Template CSV</button>' +
      '</div></div>' +

      '<details class="mb-3">' +
      '<summary class="small fw-semibold text-primary" style="cursor:pointer"><i class="bi bi-info-circle me-1"></i>Lihat Kolom Acuan Template (' + importCfg.columns.length + ' kolom)</summary>' +
      '<div class="mt-2 bg-white border rounded-3 overflow-hidden"><div class="table-responsive">' +
      '<table class="table table-sm small mb-0"><thead class="table-light"><tr><th>Nama Kolom</th><th style="width:90px">Status</th><th>Keterangan Pengisian</th></tr></thead><tbody>' +
      importCfg.columns.map(function (c) {
        return '<tr><td class="fw-semibold text-nowrap">' + escapeHtml(c.label) + (c.required ? ' <span class="text-danger">*</span>' : '') + '</td>' +
          '<td>' + (c.required ? '<span class="text-danger fw-semibold">Wajib</span>' : '<span class="text-muted">Opsional</span>') + '</td>' +
          '<td class="text-muted">' + escapeHtml(c.note) + '</td></tr>';
      }).join('') +
      '</tbody></table></div></div></details>' +

      '<div class="excel-dropzone" id="excelDropzone">' +
      '<input type="file" id="excelFileInput" accept=".xlsx,.xls,.csv,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel" aria-label="Pilih file Excel atau CSV ' + escapeHtml(importCfg.title) + '">' +
      '<i class="bi bi-cloud-arrow-up fs-2 text-primary d-block mb-1" aria-hidden="true"></i>' +
      '<div class="fw-semibold small text-dark">Klik untuk pilih file atau seret file Excel ke sini</div>' +
      '<div class="text-muted" style="font-size:12px">Gunakan template di atas sebagai acuan agar semua kolom terbaca rapi (angka 0 di depan NIP/NISN/HP tetap aman).</div>' +
      '</div>' +

      '<div id="excelPreviewArea" class="excel-preview-box p-3 mt-3 d-none"></div>' +
      '</section>'
    ) : '';

    body.innerHTML =
      (loadErr ? '<div class="alert alert-warning small">Catatan akses: ' + escapeHtml(loadErr.message) + '. Pastikan Anda sudah menjalankan <code>supabase/upgrade_policies_and_seed.sql</code> di Supabase SQL Editor.</div>' : '') +
      importCardHtml +
      '<form id="formCrud" class="card border-0 shadow-sm p-4 mb-4">' +
      '<div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">' +
      '<h2 class="h6 fw-bold mb-0">' + (initialEdit ? '<i class="bi bi-pencil-square text-primary me-1"></i>Edit ' : '<i class="bi bi-plus-circle text-primary me-1"></i>Tambah ') + escapeHtml(cfg.title) + '</h2>' +
      (initialEdit ? '<button type="button" id="btnCancelCrudEdit" class="btn btn-outline-secondary btn-sm">Batal Edit</button>' : '') +
      '</div><div class="row g-3">' +
      cfg.fields.map(function (f) {
        const val = fieldVal(f);
        return '<div class="' + (f.type === 'textarea' || f.fullWidth ? 'col-12' : 'col-md-6') + '"><label class="form-label small fw-semibold">' + escapeHtml(f.label) + '</label>' +
          (f.type === 'textarea'
            ? '<textarea name="' + f.name + '" rows="3"' + (f.required ? ' required' : '') + ' class="form-control form-control-sm">' + escapeHtml(val) + '</textarea>'
            : '<input name="' + f.name + '" type="' + (f.type || 'text') + '" value="' + escapeHtml(val) + '"' + (f.required ? ' required' : '') + ' class="form-control form-control-sm">') + '</div>';
      }).join('') +
      (cfg.hasImageUpload
        ? (cfg.showPhotoThumb
          ? '<div class="col-12"><div class="staff-photo-studio p-3 p-md-4">' +
            '<div class="d-flex flex-column flex-sm-row justify-content-between align-items-sm-center gap-2 mb-3">' +
            '<div><div class="fw-bold small text-dark"><i class="bi bi-crop text-primary me-1"></i>Unggah &amp; Edit Posisi Foto</div>' +
            '<div class="text-muted" style="font-size:12px">Seret atau klik foto untuk memusatkan wajah, atur zoom, lalu simpan agar tampilan di web publik pas.</div></div>' +
            '<div class="d-flex gap-2 flex-shrink-0">' +
            '<button type="button" id="btnResetCrudPhotoPos" class="btn btn-outline-secondary btn-sm py-1 text-nowrap"><i class="bi bi-arrow-counterclockwise me-1"></i>Reset</button>' +
            '<button type="button" id="btnClearCrudPhoto" class="btn btn-outline-danger btn-sm py-1 text-nowrap' + (initCrudPhoto.url ? '' : ' d-none') + '"><i class="bi bi-trash me-1"></i>Hapus Foto</button>' +
            '</div></div>' +
            '<div class="d-flex flex-column flex-sm-row align-items-sm-start gap-3 gap-md-4">' +
            '<div class="img-pos-stage staff-photo-stage" id="crudPhotoStage">' +
            '<img id="crudPhotoPreviewImg" src="" alt="Pratinjau foto" class="d-none">' +
            '<div id="crudPhotoEmptyHint" class="h-100 d-flex flex-column align-items-center justify-content-center text-muted small p-3 text-center"><i class="bi bi-person-bounding-box fs-2 mb-1 opacity-50"></i><span>Belum ada foto</span></div>' +
            '<div id="crudPhotoMarker" class="img-pos-marker d-none"></div>' +
            '</div>' +
            '<div class="flex-grow-1 w-100"><div class="row g-2 g-md-3">' +
            '<div class="col-12"><label class="form-label small fw-semibold mb-1">Pilih File Foto (JPG / PNG / WEBP — otomatis dikompres &amp; tetap tajam)</label>' +
            '<input name="upload_file" id="crudPhotoFileInput" type="file" accept="image/*" class="form-control form-control-sm"></div>' +
            '<div class="col-sm-6"><label class="form-label small fw-semibold mb-1">Mode Bingkai</label>' +
            '<select id="crudPhotoFitSelect" class="form-select form-select-sm">' +
            '<option value="cover"' + (crudPhotoState.fit === 'cover' ? ' selected' : '') + '>Penuhi Bingkai (Cover)</option>' +
            '<option value="contain"' + (crudPhotoState.fit === 'contain' ? ' selected' : '') + '>Tampilkan Utuh (Contain)</option>' +
            '</select></div>' +
            '<div class="col-sm-6"><label class="form-label small fw-semibold mb-1 d-flex justify-content-between"><span>Zoom / Perbesar</span><span class="text-primary tabular-nums" id="crudPhotoZoomVal">' + crudPhotoState.zoom + '%</span></label>' +
            '<input id="crudPhotoZoomRange" type="range" min="100" max="220" step="5" value="' + crudPhotoState.zoom + '" class="form-range"></div>' +
            '<div class="col-6"><label class="form-label small fw-semibold mb-1 d-flex justify-content-between"><span>Horizontal (X)</span><span class="tabular-nums" id="crudPhotoXVal">' + crudPhotoState.x + '%</span></label>' +
            '<input id="crudPhotoXRange" type="range" min="0" max="100" value="' + crudPhotoState.x + '" class="form-range"></div>' +
            '<div class="col-6"><label class="form-label small fw-semibold mb-1 d-flex justify-content-between"><span>Vertikal (Y)</span><span class="tabular-nums" id="crudPhotoYVal">' + crudPhotoState.y + '%</span></label>' +
            '<input id="crudPhotoYRange" type="range" min="0" max="100" value="' + crudPhotoState.y + '" class="form-range"></div>' +
            '</div></div></div></div></div>'
          : '<div class="col-12"><label class="form-label small fw-semibold">Atau Upload File Gambar ke Bucket public-media</label><input name="upload_file" type="file" accept="image/*" class="form-control form-control-sm"></div>')
        : '') +
      '<div class="col-12 d-flex gap-2">' +
      '<button type="submit" class="btn btn-primary btn-sm fw-semibold px-4">' + (initialEdit ? 'Simpan Perubahan' : 'Simpan Data') + '</button>' +
      (initialEdit ? '<button type="button" id="btnCancelCrudEdit2" class="btn btn-outline-secondary btn-sm">Batal</button>' : '') +
      '</div></div></form>' +
      '<div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2">' +
      '<div class="d-flex flex-wrap align-items-center gap-2">' +
      '<div class="input-group input-group-sm" style="width:260px"><span class="input-group-text bg-white border-end-0 text-muted"><i class="bi bi-search"></i></span><input id="crudTableSearch" type="search" class="form-control border-start-0" placeholder="Cari data ' + escapeHtml(cfg.title.toLowerCase()) + '..."></div>' +
      '<span class="small text-muted" id="crudCountLabel">Total: <strong>' + list.length + '</strong> data</span></div>' +
      '<button type="button" id="btnExportCrudExcel" class="btn btn-outline-success btn-sm fw-semibold"><i class="bi bi-file-earmark-excel me-1"></i>Export Excel</button>' +
      '</div>' +
      '<div class="card border-0 shadow-sm overflow-hidden"><div class="table-responsive"><table id="crudDataTable" class="table table-hover align-middle small mb-0"><thead class="table-light"><tr>' +
      (cfg.showPhotoThumb ? '<th style="width:60px">Foto</th>' : '') +
      cfg.cols.map(function (c) { return '<th>' + escapeHtml(c) + '</th>'; }).join('') + '<th class="text-end">Aksi</th></tr></thead><tbody id="crudTableBody">' +
      (list.length ? '' : '<tr><td colspan="' + (cfg.cols.length + (cfg.showPhotoThumb ? 2 : 1)) + '" class="text-center text-muted py-4">Belum ada data.</td></tr>') + '</tbody></table></div>' +
      '<div id="crudPaginationBar" class="d-flex flex-wrap justify-content-between align-items-center gap-2 px-3 py-2 border-top bg-light small d-none"></div></div>';

    const cancelCrud = function () {
      if (crudLocalPreviewUrl) URL.revokeObjectURL(crudLocalPreviewUrl);
      renderAdminModule(body, mod, data, profile, onRefreshData, null, onExitToPublic);
    };
    document.getElementById('btnCancelCrudEdit')?.addEventListener('click', cancelCrud);
    document.getElementById('btnCancelCrudEdit2')?.addEventListener('click', cancelCrud);

    // Interactive Edit Foto Studio for guru & tendik
    let crudLocalPreviewUrl = '';
    if (cfg.hasImageUpload && cfg.showPhotoThumb) {
      const imgFieldName = cfg.imageField || 'photo_url';
      const photoUrlInput = document.querySelector('#formCrud [name="' + imgFieldName + '"]');
      const photoFileEl = document.getElementById('crudPhotoFileInput');
      const stage = document.getElementById('crudPhotoStage');
      const previewImg = document.getElementById('crudPhotoPreviewImg');
      const emptyHint = document.getElementById('crudPhotoEmptyHint');
      const marker = document.getElementById('crudPhotoMarker');
      const clearBtn = document.getElementById('btnClearCrudPhoto');
      const resetPosBtn = document.getElementById('btnResetCrudPhotoPos');
      const fitSel = document.getElementById('crudPhotoFitSelect');
      const zoomRange = document.getElementById('crudPhotoZoomRange');
      const xRange = document.getElementById('crudPhotoXRange');
      const yRange = document.getElementById('crudPhotoYRange');

      const getCrudPhotoSrc = function () {
        if (crudLocalPreviewUrl) return crudLocalPreviewUrl;
        return sanitizeUrl(String(photoUrlInput ? photoUrlInput.value : '').split('#imgpos=')[0].trim());
      };

      const syncCrudPhotoStudio = function () {
        const src = getCrudPhotoSrc();
        const zoomValEl = document.getElementById('crudPhotoZoomVal');
        const xValEl = document.getElementById('crudPhotoXVal');
        const yValEl = document.getElementById('crudPhotoYVal');
        if (zoomValEl) zoomValEl.textContent = crudPhotoState.zoom + '%';
        if (xValEl) xValEl.textContent = crudPhotoState.x + '%';
        if (yValEl) yValEl.textContent = crudPhotoState.y + '%';
        if (zoomRange) zoomRange.value = String(crudPhotoState.zoom);
        if (xRange) xRange.value = String(crudPhotoState.x);
        if (yRange) yRange.value = String(crudPhotoState.y);
        if (fitSel) fitSel.value = crudPhotoState.fit;

        if (src && previewImg) {
          if (previewImg.getAttribute('src') !== src) previewImg.setAttribute('src', src);
          previewImg.classList.remove('d-none');
          emptyHint?.classList.add('d-none');
          previewImg.style.objectFit = crudPhotoState.fit;
          previewImg.style.objectPosition = crudPhotoState.x + '% ' + crudPhotoState.y + '%';
          if (crudPhotoState.zoom > 100) {
            previewImg.style.transform = 'scale(' + (crudPhotoState.zoom / 100).toFixed(2) + ')';
            previewImg.style.transformOrigin = crudPhotoState.x + '% ' + crudPhotoState.y + '%';
          } else {
            previewImg.style.transform = '';
            previewImg.style.transformOrigin = '';
          }
          marker?.classList.remove('d-none');
          if (marker) {
            marker.style.left = crudPhotoState.x + '%';
            marker.style.top = crudPhotoState.y + '%';
          }
          clearBtn?.classList.remove('d-none');
        } else {
          previewImg?.classList.add('d-none');
          emptyHint?.classList.remove('d-none');
          marker?.classList.add('d-none');
          clearBtn?.classList.add('d-none');
        }
      };

      let draggingCrud = false;
      const setCrudFocal = function (clientX, clientY) {
        if (!getCrudPhotoSrc() || !stage) return;
        const rect = stage.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        crudPhotoState.x = Math.round(Math.min(100, Math.max(0, ((clientX - rect.left) / rect.width) * 100)));
        crudPhotoState.y = Math.round(Math.min(100, Math.max(0, ((clientY - rect.top) / rect.height) * 100)));
        syncCrudPhotoStudio();
      };
      stage?.addEventListener('pointerdown', function (e) {
        if (!getCrudPhotoSrc()) return;
        draggingCrud = true;
        stage.setPointerCapture?.(e.pointerId);
        setCrudFocal(e.clientX, e.clientY);
      });
      stage?.addEventListener('pointermove', function (e) {
        if (draggingCrud) setCrudFocal(e.clientX, e.clientY);
      });
      stage?.addEventListener('pointerup', function () { draggingCrud = false; });
      stage?.addEventListener('pointercancel', function () { draggingCrud = false; });

      fitSel?.addEventListener('change', function () { crudPhotoState.fit = fitSel.value; syncCrudPhotoStudio(); });
      zoomRange?.addEventListener('input', function () { crudPhotoState.zoom = Number(zoomRange.value); syncCrudPhotoStudio(); });
      xRange?.addEventListener('input', function () { crudPhotoState.x = Number(xRange.value); syncCrudPhotoStudio(); });
      yRange?.addEventListener('input', function () { crudPhotoState.y = Number(yRange.value); syncCrudPhotoStudio(); });
      photoUrlInput?.addEventListener('input', function () {
        if (photoUrlInput.value.indexOf('#imgpos=') !== -1) {
          const parsed = parseImageWithPos(photoUrlInput.value);
          crudPhotoState = { x: parsed.x, y: parsed.y, fit: parsed.fit, zoom: parsed.zoom };
        }
        syncCrudPhotoStudio();
      });
      photoFileEl?.addEventListener('change', function () {
        if (crudLocalPreviewUrl) { URL.revokeObjectURL(crudLocalPreviewUrl); crudLocalPreviewUrl = ''; }
        const f = photoFileEl.files && photoFileEl.files[0];
        if (f) crudLocalPreviewUrl = URL.createObjectURL(f);
        syncCrudPhotoStudio();
      });
      resetPosBtn?.addEventListener('click', function () {
        crudPhotoState = { x: 50, y: 20, fit: 'cover', zoom: 100 };
        syncCrudPhotoStudio();
      });
      clearBtn?.addEventListener('click', function () {
        if (crudLocalPreviewUrl) { URL.revokeObjectURL(crudLocalPreviewUrl); crudLocalPreviewUrl = ''; }
        if (photoFileEl) photoFileEl.value = '';
        if (photoUrlInput) photoUrlInput.value = '';
        crudPhotoState = { x: 50, y: 20, fit: 'cover', zoom: 100 };
        syncCrudPhotoStudio();
      });
      syncCrudPhotoStudio();
    }

    // Wire Excel Import UI when available (guru, tendik, siswa)
    if (importCfg) {
      const btnXlsx = document.getElementById('btnDownloadXlsx');
      const btnCsv = document.getElementById('btnDownloadCsv');
      const dropzone = document.getElementById('excelDropzone');
      const fileInput = document.getElementById('excelFileInput');
      const previewArea = document.getElementById('excelPreviewArea');
      let pendingImport = null;

      btnXlsx?.addEventListener('click', function () {
        downloadTemplateXlsx(mod);
        showToast('Template Excel ' + importCfg.title + ' (.xlsx) diunduh.', 'success');
      });
      btnCsv?.addEventListener('click', function () {
        downloadTemplateCsv(mod);
        showToast('Template CSV ' + importCfg.title + ' (.csv) diunduh.', 'success');
      });

      function resetExcelImport() {
        pendingImport = null;
        if (fileInput) fileInput.value = '';
        if (previewArea) {
          previewArea.innerHTML = '';
          previewArea.classList.add('d-none');
        }
      }

      function renderExcelPreview(fileName, result) {
        if (!previewArea) return;
        const valid = result.validRows || [];
        const invalid = result.invalidRows || [];
        const skipped = result.skippedEmpty || 0;
        const previewLimit = 100;
        const colLabel = function (key) {
          const found = importCfg.columns.find(function (c) { return c.key === key; });
          return found ? found.label : key;
        };

        let html =
          '<div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">' +
          '<div class="small">' +
          '<div class="fw-bold text-dark"><i class="bi bi-file-earmark-check text-success me-1"></i>' + escapeHtml(fileName) + '</div>' +
          '<div class="text-muted">' +
          '<strong class="text-success">' + valid.length + ' baris valid</strong> siap diimport' +
          (invalid.length ? ' · <strong class="text-danger">' + invalid.length + ' baris error/dilewati</strong>' : '') +
          (skipped ? ' · ' + skipped + ' baris kosong diabaikan' : '') +
          '</div></div>' +
          '<div class="d-flex flex-wrap gap-2">' +
          '<button type="button" id="btnCancelExcelImport" class="btn btn-outline-secondary btn-sm">Batal / Ganti File</button>' +
          '<button type="button" id="btnConfirmExcelImport" class="btn btn-primary btn-sm fw-semibold"' + (valid.length ? '' : ' disabled') + '><i class="bi bi-database-add me-1"></i>Import Sekarang (' + valid.length + ' Data)</button>' +
          '</div></div>';

        if (invalid.length) {
          const shownErrors = invalid.slice(0, 15);
          html +=
            '<div class="alert alert-danger py-2 px-3 small mb-3">' +
            '<div class="fw-semibold mb-1"><i class="bi bi-exclamation-triangle me-1"></i>Baris yang dilewati karena error:</div>' +
            '<ul class="mb-0 ps-3">' +
            shownErrors.map(function (er) {
              return '<li>Baris Excel #' + er.rowNum + ': ' + escapeHtml(er.reason) + '</li>';
            }).join('') +
            (invalid.length > 15 ? '<li>...dan ' + (invalid.length - 15) + ' baris error lainnya.</li>' : '') +
            '</ul></div>';
        }

        if (valid.length) {
          html +=
            '<div class="table-responsive border rounded-3" style="max-height:280px;overflow-y:auto">' +
            '<table class="table table-sm table-hover align-middle small mb-0"><thead class="table-light sticky-top"><tr><th style="width:48px">#</th>' +
            importCfg.previewCols.map(function (k) { return '<th>' + escapeHtml(colLabel(k)) + '</th>'; }).join('') +
            '</tr></thead><tbody>' +
            valid.slice(0, previewLimit).map(function (row, idx) {
              return '<tr><td class="text-muted tabular-nums">' + (idx + 1) + '</td>' +
                importCfg.previewCols.map(function (k) { return '<td>' + escapeHtml(row[k] ?? '-') + '</td>'; }).join('') +
                '</tr>';
            }).join('') +
            '</tbody></table></div>' +
            (valid.length > previewLimit ? '<div class="small text-muted mt-2">Menampilkan ' + previewLimit + ' dari ' + valid.length + ' baris valid. Seluruh ' + valid.length + ' baris akan diimport saat tombol ditekan.</div>' : '');
        } else if (!invalid.length) {
          html += '<div class="alert alert-warning small mb-0">Tidak ditemukan baris data di dalam file. Pastikan baris pertama adalah judul kolom sesuai template.</div>';
        }

        previewArea.innerHTML = html;
        previewArea.classList.remove('d-none');

        document.getElementById('btnCancelExcelImport')?.addEventListener('click', resetExcelImport);
        document.getElementById('btnConfirmExcelImport')?.addEventListener('click', async function (ev) {
          if (!pendingImport || !pendingImport.validRows.length) return;
          const btn = ev.currentTarget;
          const rowsToSave = pendingImport.validRows;
          const batchSize = 100;
          let importedCount = 0;

          btn.disabled = true;
          const cancelBtn = document.getElementById('btnCancelExcelImport');
          if (cancelBtn) cancelBtn.disabled = true;

          try {
            for (let i = 0; i < rowsToSave.length; i += batchSize) {
              const batch = rowsToSave.slice(i, i + batchSize);
              btn.innerHTML = '<span class="spinner-border spinner-border-sm me-1"></span>Mengimport ' + Math.min(i + batch.length, rowsToSave.length) + '/' + rowsToSave.length + '...';
              const res = importCfg.uniqueKey
                ? await supabase.from(importCfg.table).upsert(batch, { onConflict: importCfg.uniqueKey })
                : await supabase.from(importCfg.table).insert(batch);
              if (res.error) {
                throw new Error(res.error.message);
              }
              importedCount += batch.length;
            }
            await logAudit(profile, 'IMPORT', importCfg.title, 'Mengimport ' + importedCount + ' data dari file ' + fileName);
            showToast('Berhasil mengimport ' + importedCount + ' ' + importCfg.title + ' ke Supabase!', 'success');
            const fresh = await onRefreshData();
            if (fresh) Object.assign(data, fresh);
            renderAdminModule(body, mod, data, profile, onRefreshData, null, onExitToPublic);
          } catch (err) {
            showToast('Import terhenti setelah ' + importedCount + ' data: ' + err.message, 'danger');
            btn.disabled = false;
            btn.innerHTML = '<i class="bi bi-database-add me-1"></i>Import Ulang (' + rowsToSave.length + ' Data)';
            if (cancelBtn) cancelBtn.disabled = false;
          }
        });
      }

      async function handleSpreadsheetFile(file) {
        if (!file) return;
        const ext = String(file.name || '').toLowerCase();
        if (!ext.endsWith('.xlsx') && !ext.endsWith('.xls') && !ext.endsWith('.csv') && !ext.endsWith('.txt')) {
          showToast('Format file tidak didukung. Gunakan .xlsx, .xls, atau .csv.', 'warning');
          resetExcelImport();
          return;
        }
        try {
          if (previewArea) {
            previewArea.classList.remove('d-none');
            previewArea.innerHTML = '<div class="small text-muted py-2"><span class="spinner-border spinner-border-sm me-2"></span>Membaca file ' + escapeHtml(file.name) + '...</div>';
          }
          const rawRows = await readSpreadsheetFile(file);
          const mapped = mapRowsForModule(mod, rawRows, sid);
          pendingImport = mapped;
          renderExcelPreview(file.name, mapped);
        } catch (err) {
          showToast('Gagal membaca file: ' + err.message, 'danger');
          resetExcelImport();
        }
      }

      fileInput?.addEventListener('change', function () {
        const f = fileInput.files && fileInput.files[0];
        if (f) handleSpreadsheetFile(f);
      });
      dropzone?.addEventListener('dragover', function (e) {
        e.preventDefault();
        dropzone.classList.add('dragover');
      });
      dropzone?.addEventListener('dragleave', function () {
        dropzone.classList.remove('dragover');
      });
      dropzone?.addEventListener('drop', function (e) {
        e.preventDefault();
        dropzone.classList.remove('dragover');
        const f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
        if (f) handleSpreadsheetFile(f);
      });
    }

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
        const targetField = cfg.imageField || 'cover_url';
        if (file && file.size > 0) {
          try {
            const up = await uploadPublicMedia(file, mod);
            payload[targetField] = up.publicUrl;
            notifyCompressed('Foto ' + cfg.title, up.compression);
          } catch (err) {
            showToast('Upload gagal: ' + err.message, 'warning');
          }
        }
        if (cfg.showPhotoThumb) {
          const basePhoto = String(payload[targetField] || '').split('#imgpos=')[0].trim();
          payload[targetField] = basePhoto
            ? buildImageWithPos(basePhoto, { x: crudPhotoState.x, y: crudPhotoState.y, fit: crudPhotoState.fit, zoom: crudPhotoState.zoom })
            : null;
        }
      }
      const res = editingId
        ? await supabase.from(cfg.table).update(payload).eq('id', editingId)
        : await supabase.from(cfg.table).insert(payload);
      if (res.error) {
        const msg = String(res.error.message || '');
        if (msg.toLowerCase().includes('photo_url')) {
          return showToast('Kolom photo_url belum tersedia di database Supabase. Jalankan file supabase/add_photo_url_columns.sql di SQL Editor Supabase lalu simpan ulang.', 'danger');
        }
        return showToast('Gagal menyimpan: ' + msg, 'danger');
      }
      if (crudLocalPreviewUrl) URL.revokeObjectURL(crudLocalPreviewUrl);
      await logAudit(profile, editingId ? 'UPDATE' : 'CREATE', cfg.title, (editingId ? 'Mengedit ID #' + editingId : 'Menambah data baru'));
      showToast(editingId ? 'Perubahan berhasil disimpan!' : 'Data berhasil ditambahkan!', 'success');
      const fresh = await onRefreshData();
      if (fresh) Object.assign(data, fresh);
      renderAdminModule(body, mod, data, profile, onRefreshData, null, onExitToPublic);
    });

    // Pagination + Search + Excel Export for Generic CRUD tables
    const CRUD_PAGE_SIZE = 20;
    let crudPage = 1;
    let crudQuery = '';
    const crudTbody = document.getElementById('crudTableBody');
    const crudPager = document.getElementById('crudPaginationBar');
    const crudCountLabel = document.getElementById('crudCountLabel');

    function getFilteredCrudRows() {
      if (!crudQuery) return list;
      return list.filter(function (r) {
        return cfg.cols.some(function (c) {
          return String(r[c] ?? '').toLowerCase().includes(crudQuery);
        }) || String(r.name || r.title || '').toLowerCase().includes(crudQuery);
      });
    }

    function bindCrudRowActions() {
      crudTbody?.querySelectorAll('[data-edit-id]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          renderAdminModule(body, mod, data, profile, onRefreshData, { id: btn.getAttribute('data-edit-id') }, onExitToPublic);
          body.scrollTo?.({ top: 0, behavior: 'smooth' });
          window.scrollTo({ top: 0, behavior: 'smooth' });
        });
      });

      crudTbody?.querySelectorAll('[data-del-id]').forEach(function (btn) {
        btn.addEventListener('click', async function () {
          const rowLabel = btn.getAttribute('data-del-label') || ('data #' + btn.getAttribute('data-del-id'));
          const ok = await confirmActionModal({
            title: 'Hapus ' + cfg.title,
            message: 'Apakah Anda yakin ingin menghapus "' + rowLabel + '"? Tindakan ini tidak dapat dibatalkan.',
            confirmLabel: 'Ya, Hapus',
          });
          if (!ok) return;
          const { error } = await supabase.from(cfg.table).delete().eq('id', btn.getAttribute('data-del-id'));
          if (error) return showToast('Gagal menghapus: ' + error.message, 'danger');
          await logAudit(profile, 'DELETE', cfg.title, 'Menghapus ' + rowLabel);
          showToast('Data berhasil dihapus.', 'success');
          const fresh = await onRefreshData();
          if (fresh) Object.assign(data, fresh);
          renderAdminModule(body, mod, data, profile, onRefreshData, null, onExitToPublic);
        });
      });
    }

    function renderCrudTablePage() {
      if (!crudTbody) return;
      const filtered = getFilteredCrudRows();
      const totalPages = Math.max(1, Math.ceil(filtered.length / CRUD_PAGE_SIZE));
      if (crudPage > totalPages) crudPage = totalPages;
      const startIdx = (crudPage - 1) * CRUD_PAGE_SIZE;
      const slice = filtered.slice(startIdx, startIdx + CRUD_PAGE_SIZE);
      if (crudCountLabel) {
        crudCountLabel.innerHTML = 'Menampilkan <strong>' + filtered.length + '</strong> dari <strong>' + list.length + '</strong> data';
      }
      if (!slice.length) {
        crudTbody.innerHTML = '<tr><td colspan="' + (cfg.cols.length + (cfg.showPhotoThumb ? 2 : 1)) + '" class="text-center text-muted py-4">' + (crudQuery ? 'Tidak ada data yang cocok dengan pencarian.' : 'Belum ada data.') + '</td></tr>';
      } else {
        crudTbody.innerHTML = slice.map(function (r) {
          const pi = cfg.showPhotoThumb ? parseImageWithPos(r[cfg.imageField || 'photo_url']) : null;
          const thumbCell = cfg.showPhotoThumb
            ? '<td>' + (pi && pi.url
                ? '<img src="' + escapeHtml(pi.url) + '" alt="' + escapeHtml(r.name || '') + '" class="crud-photo-thumb" style="' + imageFrameStyle(pi) + '">'
                : '<span class="crud-photo-fallback">' + escapeHtml(getInitials(r.name)) + '</span>') + '</td>'
            : '';
          const delLabel = r.name || r.title || r.label || ('ID #' + r.id);
          return '<tr' + (editingId === r.id ? ' class="table-primary"' : '') + '>' + thumbCell + cfg.cols.map(function (c) { return '<td>' + escapeHtml(r[c] ?? '-') + '</td>'; }).join('') +
            '<td class="text-end text-nowrap">' +
            '<button type="button" data-edit-id="' + r.id + '" class="btn btn-outline-primary btn-sm py-0 me-1"><i class="bi bi-pencil me-1"></i>Edit</button>' +
            '<button type="button" data-del-id="' + r.id + '" data-del-label="' + escapeHtml(delLabel) + '" class="btn btn-outline-danger btn-sm py-0">Hapus</button></td></tr>';
        }).join('');
      }
      bindCrudRowActions();

      if (crudPager) {
        if (filtered.length > CRUD_PAGE_SIZE) {
          crudPager.classList.remove('d-none');
          crudPager.innerHTML =
            '<span class="text-muted">Halaman <strong>' + crudPage + '</strong> dari <strong>' + totalPages + '</strong></span>' +
            '<div class="btn-group btn-group-sm">' +
            '<button type="button" id="crudPrevPage" class="btn btn-outline-secondary"' + (crudPage <= 1 ? ' disabled' : '') + '><i class="bi bi-chevron-left"></i> Sebelumnya</button>' +
            '<button type="button" id="crudNextPage" class="btn btn-outline-secondary"' + (crudPage >= totalPages ? ' disabled' : '') + '>Berikutnya <i class="bi bi-chevron-right"></i></button>' +
            '</div>';
          document.getElementById('crudPrevPage')?.addEventListener('click', function () {
            if (crudPage > 1) { crudPage--; renderCrudTablePage(); }
          });
          document.getElementById('crudNextPage')?.addEventListener('click', function () {
            if (crudPage < totalPages) { crudPage++; renderCrudTablePage(); }
          });
        } else {
          crudPager.classList.add('d-none');
        }
      }
    }

    document.getElementById('crudTableSearch')?.addEventListener('input', function (e) {
      crudQuery = String(e.target.value || '').trim().toLowerCase();
      crudPage = 1;
      renderCrudTablePage();
    });

    document.getElementById('btnExportCrudExcel')?.addEventListener('click', function () {
      const filtered = getFilteredCrudRows();
      const exportFields = cfg.fields.filter(function (f) { return f.type !== 'textarea' || cfg.cols.indexOf(f.name) !== -1; });
      const headers = exportFields.map(function (f) { return f.label; });
      const rowsData = filtered.map(function (r) {
        return exportFields.map(function (f) { return r[f.name] ?? ''; });
      });
      const fmt = exportToExcelOrCsv(
        'export_' + mod + '_' + new Date().toISOString().slice(0, 10),
        cfg.title,
        headers,
        rowsData
      );
      showToast(cfg.title + ' diekspor ke .' + fmt, 'success');
    });

    renderCrudTablePage();
  }
}
