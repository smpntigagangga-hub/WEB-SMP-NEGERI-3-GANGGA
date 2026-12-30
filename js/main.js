import { fetchPortalBootstrap, splitDesktopMenus, renderPublicPage, bindPublicPageEvents } from './publicApp.js';
import { renderAdminShell } from './adminApp.js';
import { RBAC_MENUS, getActiveProfile, signInWithEmail } from './auth.js';
import { escapeHtml, sanitizeUrl, showToast } from './uiHelpers.js';

let portalData = null;
let activeProfile = null;
let currentMode = 'public'; // 'public' | 'admin'
let revealObserver = null;
let scrollEffectsBound = false;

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
  document.title = (school.name || 'SMP Negeri 3 Gangga') + ' (' + (school.level || 'SMP') + ') — Portal Resmi Sekolah';
}

function syncScrollUI() {
  const y = window.scrollY || window.pageYOffset || 0;
  const header = document.querySelector('.site-header');
  if (header) {
    header.classList.toggle('scrolled', y > 24);
  }
  const backBtn = document.getElementById('backToTopBtn');
  if (backBtn) {
    const show = currentMode === 'public' && y > 340;
    backBtn.classList.toggle('show', show);
  }
}

function setupScrollEffects() {
  if (scrollEffectsBound) return;
  scrollEffectsBound = true;

  let ticking = false;
  window.addEventListener('scroll', function () {
    if (!ticking) {
      window.requestAnimationFrame(function () {
        syncScrollUI();
        ticking = false;
      });
      ticking = true;
    }
  }, { passive: true });

  const backBtn = document.getElementById('backToTopBtn');
  if (backBtn) {
    backBtn.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }
}

function initScrollReveal() {
  if (revealObserver) {
    revealObserver.disconnect();
    revealObserver = null;
  }

  const targets = document.querySelectorAll('.reveal, .reveal-left, .reveal-right, .reveal-scale');
  if (!targets.length) return;

  const prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (prefersReduced || !('IntersectionObserver' in window)) {
    targets.forEach(function (el) { el.classList.add('is-visible'); });
    return;
  }

  revealObserver = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        revealObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.08, rootMargin: '0px 0px -36px 0px' });

  targets.forEach(function (el) {
    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight * 0.96) {
      el.classList.add('is-visible');
    } else {
      revealObserver.observe(el);
    }
  });
}

function footerWaveSvg() {
  return '<div class="wave-divider" aria-hidden="true" style="background:transparent;margin-top:2rem">' +
    '<svg viewBox="0 0 1440 72" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg">' +
    '<defs><linearGradient id="footerWaveGrad" x1="0%" y1="0%" x2="100%" y2="0%">' +
    '<stop offset="0%" stop-color="#0f172a"/><stop offset="56%" stop-color="#312e81"/><stop offset="100%" stop-color="#0c4a5e"/></linearGradient></defs>' +
    '<path fill="url(#footerWaveGrad)" d="M0,36 C240,78 480,2 720,34 C960,66 1200,10 1440,38 L1440,72 L0,72 Z"/></svg></div>';
}

