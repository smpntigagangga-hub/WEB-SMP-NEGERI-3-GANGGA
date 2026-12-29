import { fetchPortalBootstrap, splitDesktopMenus, renderPublicPage, bindPublicPageEvents } from './publicApp.js';
import { renderAdminShell } from './adminApp.js';
import { getActiveProfile, signInWithEmail, signOut } from './auth.js';
import { escapeHtml, sanitizeUrl, showToast } from './uiHelpers.js';

let portalData = null;
let activeProfile = null;
let currentMode = 'public'; // 'public' | 'admin'

function parseHash() {
  const raw = (location.hash || '#beranda').replace(/^#/, '');
  const idx = raw.indexOf('/');
  if (idx === -1) return { page: raw || 'beranda', param: '' };
  return { page: raw.slice(0, idx), param: decodeURIComponent(raw.slice(idx + 1)) };
}

function applyTheme(school) {
  const root = document.documentElement;
  root.style.setProperty('--primary', school.primary_color || '#1d4ed8');
  root.style.setProperty('--accent', school.accent_color || '#38bdf8');
  root.style.setProperty('--dark', school.dark_color || '#0f172a');
  document.title = (school.name || 'School Portal CMS') + ' (' + (school.level || 'SMA') + ') — Portal Resmi Sekolah';
}

function renderPublicLayout() {
  const root = document.getElementById('portal-root');
  const s = portalData.school;
  applyTheme(s);
  const { page, param } = parseHash();
  const { primary, overflow } = splitDesktopMenus(portalData.menus, 8);
  const logoUrl = sanitizeUrl(s.logo_url);

  const authButtons = activeProfile
    ? '<button class="btn btn-outline-primary btn-sm fw-semibold" id="btnOpenAdmin"><i class="bi bi-speedometer2 me-1"></i>Dashboard</button>'
    : '<button class="btn btn-outline-secondary btn-sm fw-semibold" id="btnOpenLogin"><i class="bi bi-box-arrow-in-right me-1"></i>Login</button>';

  const logoHtml = logoUrl
    ? '<img src="' + escapeHtml(logoUrl) + '" alt="Logo" style="width:42px;height:42px;object-fit:contain" class="rounded-2">'
    : '<div class="rounded-3 d-flex align-items-center justify-content-center text-white fw-bold flex-shrink-0" style="width:42px;height:42px;background:var(--primary);font-size:12px">' + escapeHtml((s.level || 'SCH').slice(0, 3)) + '</div>';

  root.innerHTML =
    '<div class="topbar text-white-50 small d-none d-md-block" style="background:var(--dark)">' +
    '<div class="container py-1 d-flex justify-content-between align-items-center">' +
    '<div>NPSN: <strong class="text-white">' + escapeHtml(s.npsn) + '</strong> · Akreditasi ' + escapeHtml(s.accreditation || 'A') + ' · <i class="bi bi-envelope ms-2 me-1"></i>' + escapeHtml(s.email || '-') + ' · <i class="bi bi-telephone ms-2 me-1"></i>' + escapeHtml(s.phone || '-') + '</div>' +
    '<div>' + (activeProfile ? '<span class="text-info me-2">' + escapeHtml(activeProfile.name) + '</span><a href="javascript:void(0)" id="topbarAdminLink" class="text-white text-decoration-none fw-semibold">Dashboard Admin</a>' : '<a href="javascript:void(0)" id="topbarLoginLink" class="text-white text-decoration-none fw-semibold">Login Admin</a>') + '</div></div></div>' +

    '<header class="sticky-top bg-white border-bottom shadow-xs">' +
    '<div class="container py-2 d-flex justify-content-between align-items-center gap-3">' +
    '<a href="#beranda" class="d-flex align-items-center gap-2 text-decoration-none text-dark min-w-0">' + logoHtml +
    '<div class="min-w-0"><div class="fw-bold text-truncate" style="font-size:15px">' + escapeHtml(s.name) + '</div><div class="text-muted text-truncate" style="font-size:12px">Jenjang ' + escapeHtml(s.level) + ' · NPSN ' + escapeHtml(s.npsn) + '</div></div></a>' +
    '<div class="d-none d-lg-flex align-items-center gap-2">' +
    '<form id="desktopSearchForm" class="input-group input-group-sm" style="width:220px"><input name="q" type="search" class="form-control" placeholder="Cari berita, guru..."><button class="btn btn-outline-secondary" type="submit"><i class="bi bi-search"></i></button></form>' +
    '<a href="#ppdb" class="btn btn-primary btn-sm fw-semibold text-nowrap">PPDB Online</a>' + authButtons + '</div>' +
    '<button class="btn btn-outline-secondary btn-sm d-lg-none" type="button" data-bs-toggle="offcanvas" data-bs-target="#mobileDrawer" aria-label="Buka Menu"><i class="bi bi-list fs-5"></i></button></div>' +

    '<nav class="border-top d-none d-lg-block bg-white"><div class="container"><ul class="nav flex-nowrap py-1 align-items-center">' +
    primary.map(function (m) {
      const active = page === m.target_page;
      return '<li class="nav-item"><a class="nav-link small text-nowrap px-3 fw-medium ' + (active ? 'fw-bold text-primary' : 'text-dark') + '" href="#' + escapeHtml(m.target_page) + '">' + escapeHtml(m.label) + '</a></li>';
    }).join('') +
    (overflow.length ? '<li class="nav-item dropdown ms-auto"><a class="nav-link dropdown-toggle small text-dark fw-medium text-nowrap" data-bs-toggle="dropdown" href="#">Lainnya</a><ul class="dropdown-menu dropdown-menu-end shadow-sm">' +
      overflow.map(function (m) { return '<li><a class="dropdown-item small" href="#' + escapeHtml(m.target_page) + '">' + escapeHtml(m.label) + '</a></li>'; }).join('') + '</ul></li>' : '') +
    '</ul></div></nav></header>' +

    '<main class="min-vh-100">' + renderPublicPage(page, portalData, param) + '</main>' +

    '<footer class="text-white-50 pt-5 pb-4 mt-5" style="background:var(--dark)"><div class="container"><div class="row g-4 pb-4 border-bottom border-secondary border-opacity-25">' +
    '<div class="col-md-4"><div class="fw-bold text-white mb-2">' + escapeHtml(s.name) + '</div><p class="small mb-2">' + escapeHtml(s.tagline || '') + '</p><div class="small">Jenjang ' + escapeHtml(s.level) + ' · NPSN ' + escapeHtml(s.npsn) + '</div></div>' +
    '<div class="col-md-4"><div class="fw-bold text-white small mb-2">Menu Utama</div><div class="row row-cols-2 g-1 small">' +
    '<div><a class="text-white-50 text-decoration-none" href="#profil">Profil Sekolah</a></div><div><a class="text-white-50 text-decoration-none" href="#berita">Berita</a></div>' +
    '<div><a class="text-white-50 text-decoration-none" href="#guru-tendik">Guru &amp; Tendik</a></div><div><a class="text-white-50 text-decoration-none" href="#pengumuman">Pengumuman</a></div>' +
    '<div><a class="text-white-50 text-decoration-none" href="#prestasi">Prestasi</a></div><div><a class="text-white-50 text-decoration-none" href="#ppdb">PPDB Online</a></div>' +
    '</div></div>' +
    '<div class="col-md-4"><div class="fw-bold text-white small mb-2">Kontak Resmi</div><div class="small">' + escapeHtml(s.address || '-') + '</div><div class="small mt-1">' + escapeHtml(s.phone || '-') + '</div><div class="small">' + escapeHtml(s.email || '-') + '</div></div></div>' +
    '<div class="d-flex flex-wrap justify-content-between small pt-3"><span>&copy; ' + new Date().getFullYear() + ' ' + escapeHtml(s.name) + '.</span><span>School Portal CMS v1.0 Fix</span></div></div></footer>';

  // Mobile Offcanvas Drawer contents
  const drawerBody = document.getElementById('mobileDrawerBody');
  if (drawerBody) {
    drawerBody.innerHTML =
      '<form id="mobileSearchForm" class="input-group input-group-sm mb-3"><input name="q" type="search" class="form-control" placeholder="Cari informasi..."><button class="btn btn-primary" type="submit"><i class="bi bi-search"></i></button></form>' +
      '<div class="list-group list-group-flush mb-3">' +
      portalData.menus.map(function (m) {
        return '<a href="#' + escapeHtml(m.target_page) + '" data-close-drawer class="list-group-item list-group-item-action border-0 border-bottom small fw-medium">' + escapeHtml(m.label) + '</a>';
      }).join('') + '</div>' +
      '<div class="d-grid gap-2">' +
      '<a href="#ppdb" data-close-drawer class="btn btn-primary btn-sm fw-semibold">PPDB Online</a>' +
      (activeProfile ? '<button id="mobileAdminBtn" class="btn btn-outline-primary btn-sm fw-semibold">Dashboard Admin</button>' : '<button id="mobileLoginBtn" class="btn btn-outline-secondary btn-sm fw-semibold">Login Admin</button>') +
      '</div>';

    drawerBody.querySelectorAll('[data-close-drawer]').forEach(function (el) {
      el.addEventListener('click', function () {
        const dr = document.getElementById('mobileDrawer');
        const inst = dr && window.bootstrap ? window.bootstrap.Offcanvas.getInstance(dr) : null;
        if (inst) inst.hide();
      });
    });
    document.getElementById('mobileSearchForm')?.addEventListener('submit', function (e) {
      e.preventDefault();
      const q = new FormData(e.target).get('q');
      location.hash = '#cari/' + encodeURIComponent(q || '');
    });
    document.getElementById('mobileAdminBtn')?.addEventListener('click', function () { currentMode = 'admin'; renderApp(); });
    document.getElementById('mobileLoginBtn')?.addEventListener('click', openLoginModal);
  }

  document.getElementById('btnOpenLogin')?.addEventListener('click', openLoginModal);
  document.getElementById('topbarLoginLink')?.addEventListener('click', openLoginModal);
  document.getElementById('btnOpenAdmin')?.addEventListener('click', function () { currentMode = 'admin'; renderApp(); });
  document.getElementById('topbarAdminLink')?.addEventListener('click', function () { currentMode = 'admin'; renderApp(); });
  document.getElementById('desktopSearchForm')?.addEventListener('submit', function (e) {
    e.preventDefault();
    const q = new FormData(e.target).get('q');
    location.hash = '#cari/' + encodeURIComponent(q || '');
  });

  bindPublicPageEvents(page, portalData);
}

function openLoginModal() {
  const modalEl = document.getElementById('loginModal');
  if (modalEl && window.bootstrap) new window.bootstrap.Modal(modalEl).show();
}

function renderApp() {
  const root = document.getElementById('portal-root');
  if (currentMode === 'admin' && activeProfile) {
    renderAdminShell(root, portalData, activeProfile, 'dashboard', function () {
      currentMode = 'public';
      renderPublicLayout();
    }, async function () {
      portalData = await fetchPortalBootstrap();
      return portalData;
    });
  } else {
    renderPublicLayout();
  }
}

async function boot() {
  const root = document.getElementById('portal-root');
  try {
    const [data, profile] = await Promise.all([fetchPortalBootstrap(), getActiveProfile()]);
    portalData = data;
    activeProfile = profile;
    if (location.hash === '#admin' && activeProfile) currentMode = 'admin';
    renderApp();

    window.addEventListener('hashchange', function () {
      if (currentMode === 'public') {
        renderPublicLayout();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    });

    const loginForm = document.getElementById('supabaseLoginForm');
    if (loginForm) {
      loginForm.addEventListener('submit', async function (e) {
        e.preventDefault();
        const fd = new FormData(loginForm);
        const errBox = document.getElementById('loginErrorBox');
        if (errBox) errBox.classList.add('d-none');
        try {
          const res = await signInWithEmail(fd.get('email'), fd.get('password'));
          activeProfile = res.profile;
          const modalEl = document.getElementById('loginModal');
          const inst = modalEl && window.bootstrap ? window.bootstrap.Modal.getInstance(modalEl) : null;
          if (inst) inst.hide();
          currentMode = 'admin';
          renderApp();
          showToast('Berhasil masuk sebagai ' + (activeProfile.name || activeProfile.email), 'success');
        } catch (err) {
          if (errBox) {
            errBox.textContent = err.message || 'Email atau password salah.';
            errBox.classList.remove('d-none');
          }
        }
      });
    }
  } catch (err) {
    root.innerHTML = '<div class="container py-5"><div class="alert alert-warning"><strong>Konfigurasi Supabase Diperlukan:</strong> Isi <code>SUPABASE_URL</code> dan <code>SUPABASE_ANON_KEY</code> di <code>js/config.js</code> lalu jalankan <code>supabase/schema_postgresql.sql</code>. Detail: ' + escapeHtml(err.message) + '</div></div>';
  }
}

boot();
