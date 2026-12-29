export function generateCanvasHtml() {
  return `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>School Portal CMS v1.0 Fix — Standalone Canvas Edition</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap" rel="stylesheet" />
  <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css" rel="stylesheet" />
  <link href="https://cdn.jsdelivr.net/npm/bootstrap-icons@1.11.3/font/bootstrap-icons.min.css" rel="stylesheet" />
  <style>
    :root {
      --primary: #1d4ed8;
      --accent: #38bdf8;
      --dark: #0f172a;
      --surface: #ffffff;
      --bg: #f8fafc;
    }
    body {
      font-family: 'Plus Jakarta Sans', system-ui, sans-serif;
      background-color: var(--bg);
      color: var(--dark);
    }
    .topbar-dark { background-color: var(--dark); color: #cbd5e1; font-size: 0.78rem; }
    .btn-school-primary { background-color: var(--primary); border-color: var(--primary); color: #fff; }
    .btn-school-primary:hover { opacity: 0.92; color: #fff; }
    .desktop-nav-row { flex-wrap: nowrap !important; white-space: nowrap; }
    .offcanvas.offcanvas-end { z-index: 1055 !important; }
    .offcanvas-body { overflow-y: auto; -webkit-overflow-scrolling: touch; overscroll-behavior: contain; }
    .prose-responsive img { max-width: 100%; height: auto; }
    .prose-responsive table { display: block; width: 100%; overflow-x: auto; }
    .tabular-nums { font-variant-numeric: tabular-nums; }
    .admin-sidebar { background-color: var(--dark); min-height: 100vh; width: 260px; }
    .admin-sidebar .nav-link { color: #cbd5e1; font-size: 0.85rem; border-radius: 0.5rem; }
    .admin-sidebar .nav-link.active, .admin-sidebar .nav-link:hover { background-color: var(--primary); color: #fff; }
    @media print { .no-print { display: none !important; } }
  </style>
</head>
<body>
  <div id="app"></div>

  <!-- Mobile Offcanvas Drawer (Detached from sticky-top, smooth vertical scroll) -->
  <div class="offcanvas offcanvas-end no-print" tabindex="-1" id="mobileNavOffcanvas" aria-labelledby="mobileNavLabel">
    <div class="offcanvas-header border-bottom">
      <h5 class="offcanvas-title fw-bold fs-6" id="mobileNavLabel">Menu Sekolah</h5>
      <button type="button" class="btn-close" data-bs-dismiss="offcanvas" aria-label="Tutup"></button>
    </div>
    <div class="offcanvas-body" id="mobileOffcanvasBody"></div>
  </div>

  <script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/js/bootstrap.bundle.min.js"></script>
  <script src="https://cdn.jsdelivr.net/npm/chart.js@4.4.4/dist/chart.umd.min.js"></script>
  <script>
    (function () {
      const STORAGE_KEY = 'school_portal_cms_v1_canvas_db';
      const ROLES = {
        super_admin: { name: 'Super Admin', menus: ['dashboard','identitas','profil','halaman','menu','slider','berita','kategori_berita','pengumuman','agenda','guru','tendik','siswa','kelas','prestasi','ekskul','sarpras','galeri_foto','galeri_video','dokumen','ppdb','pengguna','statistik','pengaturan','backup','audit_log'] },
        admin_sekolah: { name: 'Admin Sekolah', menus: ['dashboard','identitas','profil','halaman','menu','slider','berita','kategori_berita','pengumuman','agenda','guru','tendik','siswa','kelas','prestasi','ekskul','sarpras','galeri_foto','galeri_video','dokumen','ppdb','statistik','pengaturan'] },
        editor: { name: 'Editor', menus: ['dashboard','halaman','slider','berita','kategori_berita','pengumuman','agenda','galeri_foto','galeri_video','dokumen'] },
        operator: { name: 'Operator', menus: ['dashboard','guru','tendik','siswa','kelas','prestasi','ekskul','sarpras'] },
        panitia_ppdb: { name: 'Panitia PPDB', menus: ['dashboard','ppdb'] }
      };

      const ALL_26_MENUS = [
        ['dashboard','01. Dashboard'],['identitas','02. Identitas Sekolah'],['profil','03. Profil Sekolah'],
        ['halaman','04. Manajemen Halaman'],['menu','05. Manajemen Menu'],['slider','06. Slider / Banner'],
        ['berita','07. Berita'],['kategori_berita','08. Kategori Berita'],['pengumuman','09. Pengumuman'],
        ['agenda','10. Agenda & Kalender'],['guru','11. Data Guru'],['tendik','12. Tenaga Kependidikan'],
        ['siswa','13. Data Siswa'],['kelas','14. Data Kelas / Rombel'],['prestasi','15. Prestasi'],
        ['ekskul','16. Ekstrakurikuler'],['sarpras','17. Sarana & Prasarana'],['galeri_foto','18. Galeri Foto'],
        ['galeri_video','19. Galeri Video'],['dokumen','20. Dokumen Download'],['ppdb','21. PPDB Online'],
        ['pengguna','22. Pengguna & RBAC'],['statistik','23. Statistik Pengunjung'],['pengaturan','24. Pengaturan & SEO'],
        ['backup','25. Backup & Restore'],['audit_log','26. Log Aktivitas']
      ];

      function defaultSeed() {
        return {
          school: {
            name: 'SMA Negeri 1 Nusantara',
            level: 'SMA',
            npsn: '20219876',
            accreditation: 'A (Unggul)',
            tagline: 'Unggul dalam Prestasi, Berkarakter Pancasila, dan Berwawasan Global',
            primaryColor: '#1d4ed8',
            accentColor: '#38bdf8',
            darkColor: '#0f172a',
            address: 'Jl. Pendidikan Raya No. 45, Kota Bandung, Jawa Barat',
            phone: '(022) 720-4589',
            email: 'info@sman1nusantara.sch.id',
            principalName: 'Dr. Hendra Wijaya, M.Pd.',
            principalGreeting: 'Selamat datang di portal resmi sekolah kami yang menyajikan layanan informasi akademik, berita, prestasi, dan PPDB Online terintegrasi.'
          },
          menus: [
            { id: 1, label: 'Beranda', page: 'beranda', active: true },
            { id: 2, label: 'Profil', page: 'profil', active: true },
            { id: 3, label: 'Visi & Misi', page: 'visi-misi', active: true },
            { id: 4, label: 'Guru & Tendik', page: 'guru-tendik', active: true },
            { id: 5, label: 'Statistik Siswa', page: 'statistik-siswa', active: true },
            { id: 6, label: 'Berita', page: 'berita', active: true },
            { id: 7, label: 'Pengumuman', page: 'pengumuman', active: true },
            { id: 8, label: 'Prestasi', page: 'prestasi', active: true },
            { id: 9, label: 'Agenda', page: 'agenda', active: true },
            { id: 10, label: 'Ekstrakurikuler', page: 'ekskul', active: true },
            { id: 11, label: 'Sarpras', page: 'sarpras', active: true },
            { id: 12, label: 'Download', page: 'download', active: true },
            { id: 13, label: 'Kontak', page: 'kontak', active: true }
          ],
          news: [
            { id: 1, title: 'Tim Olimpiade Sains Raih 3 Medali Emas OSN 2026', category: 'Prestasi', date: '2026-06-28', excerpt: 'Lima delegasi siswa berhasil meraih 3 medali emas dan 2 perak pada ajang OSN tingkat nasional.', status: 'Published' },
            { id: 2, title: 'Peresmian Perpustakaan Digital & Ruang Baca Hijau', category: 'Akademik', date: '2026-06-22', excerpt: 'Koleksi 18.500 buku cetak dan akses e-book terpadu untuk mendorong gerakan literasi.', status: 'Published' }
          ],
          announcements: [
            { id: 1, title: 'Pembukaan Pendaftaran PPDB Online TA 2026/2027', category: 'PPDB', date: '2026-07-01', content: 'Pendaftaran dibuka 1-20 Juli 2026 secara daring tanpa dipungut biaya.' }
          ],
          teachers: [
            { id: 1, nip: '197405141999031004', name: 'Dr. Hendra Wijaya, M.Pd.', subject: 'Fisika', status: 'PNS' },
            { id: 2, nip: '197809212005012008', name: 'Dra. Ratna Kusumawati, M.Si.', subject: 'Matematika', status: 'PNS' },
            { id: 3, nip: '198203112009021003', name: 'Budi Santoso, M.Pd.', subject: 'Informatika', status: 'PNS' }
          ],
          students: [
            { id: 1, nisn: '0094512301', name: 'Aditya Mahendra Putra', className: 'XII MIPA 1', gender: 'L', status: 'Aktif' },
            { id: 2, nisn: '0094512302', name: 'Aulia Azzahra Putri', className: 'XII MIPA 1', gender: 'P', status: 'Aktif' }
          ],
          ppdbOpen: true,
          ppdbApplicants: [
            { id: 1, regNo: 'PPDB-2026-0001', pin: '482910', name: 'Naufal Hakim Wijaya', nisn: '0124589001', origin: 'SMPN 5 Bandung', track: 'Prestasi', score: 93.8, status: 'Lulus seleksi', notes: 'Berkas lengkap terverifikasi.' },
            { id: 2, regNo: 'PPDB-2026-0002', pin: '739204', name: 'Salsabila Khairunnisa', nisn: '0124589002', origin: 'MTsN 1 Bandung', track: 'Zonasi', score: 89.5, status: 'Perlu perbaikan dokumen', notes: 'Mohon unggah ulang scan KK.' }
          ],
          auditLogs: [
            { time: new Date().toISOString(), user: 'Super Admin', module: 'Sistem', detail: 'Inisialisasi School Portal CMS v1.0 Fix Canvas Edition.' }
          ]
        };
      }

      function loadDb() {
        try {
          const raw = localStorage.getItem(STORAGE_KEY);
          return raw ? JSON.parse(raw) : defaultSeed();
        } catch (e) { return defaultSeed(); }
      }
      function saveDb() {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state.db));
        document.documentElement.style.setProperty('--primary', state.db.school.primaryColor);
        document.documentElement.style.setProperty('--accent', state.db.school.accentColor);
        document.documentElement.style.setProperty('--dark', state.db.school.darkColor);
        document.title = state.db.school.name + ' (' + state.db.school.level + ') — School Portal CMS';
      }
      function esc(str) {
        return String(str || '').replace(/[&<>"']/g, function (c) {
          return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
        });
      }

      const state = {
        db: loadDb(),
        mode: 'public',
        page: 'beranda',
        adminMenu: 'dashboard',
        role: 'super_admin',
        searchQuery: '',
        ppdbResult: null
      };

      function logAudit(module, detail) {
        state.db.auditLogs.unshift({ time: new Date().toISOString(), user: ROLES[state.role].name, module: module, detail: detail });
        saveDb();
      }

      function exportCsv(filename, headers, rows) {
        const csv = [headers.join(',')].concat(rows.map(function (r) {
          return r.map(function (c) { return '"' + String(c || '').replace(/"/g, '""') + '"'; }).join(',');
        })).join('\\n');
        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = filename;
        a.click();
      }

      function renderPublic() {
        const s = state.db.school;
        const activeMenus = state.db.menus.filter(function (m) { return m.active; });
        const primaryMenus = activeMenus.slice(0, 8);
        const overflowMenus = activeMenus.slice(8);

        document.getElementById('mobileNavLabel').textContent = s.name;
        document.getElementById('mobileOffcanvasBody').innerHTML =
          '<form class="mb-3" id="mobileSearchForm"><input class="form-control form-control-sm" placeholder="Cari informasi..." id="mobileSearchInput" /></form>' +
          '<div class="list-group list-group-flush mb-3">' +
          activeMenus.map(function (m) {
            return '<button type="button" class="list-group-item list-group-item-action" data-pub-nav="' + m.page + '">' + esc(m.label) + '</button>';
          }).join('') +
          '</div>' +
          '<div class="d-grid gap-2">' +
          '<button class="btn btn-school-primary btn-sm" data-pub-nav="ppdb">PPDB Online</button>' +
          '<button class="btn btn-outline-dark btn-sm" id="mobileGoAdmin">Dashboard Admin</button>' +
          '</div>';

        let bodyHtml = '';
        if (state.page === 'beranda') {
          bodyHtml =
            '<section class="py-5 text-white" style="background: linear-gradient(135deg, ' + esc(s.darkColor) + ', ' + esc(s.primaryColor) + ');">' +
            '<div class="container py-4"><p class="small text-info mb-2">' + esc(s.name) + ' · Jenjang ' + esc(s.level) + ' · Akreditasi ' + esc(s.accreditation) + '</p>' +
            '<h1 class="display-6 fw-bold mb-3">' + esc(s.tagline) + '</h1>' +
            '<p class="lead fs-6 text-white-50 mb-4">' + esc(s.principalGreeting) + '</p>' +
            '<div class="d-flex flex-wrap gap-2"><button class="btn btn-light fw-semibold" data-pub-nav="ppdb">Daftar PPDB Online</button>' +
            '<button class="btn btn-outline-light" data-pub-nav="profil">Profil Sekolah</button></div></div></section>' +
            '<section class="bg-white border-bottom py-4"><div class="container"><div class="row g-4 text-center">' +
            '<div class="col-6 col-md-3"><div class="h2 fw-bold text-primary tabular-nums">' + state.db.students.length + '+</div><div class="small text-muted">Peserta Didik</div></div>' +
            '<div class="col-6 col-md-3"><div class="h2 fw-bold text-primary tabular-nums">' + state.db.teachers.length + '</div><div class="small text-muted">Guru & Tendik</div></div>' +
            '<div class="col-6 col-md-3"><div class="h2 fw-bold text-primary tabular-nums">' + state.db.news.length + '</div><div class="small text-muted">Berita Terbit</div></div>' +
            '<div class="col-6 col-md-3"><div class="h2 fw-bold text-primary tabular-nums">' + state.db.ppdbApplicants.length + '</div><div class="small text-muted">Pendaftar PPDB</div></div>' +
            '</div></div></section>' +
            '<section class="py-5"><div class="container"><div class="row g-4">' +
            '<div class="col-lg-8"><h2 class="h4 fw-bold mb-3">Berita Terbaru</h2><div class="row g-3">' +
            state.db.news.map(function (n) {
              return '<div class="col-md-6"><div class="card h-100 border"><div class="card-body"><div class="small text-primary fw-semibold mb-1">' + esc(n.category) + ' · ' + esc(n.date) + '</div><h3 class="h6 fw-bold">' + esc(n.title) + '</h3><p class="small text-muted mb-0">' + esc(n.excerpt) + '</p></div></div></div>';
            }).join('') +
            '</div></div>' +
            '<div class="col-lg-4"><h2 class="h4 fw-bold mb-3">Pengumuman Resmi</h2>' +
            state.db.announcements.map(function (a) {
              return '<div class="card border mb-3"><div class="card-body"><div class="small text-primary fw-semibold">' + esc(a.category) + ' · ' + esc(a.date) + '</div><h3 class="h6 fw-bold mt-1">' + esc(a.title) + '</h3><p class="small text-muted mb-0">' + esc(a.content) + '</p></div></div>';
            }).join('') +
            '</div></div></div></section>';
        } else if (state.page === 'ppdb') {
          bodyHtml =
            '<section class="py-5"><div class="container">' +
            '<h1 class="h3 fw-bold mb-2">PPDB Online ' + esc(s.name) + '</h1>' +
            '<p class="text-muted small mb-4">Status Pendaftaran: <strong>' + (state.db.ppdbOpen ? 'Dibuka' : 'Ditutup') + '</strong> · 6 Status Verifikasi End-to-End</p>' +
            '<div class="row g-4"><div class="col-lg-7"><div class="card border"><div class="card-body">' +
            '<h2 class="h5 fw-bold mb-3">Formulir Pendaftaran Online</h2>' +
            '<form id="ppdbForm" class="row g-3">' +
            '<div class="col-md-6"><label class="form-label small fw-semibold">Nama Lengkap</label><input required class="form-control form-control-sm" name="name" /></div>' +
            '<div class="col-md-6"><label class="form-label small fw-semibold">NISN (10 digit)</label><input required pattern="\\d{10}" class="form-control form-control-sm" name="nisn" /></div>' +
            '<div class="col-md-6"><label class="form-label small fw-semibold">Asal Sekolah</label><input required class="form-control form-control-sm" name="origin" /></div>' +
            '<div class="col-md-3"><label class="form-label small fw-semibold">Jalur</label><select class="form-select form-select-sm" name="track"><option>Zonasi</option><option>Prestasi</option><option>Afirmasi</option><option>Perpindahan Orang Tua</option></select></div>' +
            '<div class="col-md-3"><label class="form-label small fw-semibold">Nilai Rapor</label><input required type="number" step="0.1" value="88.5" class="form-control form-control-sm" name="score" /></div>' +
            '<div class="col-12"><button class="btn btn-school-primary btn-sm px-4" type="submit">Kirim Pendaftaran</button></div>' +
            '</form></div></div></div>' +
            '<div class="col-lg-5"><div class="card border"><div class="card-body">' +
            '<h2 class="h5 fw-bold mb-3">Cek Status & Cetak Bukti PDF</h2>' +
            '<form id="ppdbCheckForm" class="row g-2 mb-3">' +
            '<div class="col-7"><input required class="form-control form-control-sm" name="regNo" placeholder="PPDB-2026-0001" /></div>' +
            '<div class="col-5"><input required class="form-control form-control-sm" name="pin" placeholder="PIN 6-digit" /></div>' +
            '<div class="col-12"><button class="btn btn-outline-primary btn-sm w-100" type="submit">Cek Status</button></div></form>' +
            (state.ppdbResult ? '<div class="alert alert-light border small"><div class="fw-bold">' + esc(state.ppdbResult.name) + ' (' + esc(state.ppdbResult.regNo) + ')</div><div>PIN: <strong>' + esc(state.ppdbResult.pin) + '</strong> · Status: <strong class="text-primary">' + esc(state.ppdbResult.status) + '</strong></div><div class="mt-1 text-muted">' + esc(state.ppdbResult.notes) + '</div><button type="button" class="btn btn-sm btn-school-primary mt-2" onclick="window.print()">Cetak Bukti PDF</button></div>' : '<p class="small text-muted mb-0">Demo: PPDB-2026-0001 / PIN 482910</p>') +
            '</div></div></div></div></div></section>';
        } else if (state.page === 'statistik-siswa') {
          bodyHtml = '<section class="py-5"><div class="container"><h1 class="h3 fw-bold mb-4">Statistik Siswa</h1><div class="card border p-4"><canvas id="publicStudentChart" height="110"></canvas></div></div></section>';
        } else if (state.page === 'guru-tendik') {
          bodyHtml = '<section class="py-5"><div class="container"><h1 class="h3 fw-bold mb-4">Guru & Tenaga Kependidikan</h1><div class="table-responsive bg-white border rounded"><table class="table table-sm mb-0"><thead class="table-light"><tr><th>Nama</th><th>NIP</th><th>Mapel</th><th>Status</th></tr></thead><tbody>' +
            state.db.teachers.map(function (t) { return '<tr><td>' + esc(t.name) + '</td><td>' + esc(t.nip) + '</td><td>' + esc(t.subject) + '</td><td>' + esc(t.status) + '</td></tr>'; }).join('') +
            '</tbody></table></div></div></section>';
        } else {
          bodyHtml = '<section class="py-5"><div class="container"><div class="card border p-4"><h1 class="h3 fw-bold text-capitalize mb-2">' + esc(state.page.replace(/-/g, ' ')) + '</h1><p class="text-muted">' + esc(s.name) + ' (Jenjang ' + esc(s.level) + ', NPSN ' + esc(s.npsn) + ', Akreditasi ' + esc(s.accreditation) + ').</p><p>' + esc(s.principalGreeting) + '</p><p class="small text-muted mb-0">Alamat: ' + esc(s.address) + ' · Telp: ' + esc(s.phone) + ' · Email: ' + esc(s.email) + '</p></div></div></section>';
        }

        document.getElementById('app').innerHTML =
          '<div class="topbar-dark py-1 d-none d-lg-block no-print"><div class="container d-flex justify-content-between">' +
          '<div>NPSN: ' + esc(s.npsn) + ' · Akreditasi ' + esc(s.accreditation) + ' · ' + esc(s.email) + ' · ' + esc(s.phone) + '</div>' +
          '<div><button class="btn btn-link btn-sm text-info text-decoration-none p-0" id="topGoAdmin">Dashboard Admin (5 Role RBAC)</button></div></div></div>' +
          '<header class="sticky-top bg-white border-bottom shadow-sm no-print">' +
          '<div class="container py-2 d-flex align-items-center justify-content-between gap-3">' +
          '<button class="btn btn-link text-start text-decoration-none p-0 text-dark" data-pub-nav="beranda"><div class="fw-bold fs-6">' + esc(s.name) + '</div><div class="small text-muted">Jenjang ' + esc(s.level) + ' · NPSN ' + esc(s.npsn) + '</div></button>' +
          '<div class="d-none d-lg-flex align-items-center gap-2">' +
          '<button class="btn btn-school-primary btn-sm px-3 fw-semibold" data-pub-nav="ppdb">PPDB Online</button>' +
          '<button class="btn btn-outline-secondary btn-sm px-3 fw-semibold" id="hdrGoAdmin">Dashboard Admin</button></div>' +
          '<button class="btn btn-outline-secondary d-lg-none" type="button" data-bs-toggle="offcanvas" data-bs-target="#mobileNavOffcanvas"><i class="bi bi-list"></i></button></div>' +
          '<nav class="border-top d-none d-lg-block"><div class="container"><ul class="nav desktop-nav-row py-1 align-items-center">' +
          primaryMenus.map(function (m) {
            return '<li class="nav-item"><button class="nav-link btn btn-link text-dark small py-1 ' + (state.page === m.page ? 'fw-bold text-primary' : '') + '" data-pub-nav="' + m.page + '">' + esc(m.label) + '</button></li>';
          }).join('') +
          (overflowMenus.length ? '<li class="nav-item dropdown ms-auto"><button class="nav-link dropdown-toggle btn btn-link text-dark small py-1" data-bs-toggle="dropdown">Lainnya</button><ul class="dropdown-menu dropdown-menu-end">' +
            overflowMenus.map(function (m) { return '<li><button class="dropdown-item small" data-pub-nav="' + m.page + '">' + esc(m.label) + '</button></li>'; }).join('') +
            '</ul></li>' : '') +
          '</ul></div></nav></header><main>' + bodyHtml + '</main>' +
          '<footer class="topbar-dark py-4 mt-5 no-print"><div class="container d-flex flex-wrap justify-content-between small"><span>© ' + new Date().getFullYear() + ' ' + esc(s.name) + '</span><span>School Portal CMS v1.0 Fix · Standalone Canvas HTML5</span></div></footer>';

        bindPublicEvents();
      }

      function renderAdmin() {
        const s = state.db.school;
        const allowed = ROLES[state.role].menus;
        if (allowed.indexOf(state.adminMenu) === -1) state.adminMenu = 'dashboard';

        let mainHtml = '';
        if (state.adminMenu === 'identitas') {
          mainHtml =
            '<form id="identityForm" class="card border p-4"><h2 class="h5 fw-bold mb-3">Identitas Sekolah Universal (Real-Time Sync)</h2><div class="row g-3">' +
            '<div class="col-md-8"><label class="form-label small fw-semibold">Nama Sekolah</label><input class="form-control form-control-sm" name="name" value="' + esc(s.name) + '" required /></div>' +
            '<div class="col-md-4"><label class="form-label small fw-semibold">Jenjang</label><select class="form-select form-select-sm" name="level">' +
            ['SD','SMP','SMA','SMK','MTs','MA'].map(function (l) { return '<option ' + (s.level === l ? 'selected' : '') + '>' + l + '</option>'; }).join('') +
            '</select></div>' +
            '<div class="col-md-4"><label class="form-label small fw-semibold">NPSN</label><input class="form-control form-control-sm" name="npsn" value="' + esc(s.npsn) + '" required /></div>' +
            '<div class="col-md-4"><label class="form-label small fw-semibold">Akreditasi</label><input class="form-control form-control-sm" name="accreditation" value="' + esc(s.accreditation) + '" /></div>' +
            '<div class="col-md-4"><label class="form-label small fw-semibold">Warna Primer</label><input type="color" class="form-control form-control-color w-100" name="primaryColor" value="' + esc(s.primaryColor) + '" /></div>' +
            '<div class="col-12"><label class="form-label small fw-semibold">Sambutan Kepala Sekolah</label><textarea class="form-control form-control-sm" rows="3" name="principalGreeting">' + esc(s.principalGreeting) + '</textarea></div>' +
            '<div class="col-12"><button class="btn btn-school-primary btn-sm px-4" type="submit">Simpan Identitas</button></div></div></form>';
        } else if (state.adminMenu === 'ppdb') {
          mainHtml =
            '<div class="card border p-4"><div class="d-flex justify-content-between align-items-center mb-3"><h2 class="h5 fw-bold mb-0">Kelola PPDB Online</h2><div class="d-flex gap-2">' +
            '<button class="btn btn-outline-secondary btn-sm" id="btnExportPpdb">Export CSV/Excel</button><button class="btn btn-school-primary btn-sm" onclick="window.print()">Cetak Laporan PDF</button></div></div>' +
            '<div class="table-responsive"><table class="table table-sm"><thead class="table-light"><tr><th>No. Daftar</th><th>Nama</th><th>Jalur</th><th>Nilai</th><th>Status</th></tr></thead><tbody>' +
            state.db.ppdbApplicants.map(function (a) {
              return '<tr><td class="font-monospace small">' + esc(a.regNo) + '</td><td>' + esc(a.name) + '</td><td>' + esc(a.track) + '</td><td>' + esc(a.score) + '</td><td>' +
                '<select class="form-select form-select-sm" data-ppdb-status="' + a.id + '">' +
                ['Menunggu verifikasi','Perlu perbaikan dokumen','Terverifikasi','Lulus seleksi','Tidak lulus','Daftar ulang'].map(function (st) {
                  return '<option ' + (a.status === st ? 'selected' : '') + '>' + st + '</option>';
                }).join('') + '</select></td></tr>';
            }).join('') + '</tbody></table></div></div>';
        } else if (state.adminMenu === 'backup') {
          mainHtml =
            '<div class="row g-3"><div class="col-md-4"><div class="card border p-4 h-100"><h3 class="h6 fw-bold">Export Backup JSON</h3><p class="small text-muted">Unduh seluruh data localStorage ke berkas JSON.</p><button class="btn btn-school-primary btn-sm" id="btnBackupJson">Unduh JSON</button></div></div>' +
            '<div class="col-md-4"><div class="card border p-4 h-100"><h3 class="h6 fw-bold">Import / Restore JSON</h3><p class="small text-muted">Pulihkan data dari cadangan JSON.</p><input type="file" accept=".json" class="form-control form-control-sm" id="fileRestoreJson" /></div></div>' +
            '<div class="col-md-4"><div class="card border border-danger p-4 h-100"><h3 class="h6 fw-bold text-danger">Reset Data Demo</h3><p class="small text-muted">Kembalikan seluruh data ke kondisi awal.</p><button class="btn btn-danger btn-sm" id="btnResetDemo">Reset Data Demo</button></div></div></div>';
        } else if (state.adminMenu === 'audit_log') {
          mainHtml = '<div class="card border p-4"><h2 class="h5 fw-bold mb-3">Log Aktivitas Sistem</h2><div class="table-responsive"><table class="table table-sm small"><thead><tr><th>Waktu</th><th>Peran</th><th>Modul</th><th>Detail</th></tr></thead><tbody>' +
            state.db.auditLogs.map(function (l) { return '<tr><td>' + esc(l.time) + '</td><td>' + esc(l.user) + '</td><td>' + esc(l.module) + '</td><td>' + esc(l.detail) + '</td></tr>'; }).join('') +
            '</tbody></table></div></div>';
        } else {
          mainHtml =
            '<div class="row g-3 mb-4">' +
            '<div class="col-md-3"><div class="card border p-3"><div class="small text-muted">Siswa</div><div class="h3 fw-bold tabular-nums">' + state.db.students.length + '</div></div></div>' +
            '<div class="col-md-3"><div class="card border p-3"><div class="small text-muted">Guru</div><div class="h3 fw-bold tabular-nums">' + state.db.teachers.length + '</div></div></div>' +
            '<div class="col-md-3"><div class="card border p-3"><div class="small text-muted">Berita</div><div class="h3 fw-bold tabular-nums">' + state.db.news.length + '</div></div></div>' +
            '<div class="col-md-3"><div class="card border p-3"><div class="small text-muted">Pendaftar PPDB</div><div class="h3 fw-bold tabular-nums">' + state.db.ppdbApplicants.length + '</div></div></div></div>' +
            '<div class="card border p-4"><h2 class="h6 fw-bold mb-3">Grafik Pendaftar PPDB & Pengunjung (Chart.js)</h2><canvas id="adminOverviewChart" height="95"></canvas></div>';
        }

        document.getElementById('app').innerHTML =
          '<div class="d-flex"><aside class="admin-sidebar p-3 d-none d-lg-block no-print">' +
          '<div class="text-white fw-bold small mb-3 pb-2 border-bottom border-secondary">' + esc(s.name) + ' · CMS</div>' +
          '<div class="nav flex-column gap-1">' +
          ALL_26_MENUS.filter(function (m) { return allowed.indexOf(m[0]) !== -1; }).map(function (m) {
            return '<button class="nav-link text-start btn btn-sm ' + (state.adminMenu === m[0] ? 'active' : '') + '" data-admin-menu="' + m[0] + '">' + esc(m[1]) + '</button>';
          }).join('') +
          '</div></aside>' +
          '<div class="flex-grow-1"><header class="bg-white border-bottom px-4 py-3 d-flex flex-wrap justify-content-between align-items-center gap-2 no-print">' +
          '<div class="fw-bold">Dashboard Admin · Modul: ' + esc(state.adminMenu) + '</div>' +
          '<div class="d-flex align-items-center gap-2"><select class="form-select form-select-sm" id="roleSwitcher" style="width:auto">' +
          Object.keys(ROLES).map(function (k) { return '<option value="' + k + '" ' + (state.role === k ? 'selected' : '') + '>' + ROLES[k].name + '</option>'; }).join('') +
          '</select><button class="btn btn-school-primary btn-sm" id="btnBackPublic">Website Publik</button></div></header>' +
          '<main class="p-4">' + mainHtml + '</main></div></div>';

        bindAdminEvents();
      }

      function bindPublicEvents() {
        document.querySelectorAll('[data-pub-nav]').forEach(function (el) {
          el.addEventListener('click', function () {
            state.page = el.getAttribute('data-pub-nav');
            render();
          });
        });
        ['topGoAdmin','hdrGoAdmin','mobileGoAdmin'].forEach(function (id) {
          const btn = document.getElementById(id);
          if (btn) btn.addEventListener('click', function () { state.mode = 'admin'; render(); });
        });
        const ppdbForm = document.getElementById('ppdbForm');
        if (ppdbForm) {
          ppdbForm.addEventListener('submit', function (e) {
            e.preventDefault();
            const fd = new FormData(ppdbForm);
            const regNo = 'PPDB-2026-' + String(state.db.ppdbApplicants.length + 1).padStart(4, '0');
            const pin = String(Math.floor(100000 + Math.random() * 900000));
            const app = { id: Date.now(), regNo: regNo, pin: pin, name: fd.get('name'), nisn: fd.get('nisn'), origin: fd.get('origin'), track: fd.get('track'), score: Number(fd.get('score')), status: 'Menunggu verifikasi', notes: 'Pendaftaran diterima.' };
            state.db.ppdbApplicants.unshift(app);
            state.ppdbResult = app;
            logAudit('PPDB Online', 'Pendaftar baru ' + app.name + ' (' + regNo + ').');
            render();
          });
        }
        const checkForm = document.getElementById('ppdbCheckForm');
        if (checkForm) {
          checkForm.addEventListener('submit', function (e) {
            e.preventDefault();
            const fd = new FormData(checkForm);
            state.ppdbResult = state.db.ppdbApplicants.find(function (a) {
              return a.regNo.toUpperCase() === String(fd.get('regNo')).trim().toUpperCase() && a.pin === String(fd.get('pin')).trim();
            }) || null;
            render();
          });
        }
        const pubChart = document.getElementById('publicStudentChart');
        if (pubChart && window.Chart) {
          new Chart(pubChart, { type: 'bar', data: { labels: ['Kelas X','Kelas XI','Kelas XII'], datasets: [{ label: 'Jumlah Siswa', data: [108, 102, 98], backgroundColor: state.db.school.primaryColor }] } });
        }
      }

      function bindAdminEvents() {
        document.querySelectorAll('[data-admin-menu]').forEach(function (el) {
          el.addEventListener('click', function () { state.adminMenu = el.getAttribute('data-admin-menu'); render(); });
        });
        const rs = document.getElementById('roleSwitcher');
        if (rs) rs.addEventListener('change', function () { state.role = rs.value; render(); });
        const bp = document.getElementById('btnBackPublic');
        if (bp) bp.addEventListener('click', function () { state.mode = 'public'; render(); });
        const idForm = document.getElementById('identityForm');
        if (idForm) {
          idForm.addEventListener('submit', function (e) {
            e.preventDefault();
            const fd = new FormData(idForm);
            state.db.school.name = fd.get('name');
            state.db.school.level = fd.get('level');
            state.db.school.npsn = fd.get('npsn');
            state.db.school.accreditation = fd.get('accreditation');
            state.db.school.primaryColor = fd.get('primaryColor');
            state.db.school.principalGreeting = fd.get('principalGreeting');
            logAudit('Identitas Sekolah', 'Identitas diperbarui ke ' + state.db.school.name);
            render();
          });
        }
        document.querySelectorAll('[data-ppdb-status]').forEach(function (sel) {
          sel.addEventListener('change', function () {
            const id = Number(sel.getAttribute('data-ppdb-status'));
            const target = state.db.ppdbApplicants.find(function (a) { return a.id === id; });
            if (target) { target.status = sel.value; logAudit('PPDB Online', 'Status ' + target.regNo + ' -> ' + sel.value); }
          });
        });
        const expPpdb = document.getElementById('btnExportPpdb');
        if (expPpdb) {
          expPpdb.addEventListener('click', function () {
            exportCsv('laporan_ppdb.csv', ['NoDaftar','Nama','NISN','Jalur','Nilai','Status'], state.db.ppdbApplicants.map(function (a) { return [a.regNo, a.name, a.nisn, a.track, a.score, a.status]; }));
          });
        }
        const btnBak = document.getElementById('btnBackupJson');
        if (btnBak) {
          btnBak.addEventListener('click', function () {
            const blob = new Blob([JSON.stringify(state.db, null, 2)], { type: 'application/json' });
            const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'school_portal_backup.json'; a.click();
          });
        }
        const inpRes = document.getElementById('fileRestoreJson');
        if (inpRes) {
          inpRes.addEventListener('change', function () {
            const f = inpRes.files[0]; if (!f) return;
            const r = new FileReader();
            r.onload = function () { state.db = JSON.parse(r.result); saveDb(); render(); };
            r.readAsText(f);
          });
        }
        const btnReset = document.getElementById('btnResetDemo');
        if (btnReset) btnReset.addEventListener('click', function () { state.db = defaultSeed(); saveDb(); render(); });
        const admChart = document.getElementById('adminOverviewChart');
        if (admChart && window.Chart) {
          new Chart(admChart, { type: 'line', data: { labels: ['H-6','H-5','H-4','H-3','H-2','H-1','Hari Ini'], datasets: [{ label: 'Kunjungan', data: [640,715,980,845,1120,1580,1410], borderColor: state.db.school.primaryColor, tension: 0.3 }] } });
        }
      }

      function render() {
        saveDb();
        if (state.mode === 'admin') renderAdmin();
        else renderPublic();
      }
      render();
    })();
  </script>
</body>
</html>`;
}