function renderPublicLayout() {
  const root = document.getElementById('portal-root');
  const s = portalData.school;
  applyTheme(s);
  const { page, param } = parseHash();
  const { primary, overflow } = splitDesktopMenus(portalData.menus, 8);
  const logoUrl = sanitizeUrl(s.logo_url);

  const authButtons = activeProfile
    ? '<button class="btn btn-outline-primary btn-sm fw-semibold rounded-pill px-3 text-nowrap" id="btnOpenAdmin"><i class="bi bi-speedometer2 me-1"></i>Dashboard</button>'
    : '<button class="btn btn-outline-secondary btn-sm fw-semibold rounded-pill px-3 text-nowrap" id="btnOpenLogin"><i class="bi bi-box-arrow-in-right me-1"></i>Login</button>';

  const logoHtml = logoUrl
    ? '<img src="' + escapeHtml(logoUrl) + '" alt="Logo ' + escapeHtml(s.name) + '" style="width:44px;height:44px;object-fit:contain" class="rounded-3 bg-white p-1 border flex-shrink-0">'
    : '<div class="brand-crest d-flex align-items-center justify-content-center text-white fw-bold flex-shrink-0">' + escapeHtml((s.level || 'SMP').slice(0, 3)) + '</div>';

  const hasVal = function (v) { return Boolean(v && String(v).trim() && String(v).trim() !== '-'); };
  const topbarMeta = [
    'NPSN: <strong class="text-white">' + escapeHtml(s.npsn) + '</strong>',
    'Akreditasi <strong class="text-white">' + escapeHtml(s.accreditation || 'A') + '</strong>',
    hasVal(s.email) ? '<i class="bi bi-envelope me-1"></i>' + escapeHtml(s.email) : '',
    hasVal(s.phone) ? '<i class="bi bi-telephone me-1"></i>' + escapeHtml(s.phone) : '',
  ].filter(Boolean).join(' · ');

  const roleCode = activeProfile?.roles?.code || '';
  const allowedMods = activeProfile ? (RBAC_MENUS[roleCode] || RBAC_MENUS.editor) : [];
  const editCtx = activeProfile
    ? {
        canEdit: true,
        canEditModule: function (mod) { return allowedMods.indexOf(mod) !== -1; },
      }
    : { canEdit: false };

  root.innerHTML =
    '<div class="topbar d-none d-md-block">' +
    '<div class="container py-2 d-flex justify-content-between align-items-center gap-3">' +
    '<div class="text-truncate">' + topbarMeta + '</div>' +
    '<div class="text-nowrap flex-shrink-0">' +
    (activeProfile
      ? '<span class="me-2" style="color:#fde68a">' + escapeHtml(activeProfile.name) + '</span><a href="javascript:void(0)" id="topbarAdminLink" class="text-white text-decoration-none fw-semibold"><i class="bi bi-speedometer2 me-1"></i>Dashboard Admin</a>'
      : '<a href="javascript:void(0)" id="topbarLoginLink" class="text-white text-decoration-none fw-semibold"><i class="bi bi-shield-lock me-1"></i>Login Admin</a>') +
    '</div></div></div>' +

    '<header class="sticky-top site-header">' +
    '<div class="container py-2 d-flex justify-content-between align-items-center gap-3">' +
    '<a href="#beranda" class="d-flex align-items-center gap-2 text-decoration-none min-w-0">' + logoHtml +
    '<div class="min-w-0"><div class="brand-title text-truncate">' + escapeHtml(s.name) + '</div><div class="brand-subtitle text-truncate">Jenjang ' + escapeHtml(s.level) + ' · NPSN ' + escapeHtml(s.npsn) + '</div></div></a>' +
    '<div class="d-none d-lg-flex align-items-center gap-2">' +
    '<form id="desktopSearchForm" class="input-group input-group-sm header-search" style="width:225px"><input name="q" type="search" class="form-control" placeholder="Cari berita, guru..."><button class="btn" type="submit" aria-label="Cari"><i class="bi bi-search"></i></button></form>' +
    '<a href="#ppdb" class="btn btn-cta-warm btn-sm rounded-pill px-3 text-nowrap"><i class="bi bi-stars me-1"></i>PPDB Online</a>' + authButtons + '</div>' +
    '<button class="btn btn-outline-primary btn-sm rounded-3 d-lg-none flex-shrink-0 px-2 py-1" type="button" data-bs-toggle="offcanvas" data-bs-target="#mobileDrawer" aria-label="Buka Menu"><i class="bi bi-list fs-5"></i></button></div>' +

    '<nav class="site-nav-strip d-none d-lg-block" aria-label="Navigasi Utama"><div class="container"><ul class="nav flex-nowrap align-items-center">' +
    primary.map(function (m) {
      const active = page === m.target_page;
      return '<li class="nav-item"><a class="nav-link nav-link-modern ' + (active ? 'active' : '') + '" href="#' + escapeHtml(m.target_page) + '">' + escapeHtml(m.label) + '</a></li>';
    }).join('') +
    (overflow.length
      ? '<li class="nav-item dropdown ms-auto"><a class="nav-link nav-link-modern dropdown-toggle" data-bs-toggle="dropdown" href="#">Lainnya</a><ul class="dropdown-menu dropdown-menu-end dropdown-menu-modern">' +
        overflow.map(function (m) { return '<li><a class="dropdown-item" href="#' + escapeHtml(m.target_page) + '">' + escapeHtml(m.label) + '</a></li>'; }).join('') + '</ul></li>'
      : '') +
    '</ul></div></nav></header>' +

    '<main class="min-vh-100" style="overflow-x:clip">' + renderPublicPage(page, portalData, param, editCtx) + '</main>' +

    footerWaveSvg() +
    '<footer class="site-footer pt-4 pb-4"><div class="container"><div class="row g-4 pb-4 border-bottom border-light border-opacity-10">' +
    '<div class="col-md-4">' +
    '<div class="d-flex align-items-center gap-2 mb-3">' +
    (logoUrl ? '<img src="' + escapeHtml(logoUrl) + '" alt="Logo" class="rounded-3 bg-white p-1" style="width:42px;height:42px;object-fit:contain">' : '<div class="brand-crest d-flex align-items-center justify-content-center text-white fw-bold flex-shrink-0">' + escapeHtml((s.level || 'SMP').slice(0, 3)) + '</div>') +
    '<div><div class="fw-bold text-white font-display">' + escapeHtml(s.name) + '</div><div class="small" style="color:#fde68a">Akreditasi ' + escapeHtml(s.accreditation || 'A') + ' · NPSN ' + escapeHtml(s.npsn) + '</div></div></div>' +
    '<p class="small mb-0 lh-lg">' + escapeHtml(s.tagline || '') + '</p></div>' +
    '<div class="col-md-4"><div class="fw-bold text-white font-display small text-uppercase mb-3" style="letter-spacing:.06em">Navigasi Cepat</div><div class="row row-cols-2 g-2 small">' +
    '<div><a class="footer-link" href="#profil">Profil Sekolah</a></div><div><a class="footer-link" href="#berita">Berita Terbaru</a></div>' +
    '<div><a class="footer-link" href="#guru-tendik">Guru &amp; Tendik</a></div><div><a class="footer-link" href="#pengumuman">Pengumuman</a></div>' +
    '<div><a class="footer-link" href="#prestasi">Prestasi</a></div><div><a class="footer-link" href="#galeri-foto">Galeri Foto</a></div>' +
    '<div><a class="footer-link" href="#agenda">Agenda</a></div><div><a class="footer-link" href="#ppdb">PPDB Online</a></div>' +
    '</div></div>' +
    '<div class="col-md-4"><div class="fw-bold text-white font-display small text-uppercase mb-3" style="letter-spacing:.06em">Kontak Resmi</div>' +
    '<div class="small d-flex gap-2 mb-2"><i class="bi bi-geo-alt-fill flex-shrink-0 mt-1" style="color:#fbbf24"></i><span>' + escapeHtml(s.address || '-') + '</span></div>' +
    (hasVal(s.phone) ? '<div class="small d-flex gap-2 mb-2"><i class="bi bi-telephone-fill flex-shrink-0" style="color:#5eead4"></i><span>' + escapeHtml(s.phone) + '</span></div>' : '') +
    (hasVal(s.email) ? '<div class="small d-flex gap-2 mb-2"><i class="bi bi-envelope-fill flex-shrink-0" style="color:#7dd3fc"></i><span>' + escapeHtml(s.email) + '</span></div>' : '') +
    (hasVal(s.website) ? '<div class="small d-flex gap-2"><i class="bi bi-globe2 flex-shrink-0" style="color:#a5b4fc"></i><span>' + escapeHtml(s.website) + '</span></div>' : '') +
    '</div></div>' +
    '<div class="d-flex flex-wrap justify-content-between align-items-center gap-2 small pt-3">' +
    '<span>&copy; ' + new Date().getFullYear() + ' ' + escapeHtml(s.name) + '. Hak cipta dilindungi.</span>' +
    '<span class="text-white-50">Portal Informasi Resmi Sekolah</span></div></div></footer>';

  // Mobile Offcanvas Drawer contents
  const drawerBody = document.getElementById('mobileDrawerBody');
  if (drawerBody) {
    drawerBody.innerHTML =
      '<form id="mobileSearchForm" class="input-group input-group-sm mb-3"><input name="q" type="search" class="form-control rounded-start-pill ps-3" placeholder="Cari informasi..."><button class="btn btn-brand rounded-end-pill px-3" type="submit" aria-label="Cari"><i class="bi bi-search"></i></button></form>' +
      '<div class="d-flex flex-column gap-1 mb-3">' +
      portalData.menus.map(function (m) {
        const active = page === m.target_page;
        return '<a href="#' + escapeHtml(m.target_page) + '" data-close-drawer class="drawer-nav-link ' + (active ? 'active' : '') + '">' + escapeHtml(m.label) + '</a>';
      }).join('') + '</div>' +
      '<div class="d-grid gap-2 pt-2 border-top">' +
      '<a href="#ppdb" data-close-drawer class="btn btn-cta-warm btn-sm rounded-pill py-2 fw-bold"><i class="bi bi-stars me-1"></i>Daftar PPDB Online</a>' +
      (activeProfile
        ? '<button id="mobileAdminBtn" class="btn btn-brand btn-sm rounded-pill py-2 fw-semibold"><i class="bi bi-speedometer2 me-1"></i>Dashboard Admin</button>'
        : '<button id="mobileLoginBtn" class="btn btn-outline-primary btn-sm rounded-pill py-2 fw-semibold"><i class="bi bi-box-arrow-in-right me-1"></i>Login Admin</button>') +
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
      const dr = document.getElementById('mobileDrawer');
      const inst = dr && window.bootstrap ? window.bootstrap.Offcanvas.getInstance(dr) : null;
      if (inst) inst.hide();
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

  document.querySelectorAll('[data-quick-edit]').forEach(function (btn) {
    btn.addEventListener('click', function (e) {
      e.preventDefault();
      e.stopPropagation();
      const mod = btn.getAttribute('data-quick-edit') || 'dashboard';
      const id = btn.getAttribute('data-edit-id');
      if (!activeProfile) return;
      currentMode = 'admin';
      renderApp(mod, id ? { id: id } : null);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  });

  bindPublicPageEvents(page, portalData);
  initScrollReveal();
  syncScrollUI();
}

function openLoginModal() {
  const modalEl = document.getElementById('loginModal');
  if (modalEl && window.bootstrap) new window.bootstrap.Modal(modalEl).show();
}

function renderApp(adminModule, editContext) {
  const root = document.getElementById('portal-root');
  if (currentMode === 'admin' && activeProfile) {
    if (revealObserver) {
      revealObserver.disconnect();
      revealObserver = null;
    }
    syncScrollUI();
    renderAdminShell(root, portalData, activeProfile, adminModule || 'dashboard', async function () {
      currentMode = 'public';
      try {
        portalData = await fetchPortalBootstrap();
      } catch (e) { /* keep cached portalData */ }
      renderPublicLayout();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }, async function () {
      portalData = await fetchPortalBootstrap();
      return portalData;
    }, editContext || null);
  } else {
    renderPublicLayout();
  }
}

async function boot() {
  const root = document.getElementById('portal-root');
  setupScrollEffects();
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
    root.innerHTML = '<div class="container py-5"><div class="alert alert-warning rounded-4 shadow-sm"><strong>Konfigurasi Supabase Diperlukan:</strong> Isi <code>SUPABASE_URL</code> dan <code>SUPABASE_ANON_KEY</code> di <code>js/config.js</code> lalu jalankan <code>supabase/schema_postgresql.sql</code>. Detail: ' + escapeHtml(err.message) + '</div></div>';
  }
}

boot();
