import { supabase } from './supabaseClient.js';
import { SUPABASE_CONFIG } from './config.js';
import { escapeHtml, sanitizeUrl, formatDateId, getInitials, extractYoutubeId, DEFAULT_MENUS, showToast, parseImageWithPos, imageFrameStyle, estimateReadingMinutes, buildWhatsAppUrl, isMissingSchemaError } from './uiHelpers.js';
import { submitPpdbApplication, checkPpdbStatus } from './ppdb.js';

async function safeCount(table, schoolId) {
  try {
    const { count, error } = await supabase
      .from(table)
      .select('*', { count: 'exact', head: true })
      .eq('school_id', schoolId);
    if (error) return 0;
    return Number(count) || 0;
  } catch (e) {
    return 0;
  }
}

async function safeSelect(table, builder) {
  try {
    let q = supabase.from(table).select('*');
    if (builder) q = builder(q);
    const { data, error } = await q;
    if (error) return [];
    return data || [];
  } catch (e) {
    return [];
  }
}

export async function fetchPortalBootstrap() {
  const sid = SUPABASE_CONFIG.SCHOOL_ID;
  const [
    schools, profiles, menus, sliders, categories, news,
    announcements, agendas, teachers, staff, classes,
    achievements, extracurriculars, facilities, galleries,
    documents, ppdbPeriods, ppdbResults, pages, studentCount,
  ] = await Promise.all([
    safeSelect('schools', function (q) { return q.eq('id', sid); }),
    safeSelect('school_profiles', function (q) { return q.eq('school_id', sid); }),
    safeSelect('menus', function (q) { return q.eq('school_id', sid).eq('is_active', true).order('sort_order'); }),
    safeSelect('sliders', function (q) { return q.eq('school_id', sid).eq('is_active', true).order('sort_order'); }),
    safeSelect('news_categories', function (q) { return q.eq('school_id', sid).order('name'); }),
    safeSelect('news', function (q) { return q.eq('school_id', sid).eq('status', 'Published').order('published_at', { ascending: false }).limit(24); }),
    safeSelect('announcements', function (q) { return q.eq('school_id', sid).order('published_at', { ascending: false }).limit(12); }),
    safeSelect('agendas', function (q) { return q.eq('school_id', sid).order('start_date', { ascending: true }).limit(16); }),
    safeSelect('teachers', function (q) { return q.eq('school_id', sid).order('name'); }),
    safeSelect('staff', function (q) { return q.eq('school_id', sid).order('name'); }),
    safeSelect('classes', function (q) { return q.eq('school_id', sid).order('grade_level'); }),
    safeSelect('achievements', function (q) { return q.eq('school_id', sid).order('year', { ascending: false }); }),
    safeSelect('extracurriculars', function (q) { return q.eq('school_id', sid).order('name'); }),
    safeSelect('facilities', function (q) { return q.eq('school_id', sid).order('name'); }),
    safeSelect('galleries', function (q) { return q.eq('school_id', sid).order('event_date', { ascending: false }); }),
    safeSelect('documents', function (q) { return q.eq('school_id', sid).order('id', { ascending: false }); }),
    safeSelect('ppdb_periods', function (q) { return q.eq('school_id', sid).order('id', { ascending: false }); }),
    safeSelect('ppdb_results', function (q) { return q.eq('school_id', sid).eq('decision', 'Lulus seleksi'); }),
    safeSelect('pages', function (q) { return q.eq('school_id', sid).eq('status', 'Published'); }),
    safeCount('students', sid),
  ]);

  const school = schools[0] || {
    id: sid,
    name: 'SMP Negeri 3 Gangga',
    level: 'SMP',
    npsn: '20219876',
    accreditation: 'A (Unggul)',
    tagline: 'Unggul dalam Prestasi, Berkarakter Pancasila, dan Berwawasan Global',
    primary_color: '#1d4ed8',
    accent_color: '#38bdf8',
    dark_color: '#0f172a',
    address: 'Gangga, Kabupaten Lombok Utara, Nusa Tenggara Barat',
    phone: '-',
    email: 'info@sekolah.sch.id',
    principal_name: 'Kepala Sekolah',
    principal_greeting: 'Selamat datang di portal resmi sekolah kami yang menyajikan informasi akademik, berita, prestasi, dan PPDB Online.',
  };

  return {
    school,
    profile: profiles[0] || {},
    menus: menus.length ? menus : DEFAULT_MENUS,
    sliders,
    categories,
    news,
    announcements,
    agendas,
    teachers,
    staff,
    classes,
    achievements,
    extracurriculars,
    facilities,
    galleries,
    documents,
    ppdbPeriod: ppdbPeriods[0] || null,
    ppdbResults,
    pages,
    studentCount,
  };
}

export function splitDesktopMenus(menus, maxVisible) {
  const top = (menus || []).filter(function (m) { return !m.parent_id; });
  return { primary: top.slice(0, maxVisible || 8), overflow: top.slice(maxVisible || 8) };
}

function extractMapEmbedUrl(raw) {
  if (!raw) return '';
  const str = String(raw).trim();
  const m = str.match(/src=["']([^"']+)["']/i);
  const candidate = m ? m[1] : str;
  const clean = candidate.split('"')[0].split("'")[0].trim();
  return sanitizeUrl(clean);
}

function waveSvg(fillColor, extraClass) {
  return '<div class="wave-divider ' + (extraClass || '') + '" aria-hidden="true">' +
    '<svg viewBox="0 0 1440 72" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg">' +
    '<path fill="' + fillColor + '" d="M0,38 C220,76 460,4 720,38 C980,72 1220,10 1440,36 L1440,72 L0,72 Z"/></svg></div>';
}

function pageHeading(kicker, title, subtitle, editActionHtml) {
  return '<section class="page-hero-banner pt-4 pt-lg-5">' +
    '<div class="hero-mesh-pattern" aria-hidden="true"></div>' +
    '<div class="container position-relative" style="z-index:2">' +
    '<div class="d-flex flex-column flex-md-row justify-content-between align-items-start gap-3">' +
    '<div class="min-w-0 flex-grow-1"><div class="page-breadcrumb mb-2"><a href="#beranda"><i class="bi bi-house-door-fill me-1"></i>Beranda</a> <span class="mx-1 opacity-75">/</span> <span>' + escapeHtml(kicker) + '</span></div>' +
    '<h1 class="h2 fw-bold mb-2 text-white">' + escapeHtml(title) + '</h1>' +
    (subtitle ? '<p class="text-white mb-0" style="opacity:.9;max-width:680px">' + escapeHtml(subtitle) + '</p>' : '') +
    '</div>' + (editActionHtml ? '<div class="flex-shrink-0 pt-md-2 text-nowrap">' + editActionHtml + '</div>' : '') + '</div></div>' +
    waveSvg('#f4f7fb', 'wave-hero') +
    '</section>';
}

function emptyBox(text) {
  return '<div class="portal-card p-4 p-lg-5 text-center text-muted small">' +
    '<i class="bi bi-inbox fs-2 d-block mb-2" style="color:var(--primary);opacity:.55"></i>' +
    escapeHtml(text) + '</div>';
}

export function renderPublicPage(page, data, param, editCtx) {
  const s = data.school;
  const p = data.profile || {};
  const classStudentSum = data.classes.reduce(function (sum, c) { return sum + (Number(c.student_count) || 0); }, 0);
  const totalStudents = Number(data.studentCount) > 0 ? Number(data.studentCount) : classStudentSum;
  const totalGuruTendik = data.teachers.length + data.staff.length;
  const canEdit = function (mod) {
    return Boolean(editCtx && editCtx.canEdit && (!editCtx.canEditModule || editCtx.canEditModule(mod)));
  };
  const bannerEditBtn = function (mod, label, recordId) {
    if (!canEdit(mod)) return '';
    return '<button type="button" data-quick-edit="' + escapeHtml(mod) + '"' + (recordId ? ' data-edit-id="' + escapeHtml(recordId) + '"' : '') + ' class="btn quick-edit-banner-btn rounded-pill px-3 py-2"><i class="bi bi-pencil-square me-1"></i>' + escapeHtml(label || 'Edit Halaman') + '</button>';
  };
  const itemEditChip = function (mod, recordId, label) {
    if (!canEdit(mod)) return '';
    return '<button type="button" data-quick-edit="' + escapeHtml(mod) + '" data-edit-id="' + escapeHtml(recordId) + '" class="quick-edit-chip"><i class="bi bi-pencil"></i>' + escapeHtml(label || 'Edit') + '</button>';
  };

  // BERANDA
  if (!page || page === 'beranda') {
    const heroSlides = data.sliders.length ? data.sliders : [{
      title: s.tagline || ('Selamat Datang di ' + s.name),
      subtitle: 'Portal resmi ' + s.name + ' (Jenjang ' + s.level + ' · Akreditasi ' + (s.accreditation || 'A') + ') untuk layanan informasi akademik, berita, prestasi, dan PPDB Online.',
      image_url: '',
      cta_label: 'Daftar PPDB Online',
      cta_target: 'ppdb',
    }];
    const buildHeroSlideBg = function (sl) {
      const pi = parseImageWithPos(sl && sl.image_url);
      if (!pi.url) return { img: '', style: '' };
      return {
        img: pi.url,
        style: 'background-image:linear-gradient(125deg,rgba(49,46,129,.88) 0%,rgba(29,78,216,.74) 52%,rgba(13,148,136,.70) 100%),url(' + pi.url + ');background-size:cover;background-position:' + pi.x + '% ' + pi.y + '%;',
      };
    };

    const latestNews = data.news.slice(0, 4);
    let newsCards = '';
    if (latestNews.length === 1) {
      const n = latestNews[0];
      const pi = parseImageWithPos(n.thumbnail_url);
      newsCards = '<div class="col-12 reveal">' +
        '<article class="portal-card portal-card-hover overflow-hidden"><div class="row g-0 align-items-stretch">' +
        '<div class="col-md-5 img-zoom-wrap">' +
        (pi.url
          ? '<img src="' + escapeHtml(pi.url) + '" loading="lazy" class="w-100 h-100" style="min-height:240px;object-fit:' + pi.fit + ';object-position:' + pi.x + '% ' + pi.y + '%" alt="' + escapeHtml(n.title) + '">'
          : '<div class="d-flex align-items-center justify-content-center text-white h-100" style="min-height:230px;background:linear-gradient(135deg,var(--indigo),var(--primary),var(--secondary))"><i class="bi bi-newspaper display-3 opacity-75"></i></div>') +
        '</div>' +
        '<div class="col-md-7 p-4 p-lg-5 d-flex flex-column justify-content-center">' +
        '<div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2"><div class="small text-muted"><i class="bi bi-calendar3 me-1" style="color:var(--secondary)"></i>' + escapeHtml(formatDateId(n.published_at)) + ' · Warta Terbaru</div>' + itemEditChip('berita', n.id, 'Edit Berita') + '</div>' +
        '<h3 class="h4 fw-bold mb-3">' + escapeHtml(n.title) + '</h3>' +
        '<p class="text-muted lh-lg mb-4">' + escapeHtml((n.excerpt || n.content || '').slice(0, 220)) + '</p>' +
        '<div><a href="#berita/' + escapeHtml(n.slug || n.id) + '" class="btn btn-brand btn-sm rounded-pill px-4 py-2 fw-semibold">Baca selengkapnya <i class="bi bi-arrow-right ms-1"></i></a></div>' +
        '</div></div></article></div>';
    } else {
      const colClass = latestNews.length === 2 ? 'col-md-6' : (latestNews.length === 3 ? 'col-md-6 col-lg-4' : 'col-md-6 col-lg-3');
      newsCards = latestNews.map(function (n, idx) {
        const pi = parseImageWithPos(n.thumbnail_url);
        const delayClass = 'reveal-delay-' + ((idx % 4) + 1);
        return '<div class="' + colClass + ' reveal ' + delayClass + '">' +
          '<article class="portal-card portal-card-hover h-100 overflow-hidden d-flex flex-column">' +
          '<div class="img-zoom-wrap">' +
          (pi.url
            ? '<img src="' + escapeHtml(pi.url) + '" loading="lazy" class="w-100" style="height:178px;object-fit:' + pi.fit + ';object-position:' + pi.x + '% ' + pi.y + '%" alt="' + escapeHtml(n.title) + '">'
            : '<div class="d-flex align-items-center justify-content-center text-white" style="height:156px;background:linear-gradient(135deg,var(--indigo),var(--primary),var(--secondary))"><i class="bi bi-newspaper fs-1 opacity-75"></i></div>') +
          '</div>' +
          '<div class="p-3 p-lg-4 d-flex flex-column flex-grow-1">' +
          '<div class="d-flex justify-content-between align-items-center gap-2 mb-2"><div class="small text-muted"><i class="bi bi-calendar3 me-1" style="color:var(--secondary)"></i>' + escapeHtml(formatDateId(n.published_at)) + '</div>' + itemEditChip('berita', n.id, 'Edit') + '</div>' +
          '<h3 class="h6 fw-bold mb-2 lh-base">' + escapeHtml(n.title) + '</h3>' +
          '<p class="small text-muted flex-grow-1 mb-3">' + escapeHtml((n.excerpt || n.content || '').slice(0, 105)) + '...</p>' +
          '<a href="#berita/' + escapeHtml(n.slug || n.id) + '" class="small fw-bold text-decoration-none d-inline-flex align-items-center gap-1" style="color:var(--primary)">Baca selengkapnya <i class="bi bi-arrow-right"></i></a>' +
          '</div></article></div>';
      }).join('');
    }

    const annItems = data.announcements.slice(0, 4).map(function (a) {
      return '<div class="py-3 border-bottom">' +
        '<div class="d-flex justify-content-between align-items-center gap-2"><div class="small fw-semibold" style="color:var(--secondary)">' + escapeHtml(a.category || 'Umum') + ' · <span class="text-muted fw-normal">' + escapeHtml(formatDateId(a.published_at)) + '</span></div>' + itemEditChip('pengumuman', a.id) + '</div>' +
        '<div class="fw-bold mt-1 text-dark">' + escapeHtml(a.title) + '</div>' +
        '<p class="small text-muted mb-0 mt-1">' + escapeHtml((a.content || '').slice(0, 145)) + '</p></div>';
    }).join('');

    const agendaItems = data.agendas.slice(0, 4).map(function (ag) {
      return '<div class="d-flex gap-3 py-3 border-bottom align-items-center">' +
        '<div class="agenda-date-tile text-center px-2 py-2 flex-shrink-0">' +
        '<div class="fw-bold fs-5 lh-1 tabular-nums">' + escapeHtml(String(ag.start_date || '').slice(8, 10) || '--') + '</div>' +
        '<div class="text-uppercase fw-semibold mt-1" style="font-size:10px;color:var(--secondary)">' + escapeHtml(String(ag.start_date || '').slice(0, 7)) + '</div></div>' +
        '<div class="min-w-0 flex-grow-1"><div class="d-flex justify-content-between align-items-start gap-2"><div class="fw-bold small text-dark">' + escapeHtml(ag.title) + '</div>' + itemEditChip('agenda', ag.id) + '</div>' +
        '<div class="text-muted mt-1" style="font-size:12px"><i class="bi bi-geo-alt-fill me-1" style="color:var(--cta-hover)"></i>' + escapeHtml(ag.location || 'Kampus Sekolah') + '</div></div></div>';
    }).join('');

    const achItems = data.achievements.slice(0, 4).map(function (ac, idx) {
      const delayClass = 'reveal-delay-' + ((idx % 4) + 1);
      return '<div class="col-md-6 col-lg-3 reveal ' + delayClass + '">' +
        '<div class="portal-card portal-card-hover h-100 p-4 d-flex flex-column">' +
        '<div class="d-flex justify-content-between align-items-start mb-3">' +
        '<span class="ach-trophy-icon"><i class="bi bi-trophy-fill"></i></span>' +
        '<div class="d-flex align-items-center gap-2"><span class="small fw-semibold text-muted tabular-nums">' + escapeHtml(ac.year) + '</span>' + itemEditChip('prestasi', ac.id) + '</div></div>' +
        '<div class="small fw-semibold mb-1" style="color:var(--secondary)">' + escapeHtml(ac.level || 'Nasional') + '</div>' +
        '<div class="fw-bold mb-1">' + escapeHtml(ac.title) + '</div>' +
        '<div class="text-muted small mb-3 flex-grow-1">' + escapeHtml(ac.student_or_team) + '</div>' +
        '<div class="small fw-bold" style="color:#0f766e"><i class="bi bi-award-fill me-1" style="color:var(--cta)"></i>' + escapeHtml(ac.rank_label || 'Juara') + '</div>' +
        '</div></div>';
    }).join('');

    const galleryItems = data.galleries.filter(function (g) { return g.media_type !== 'video'; }).slice(0, 4).map(function (g, idx) {
      const img = sanitizeUrl(g.cover_url);
      const delayClass = 'reveal-delay-' + ((idx % 4) + 1);
      return '<div class="col-6 col-lg-3 reveal-scale ' + delayClass + '">' +
        '<div class="portal-card portal-card-hover overflow-hidden h-100">' +
        '<div class="img-zoom-wrap">' +
        (img
          ? '<img src="' + escapeHtml(img) + '" loading="lazy" class="w-100" style="height:175px;object-fit:cover;cursor:pointer" data-lightbox="' + escapeHtml(img) + '" data-title="' + escapeHtml(g.title) + '" alt="' + escapeHtml(g.title) + '">'
          : '<div class="d-flex align-items-center justify-content-center bg-light text-secondary" style="height:175px"><i class="bi bi-image fs-2"></i></div>') +
        '</div>' +
        '<div class="p-3 d-flex justify-content-between align-items-center gap-2"><div class="min-w-0"><div class="small fw-bold text-truncate">' + escapeHtml(g.title) + '</div>' +
        '<div class="text-muted" style="font-size:11px">' + escapeHtml(formatDateId(g.event_date)) + '</div></div>' + itemEditChip('galeri-foto', g.id) + '</div></div></div>';
    }).join('');

    const mapSrc = extractMapEmbedUrl(s.map_embed_url);

    const renderHeroInner = function (sl, isFirst) {
      const bg = buildHeroSlideBg(sl);
      return '<div class="hero-modern ' + (bg.img ? 'has-photo' : '') + ' pt-5 pb-5" style="' + bg.style + '">' +
        '<div class="hero-mesh-pattern" aria-hidden="true"></div>' +
        '<div class="hero-orb hero-orb-1" aria-hidden="true"></div>' +
        '<div class="hero-orb hero-orb-2" aria-hidden="true"></div>' +
        '<div class="hero-orb hero-orb-3" aria-hidden="true"></div>' +
        '<div class="container position-relative py-4 py-lg-5" style="z-index:3">' +
        '<div class="row align-items-center g-4 g-lg-5">' +
        '<div class="col-lg-8">' +
        '<div class="hero-kicker hero-anim hero-anim-1 mb-3"><i class="bi bi-mortarboard-fill me-2"></i>' + escapeHtml(s.name) + ' · Jenjang ' + escapeHtml(s.level) + ' · Akreditasi ' + escapeHtml(s.accreditation || 'A') + '</div>' +
        (isFirst ? '<h1 class="hero-title hero-anim hero-anim-2 mb-3">' + escapeHtml(sl.title) + '</h1>' : '<h2 class="hero-title mb-3">' + escapeHtml(sl.title) + '</h2>') +
        '<p class="hero-subtitle hero-anim hero-anim-3 mb-4">' + escapeHtml(sl.subtitle || '') + '</p>' +
        '<div class="d-flex flex-wrap gap-3 hero-anim hero-anim-4">' +
        '<a href="#' + escapeHtml(sl.cta_target || 'ppdb') + '" class="btn btn-cta-warm rounded-pill px-4 py-2"><i class="bi bi-rocket-takeoff-fill me-2"></i>' + escapeHtml(sl.cta_label || 'Daftar PPDB Online') + '</a>' +
        '<a href="#profil" class="btn btn-glass-light rounded-pill px-4 py-2 fw-semibold">Profil Sekolah <i class="bi bi-arrow-right ms-1"></i></a>' +
        (canEdit('slider') ? '<button type="button" data-quick-edit="slider" class="btn btn-glass-light rounded-pill px-3 py-2 fw-semibold"><i class="bi bi-images me-1"></i>Kelola Slider</button>' : '') +
        (canEdit('identitas') ? '<button type="button" data-quick-edit="identitas" class="btn btn-glass-light rounded-pill px-3 py-2 fw-semibold"><i class="bi bi-pencil-square me-1"></i>Edit Beranda</button>' : '') +
        '</div></div>' +
        '<div class="col-lg-4 d-none d-lg-block hero-anim hero-anim-5">' +
        '<div class="hero-glass-card p-4 text-white">' +
        '<div class="small fw-semibold mb-3" style="color:#fde68a"><i class="bi bi-bar-chart-fill me-2"></i>Sekilas Data Sekolah</div>' +
        '<div class="row g-2 mb-3">' +
        '<div class="col-6"><div class="hero-glass-stat p-3 text-center"><div class="h4 fw-bold mb-0 tabular-nums">' + escapeHtml(totalStudents) + '</div><div style="font-size:11px;opacity:.85">Peserta Didik</div></div></div>' +
        '<div class="col-6"><div class="hero-glass-stat p-3 text-center"><div class="h4 fw-bold mb-0 tabular-nums">' + escapeHtml(totalGuruTendik) + '</div><div style="font-size:11px;opacity:.85">Guru &amp; Tendik</div></div></div>' +
        '<div class="col-6"><div class="hero-glass-stat p-3 text-center"><div class="h4 fw-bold mb-0 tabular-nums">' + escapeHtml(data.classes.length) + '</div><div style="font-size:11px;opacity:.85">Rombel</div></div></div>' +
        '<div class="col-6"><div class="hero-glass-stat p-3 text-center"><div class="h4 fw-bold mb-0 tabular-nums">' + escapeHtml(data.achievements.length) + '</div><div style="font-size:11px;opacity:.85">Prestasi</div></div></div>' +
        '</div>' +
        '<div class="small pt-2 border-top border-white border-opacity-25 d-flex justify-content-between">' +
        '<span style="opacity:.85">NPSN Resmi</span><strong class="tabular-nums">' + escapeHtml(s.npsn) + '</strong></div>' +
        '</div></div></div></div>' +
        waveSvg('#f4f7fb', 'wave-hero') +
        '</div>';
    };

    const heroSectionHtml = heroSlides.length > 1
      ? '<section id="beranda" class="hero-carousel-wrap position-relative">' +
        '<div id="heroPortalCarousel" class="carousel slide carousel-fade" data-bs-ride="carousel" data-bs-interval="6500">' +
        '<div class="carousel-indicators">' +
        heroSlides.map(function (_, idx) {
          return '<button type="button" data-bs-target="#heroPortalCarousel" data-bs-slide-to="' + idx + '"' + (idx === 0 ? ' class="active" aria-current="true"' : '') + ' aria-label="Slide ' + (idx + 1) + '"></button>';
        }).join('') +
        '</div>' +
        '<div class="carousel-inner">' +
        heroSlides.map(function (sl, idx) {
          return '<div class="carousel-item ' + (idx === 0 ? 'active' : '') + '">' + renderHeroInner(sl, idx === 0) + '</div>';
        }).join('') +
        '</div>' +
        '<button class="carousel-control-prev" type="button" data-bs-target="#heroPortalCarousel" data-bs-slide="prev" aria-label="Slide sebelumnya"><span class="carousel-control-prev-icon" aria-hidden="true"></span></button>' +
        '<button class="carousel-control-next" type="button" data-bs-target="#heroPortalCarousel" data-bs-slide="next" aria-label="Slide berikutnya"><span class="carousel-control-next-icon" aria-hidden="true"></span></button>' +
        '</div></section>'
      : '<section id="beranda">' + renderHeroInner(heroSlides[0], true) + '</section>';

    return heroSectionHtml +

      '<section class="kpi-band-wrap pb-4"><div class="container"><div class="row g-3 g-lg-4">' +
      '<div class="col-6 col-lg-3 reveal reveal-delay-1"><div class="portal-card portal-card-hover p-3 p-lg-4 d-flex flex-column flex-sm-row text-center text-sm-start align-items-center gap-2 gap-sm-3 h-100"><span class="kpi-icon-box kpi-icon-blue"><i class="bi bi-people-fill"></i></span><div class="min-w-0"><div class="h3 fw-bold mb-0 tabular-nums" style="color:var(--primary)">' + escapeHtml(totalStudents) + '</div><div class="small fw-medium text-muted">Peserta Didik</div></div></div></div>' +
      '<div class="col-6 col-lg-3 reveal reveal-delay-2"><div class="portal-card portal-card-hover p-3 p-lg-4 d-flex flex-column flex-sm-row text-center text-sm-start align-items-center gap-2 gap-sm-3 h-100"><span class="kpi-icon-box kpi-icon-indigo"><i class="bi bi-person-workspace"></i></span><div class="min-w-0"><div class="h3 fw-bold mb-0 tabular-nums" style="color:var(--indigo)">' + escapeHtml(totalGuruTendik) + '</div><div class="small fw-medium text-muted">Guru &amp; Tendik</div></div></div></div>' +
      '<div class="col-6 col-lg-3 reveal reveal-delay-3"><div class="portal-card portal-card-hover p-3 p-lg-4 d-flex flex-column flex-sm-row text-center text-sm-start align-items-center gap-2 gap-sm-3 h-100"><span class="kpi-icon-box kpi-icon-teal"><i class="bi bi-grid-3x3-gap-fill"></i></span><div class="min-w-0"><div class="h3 fw-bold mb-0 tabular-nums" style="color:var(--secondary)">' + escapeHtml(data.classes.length) + '</div><div class="small fw-medium text-muted">Rombel</div></div></div></div>' +
      '<div class="col-6 col-lg-3 reveal reveal-delay-4"><div class="portal-card portal-card-hover p-3 p-lg-4 d-flex flex-column flex-sm-row text-center text-sm-start align-items-center gap-2 gap-sm-3 h-100"><span class="kpi-icon-box kpi-icon-amber"><i class="bi bi-trophy-fill"></i></span><div class="min-w-0"><div class="h3 fw-bold mb-0 tabular-nums" style="color:#b45309">' + escapeHtml(data.achievements.length) + '</div><div class="small fw-medium text-muted">Prestasi</div></div></div></div>' +
      '</div></div></section>' +

      '<section class="py-5"><div class="container"><div class="portal-card principal-card p-4 p-lg-5 reveal"><div class="row align-items-center g-4 g-lg-5">' +
      '<div class="col-md-4 col-lg-3 text-center">' +
      (sanitizeUrl(s.principal_photo_url)
        ? '<img src="' + escapeHtml(sanitizeUrl(s.principal_photo_url)) + '" class="rounded-4 w-100 shadow-sm" style="max-height:270px;object-fit:cover" alt="' + escapeHtml(s.principal_name || 'Kepala Sekolah') + '">'
        : '<div class="principal-portrait-fallback d-flex align-items-center justify-content-center mx-auto"><i class="bi bi-person-fill display-2"></i></div>') +
      '<div class="fw-bold font-display mt-3 text-dark">' + escapeHtml(s.principal_name || 'Kepala Sekolah') + '</div>' +
      '<div class="small text-muted">Kepala ' + escapeHtml(s.name) + '</div></div>' +
      '<div class="col-md-8 col-lg-9">' +
      '<div class="section-eyebrow mb-2">Sambutan Kepala Sekolah</div>' +
      '<h2 class="h3 fw-bold mb-3">Mewujudkan Pendidikan Berkualitas &amp; Berkarakter</h2>' +
      '<p class="text-muted lh-lg mb-4">' + escapeHtml(s.principal_greeting || p.overview || 'Selamat datang di portal resmi sekolah kami.') + '</p>' +
      '<div class="d-flex flex-wrap gap-2">' +
      '<a href="#profil" class="btn btn-brand btn-sm rounded-pill px-4 py-2 fw-semibold">Profil Lengkap</a>' +
      '<a href="#visi-misi" class="btn btn-outline-primary btn-sm rounded-pill px-4 py-2 fw-semibold">Visi &amp; Misi</a>' +
      '<a href="#kepsek" class="btn btn-outline-secondary btn-sm rounded-pill px-4 py-2 fw-semibold">Profil Kepsek</a>' +
      (canEdit('identitas') ? '<button type="button" data-quick-edit="identitas" class="btn btn-outline-warning text-dark btn-sm rounded-pill px-3 py-2 fw-semibold"><i class="bi bi-pencil-square me-1"></i>Edit Sambutan</button>' : '') +
      '</div>' +
      '</div></div></div></div></section>' +

      waveSvg('#eef4ff') +
      '<section class="section-soft-blue py-5"><div class="container">' +
      '<div class="d-flex flex-wrap justify-content-between align-items-end gap-2 mb-4 reveal">' +
      '<div><div class="section-eyebrow mb-1">Warta Sekolah</div><h2 class="h3 fw-bold mb-0">Berita Terbaru</h2></div>' +
      '<a href="#berita" class="small fw-bold text-decoration-none d-inline-flex align-items-center gap-1" style="color:var(--primary)">Lihat semua berita <i class="bi bi-arrow-right"></i></a></div>' +
      (newsCards ? '<div class="row g-4">' + newsCards + '</div>' : emptyBox('Belum ada berita diterbitkan. Tambahkan lewat Dashboard Admin → Berita Sekolah.')) +
      '</div></section>' +

      '<section class="py-5"><div class="container"><div class="row g-4">' +
      '<div class="col-lg-7 reveal-left"><div class="portal-card p-4 p-lg-5 h-100">' +
      '<div class="d-flex justify-content-between align-items-center mb-3"><div><div class="section-eyebrow eyebrow-teal mb-1">Informasi Resmi</div><h2 class="h4 fw-bold mb-0">Pengumuman</h2></div><a href="#pengumuman" class="small fw-bold text-decoration-none" style="color:var(--secondary)">Semua <i class="bi bi-arrow-right"></i></a></div>' +
      (annItems || emptyBox('Belum ada pengumuman.')) +
      '</div></div>' +
      '<div class="col-lg-5 reveal-right"><div class="portal-card p-4 p-lg-5 h-100">' +
      '<div class="d-flex justify-content-between align-items-center mb-3"><div><div class="section-eyebrow mb-1">Jadwal</div><h2 class="h4 fw-bold mb-0">Agenda Kegiatan</h2></div><a href="#agenda" class="small fw-bold text-decoration-none" style="color:var(--primary)">Semua <i class="bi bi-arrow-right"></i></a></div>' +
      (agendaItems || emptyBox('Belum ada agenda terjadwal.')) +
      '</div></div></div></div></section>' +

      (achItems
        ? waveSvg('#ecfdf5') +
          '<section class="section-soft-teal py-5"><div class="container">' +
          '<div class="d-flex flex-wrap justify-content-between align-items-end gap-2 mb-4 reveal">' +
          '<div><div class="section-eyebrow eyebrow-teal mb-1">Apresiasi</div><h2 class="h3 fw-bold mb-0">Prestasi Sekolah &amp; Siswa</h2></div>' +
          '<a href="#prestasi" class="small fw-bold text-decoration-none" style="color:var(--secondary)">Semua prestasi <i class="bi bi-arrow-right"></i></a></div>' +
          '<div class="row g-4">' + achItems + '</div></div></section>'
        : '') +

      (galleryItems
        ? '<section class="py-5"><div class="container">' +
          '<div class="d-flex flex-wrap justify-content-between align-items-end gap-2 mb-4 reveal">' +
          '<div><div class="section-eyebrow mb-1">Dokumentasi</div><h2 class="h3 fw-bold mb-0">Galeri Kegiatan</h2></div>' +
          '<a href="#galeri-foto" class="small fw-bold text-decoration-none" style="color:var(--primary)">Buka galeri <i class="bi bi-arrow-right"></i></a></div>' +
          '<div class="row g-3 g-lg-4">' + galleryItems + '</div></div></section>'
        : '') +

      '<section class="py-5"><div class="container"><div class="row g-4 align-items-stretch">' +
      '<div class="col-lg-7 reveal-left"><div class="ppdb-banner-card p-4 p-lg-5 text-white h-100 d-flex flex-column justify-content-between">' +
      '<div class="position-relative" style="z-index:2">' +
      '<div class="small fw-semibold mb-2" style="color:#fde68a"><i class="bi bi-stars me-1"></i>Penerimaan Peserta Didik Baru</div>' +
      '<h2 class="h3 fw-bold mb-3">' + escapeHtml(data.ppdbPeriod ? data.ppdbPeriod.title : 'PPDB Online') + '</h2>' +
      '<p class="mb-4 lh-lg" style="color:rgba(255,255,255,.88)">Daftarkan calon peserta didik secara daring, unggah dokumen persyaratan dengan aman, dan pantau hasil seleksi secara transparan.</p></div>' +
      '<div class="position-relative" style="z-index:2"><a href="#ppdb" class="btn btn-cta-warm rounded-pill px-4 py-2"><i class="bi bi-pencil-square me-2"></i>Buka Halaman PPDB Online</a></div></div></div>' +
      '<div class="col-lg-5 reveal-right"><div class="portal-card overflow-hidden h-100 d-flex flex-column">' +
      (mapSrc
        ? '<iframe src="' + escapeHtml(mapSrc) + '" style="width:100%;height:230px;border:0" loading="lazy" title="Peta Lokasi Sekolah"></iframe>'
        : '<div class="p-4 text-center text-muted flex-grow-1 d-flex align-items-center justify-content-center" style="min-height:200px;background:linear-gradient(135deg,#eff6ff 0%,#ecfdf5 100%)"><div><i class="bi bi-geo-alt-fill display-5" style="color:var(--primary)"></i><div class="small mt-2">Peta lokasi dapat diisi di Admin → Identitas Sekolah</div></div></div>') +
      '<div class="p-4 small"><div class="fw-bold font-display text-dark fs-6 mb-1">Lokasi Sekolah</div><div class="text-muted">' + escapeHtml(s.address || '-') + '</div><div class="mt-3"><a href="#kontak" class="fw-bold text-decoration-none" style="color:var(--primary)">Hubungi Kami <i class="bi bi-arrow-right ms-1"></i></a></div></div>' +
      '</div></div></div></div></section>';
  }

  // PROFIL / SEJARAH / VISI MISI / STRUKTUR / KEPSEK / AKADEMIK
  if (page === 'profil' || page === 'sejarah' || page === 'visi-misi' || page === 'struktur' || page === 'kepsek' || page === 'akademik') {
    const missions = Array.isArray(p.mission) ? p.mission : [];
    return pageHeading('Profil Institusi', {
      profil: 'Profil Sekolah', sejarah: 'Sejarah Sekolah', 'visi-misi': 'Visi dan Misi',
      struktur: 'Struktur Organisasi', kepsek: 'Profil Kepala Sekolah', akademik: 'Program Akademik',
    }[page], s.name + ' · Jenjang ' + s.level + ' · NPSN ' + s.npsn, bannerEditBtn('profil', 'Edit Halaman')) +
    '<div class="container py-5"><div class="row g-4"><div class="col-lg-8 reveal">' +
    '<div class="portal-card p-4 p-lg-5">' +
    (page === 'sejarah' ? '<h2 class="h4 fw-bold mb-3">Perjalanan &amp; Sejarah</h2><p class="text-muted lh-lg mb-0">' + escapeHtml(p.history || 'Perbarui sejarah sekolah melalui Dashboard Admin → Profil Sekolah.') + '</p>' : '') +
    (page === 'visi-misi' ? '<div class="section-eyebrow mb-2">Visi</div><p class="fs-5 fw-semibold mb-4" style="color:var(--primary)">' + escapeHtml(p.vision || 'Terwujudnya peserta didik berkarakter dan berprestasi.') + '</p><div class="section-eyebrow eyebrow-teal mb-2">Misi</div><ol class="text-muted lh-lg mb-0">' + (missions.length ? missions.map(function (m) { return '<li class="mb-2">' + escapeHtml(m) + '</li>'; }).join('') : '<li>Tambahkan poin misi melalui Dashboard Admin → Profil Sekolah.</li>') + '</ol>' : '') +
    (page === 'kepsek' ? (function () {
      const pp = p.principal_profile || {};
      const ppImg = sanitizeUrl(s.principal_photo_url);
      return (ppImg ? '<img src="' + escapeHtml(ppImg) + '" class="img-fluid rounded-4 mb-4 shadow-sm" style="max-height:300px;object-fit:cover" alt="' + escapeHtml(s.principal_name || 'Kepala Sekolah') + '">' : '') +
        '<h2 class="h4 fw-bold mb-1">' + escapeHtml(s.principal_name || 'Kepala Sekolah') + '</h2>' +
        '<p class="small text-muted mb-3">NIP: ' + escapeHtml(s.principal_nip || '-') + '</p>' +
        '<p class="text-muted lh-lg">' + escapeHtml(s.principal_greeting || '-') + '</p>' +
        '<hr class="my-4"><div class="small text-muted d-grid gap-2">' +
        '<div><strong class="text-dark">Riwayat Pendidikan:</strong> ' + escapeHtml(pp.education || '-') + '</div>' +
        '<div><strong class="text-dark">Pengalaman:</strong> ' + escapeHtml(pp.career_summary || pp.careerSummary || '-') + '</div>' +
        '<div><strong class="text-dark">Motto Kepemimpinan:</strong> ' + (pp.motto ? '“' + escapeHtml(pp.motto) + '”' : '-') + '</div></div>';
    })() : '') +
    (page === 'akademik' ? '<h2 class="h4 fw-bold mb-3">Program Pembelajaran</h2><p class="text-muted lh-lg">' + escapeHtml(p.academic_program || 'Kurikulum Merdeka & penguatan karakter.') + '</p><p class="text-muted lh-lg mb-0">' + escapeHtml(p.curriculum_summary || '') + '</p>' : '') +
    (page === 'struktur' ? '<h2 class="h4 fw-bold mb-3">Struktur Organisasi</h2>' + (Array.isArray(p.organization_structure) && p.organization_structure.length ? '<div class="d-grid gap-2">' + p.organization_structure.map(function (o) { return '<div class="p-3 rounded-3 border bg-light-subtle"><strong style="color:var(--primary)">' + escapeHtml(o.role || o.jabatan) + '</strong><span class="text-muted mx-2">—</span><span>' + escapeHtml(o.name || o.nama) + '</span></div>'; }).join('') + '</div>' : emptyBox('Data struktur organisasi dapat ditambahkan di Admin → Profil Sekolah.')) : '') +
    (page === 'profil' ? '<h2 class="h4 fw-bold mb-3">Tentang ' + escapeHtml(s.name) + '</h2><p class="text-muted lh-lg">' + escapeHtml(p.overview || s.tagline || '-') + '</p><hr class="my-4"><h3 class="h5 fw-bold mb-2">Visi</h3><p class="text-muted lh-lg mb-0">' + escapeHtml(p.vision || '-') + '</p>' : '') +
    '</div></div><div class="col-lg-4 reveal reveal-delay-2"><div class="portal-card p-4">' +
    '<div class="section-eyebrow eyebrow-teal mb-3">Identitas Resmi</div>' +
    '<div class="small py-2 border-bottom"><span class="text-muted d-block">NPSN</span><strong class="tabular-nums">' + escapeHtml(s.npsn) + '</strong></div>' +
    '<div class="small py-2 border-bottom"><span class="text-muted d-block">Jenjang</span><strong>' + escapeHtml(s.level) + '</strong></div>' +
    '<div class="small py-2 border-bottom"><span class="text-muted d-block">Akreditasi</span><strong>' + escapeHtml(s.accreditation || '-') + '</strong></div>' +
    '<div class="small py-2 border-bottom"><span class="text-muted d-block">Email</span><strong>' + escapeHtml(s.email || '-') + '</strong></div>' +
    '<div class="small pt-2"><span class="text-muted d-block">Telepon</span><strong>' + escapeHtml(s.phone || '-') + '</strong></div>' +
    '</div></div></div></div>';
  }

  // BERITA & DETAIL (posisi gambar, estimasi baca, bagikan, dan berita terkait)
  if (page === 'berita') {
    if (param) {
      const article = data.news.find(function (n) { return String(n.slug) === param || String(n.id) === param; });
      if (!article) return pageHeading('Berita', 'Artikel tidak ditemukan', '', bannerEditBtn('berita', 'Kelola Berita')) + '<div class="container py-5"><a href="#berita" class="btn btn-brand btn-sm rounded-pill px-4">Kembali ke Daftar Berita</a></div>';
      const pi = parseImageWithPos(article.thumbnail_url);
      const imgStyle = 'height:' + pi.height + 'px;max-height:72vh;object-fit:' + pi.fit + ';object-position:' + pi.x + '% ' + pi.y + '%;background:#f1f5f9';
      const imgEl = pi.url
        ? '<img src="' + escapeHtml(pi.url) + '" class="img-fluid rounded-4 w-100 shadow-sm" style="' + imgStyle + '" alt="' + escapeHtml(article.title) + '">'
        : '';
      const readMins = estimateReadingMinutes(article.content);
      const shareUrl = location.href;
      const waShareHref = 'https://wa.me/?text=' + encodeURIComponent(article.title + ' — ' + shareUrl);
      const related = data.news.filter(function (n) { return String(n.id) !== String(article.id); }).slice(0, 3);
      const contentEl = '<div class="lh-lg text-dark" style="white-space:pre-line">' + escapeHtml(article.content) + '</div>';
      let articleBody = '';
      if (!imgEl) {
        articleBody = contentEl;
      } else if (pi.layout === 'left') {
        articleBody = '<div class="row g-4 align-items-start"><div class="col-md-5">' + imgEl + '</div><div class="col-md-7">' + contentEl + '</div></div>';
      } else if (pi.layout === 'right') {
        articleBody = '<div class="row g-4 align-items-start"><div class="col-md-7 order-2 order-md-1">' + contentEl + '</div><div class="col-md-5 order-1 order-md-2">' + imgEl + '</div></div>';
      } else if (pi.layout === 'bottom') {
        articleBody = contentEl + '<div class="mt-4">' + imgEl + '</div>';
      } else {
        articleBody = '<div class="mb-4">' + imgEl + '</div>' + contentEl;
      }
      const containerCls = pi.layout === 'full' ? 'col-12' : 'col-lg-10 mx-auto';
      const relatedHtml = related.length
        ? '<div class="' + containerCls + ' mt-5"><div class="d-flex justify-content-between align-items-center mb-3"><h2 class="h5 fw-bold mb-0">Berita Terkait</h2><a href="#berita" class="small fw-semibold text-decoration-none" style="color:var(--primary)">Lihat semua <i class="bi bi-arrow-right"></i></a></div>' +
          '<div class="row g-3">' + related.map(function (rn) {
            const rpi = parseImageWithPos(rn.thumbnail_url);
            return '<div class="col-md-4"><article class="portal-card portal-card-hover h-100 overflow-hidden d-flex flex-column">' +
              (rpi.url ? '<img src="' + escapeHtml(rpi.url) + '" loading="lazy" class="w-100" style="height:140px;object-fit:' + rpi.fit + ';object-position:' + rpi.x + '% ' + rpi.y + '%" alt="' + escapeHtml(rn.title) + '">' : '') +
              '<div class="p-3 d-flex flex-column flex-grow-1"><div class="small text-muted mb-1">' + escapeHtml(formatDateId(rn.published_at)) + '</div>' +
              '<h3 class="h6 fw-bold mb-2 flex-grow-1">' + escapeHtml(rn.title) + '</h3>' +
              '<a href="#berita/' + escapeHtml(rn.slug || rn.id) + '" class="small fw-semibold text-decoration-none" style="color:var(--primary)">Baca <i class="bi bi-arrow-right"></i></a></div></article></div>';
          }).join('') + '</div></div>'
        : '';
      return pageHeading('Berita Sekolah', article.title, formatDateId(article.published_at) + ' · ' + readMins + ' menit baca', bannerEditBtn('berita', 'Edit & Atur Gambar', article.id)) +
        '<div class="container py-5"><div class="' + containerCls + ' portal-card p-4 p-lg-5 reveal">' +
        articleBody +
        '<div class="news-share-bar p-3 mt-4 d-flex flex-wrap justify-content-between align-items-center gap-2">' +
        '<span class="small fw-semibold text-dark"><i class="bi bi-share-fill me-2" style="color:var(--primary)"></i>Bagikan berita ini</span>' +
        '<div class="d-flex flex-wrap gap-2">' +
        '<a href="' + escapeHtml(waShareHref) + '" target="_blank" rel="noopener noreferrer" class="btn btn-sm rounded-pill px-3 footer-wa-btn"><i class="bi bi-whatsapp me-1"></i>WhatsApp</a>' +
        '<button type="button" id="btnCopyArticleLink" class="btn btn-sm btn-outline-primary rounded-pill px-3 fw-semibold" data-share-url="' + escapeHtml(shareUrl) + '"><i class="bi bi-link-45deg me-1"></i>Salin Link</button>' +
        '</div></div>' +
        '<div class="mt-4 pt-3 border-top d-flex flex-wrap justify-content-between align-items-center gap-2">' +
        '<a href="#berita" class="btn btn-outline-primary btn-sm rounded-pill px-4"><i class="bi bi-arrow-left me-1"></i>Kembali ke Berita</a>' +
        itemEditChip('berita', article.id, 'Edit Berita & Posisi Gambar') +
        '</div></div>' + relatedHtml + '</div>';
    }
    const catMap = {};
    data.categories.forEach(function (c) { catMap[String(c.id)] = c.name; });
    const newsCatOpts = data.categories.map(function (c) { return '<option value="' + escapeHtml(c.id) + '">' + escapeHtml(c.name) + '</option>'; }).join('');
    return pageHeading('Warta Sekolah', 'Berita & Artikel', 'Informasi kegiatan dan capaian terbaru ' + s.name, bannerEditBtn('berita', 'Tulis / Edit Berita')) +
      '<div class="container py-5">' +
      (data.news.length
        ? '<div class="filter-toolbar p-3 mb-4 d-flex flex-wrap gap-2 align-items-center">' +
          '<div class="input-group input-group-sm flex-grow-1" style="min-width:200px"><span class="input-group-text bg-white border-end-0 text-muted"><i class="bi bi-search"></i></span><input id="pubNewsSearch" type="search" class="form-control border-start-0" placeholder="Cari judul atau isi berita..."></div>' +
          (newsCatOpts ? '<select id="pubNewsCatFilter" class="form-select form-select-sm" style="max-width:210px"><option value="">Semua Kategori</option>' + newsCatOpts + '</select>' : '') +
          '</div>'
        : '') +
      '<div id="pubNewsGrid" class="row g-4">' +
      (data.news.length ? data.news.map(function (n, idx) {
        const pi = parseImageWithPos(n.thumbnail_url);
        const catName = catMap[String(n.category_id)] || '';
        const searchText = (n.title + ' ' + (n.excerpt || '') + ' ' + (n.content || '') + ' ' + catName).toLowerCase();
        return '<div class="col-md-6 col-lg-4 reveal reveal-delay-' + ((idx % 3) + 1) + '" data-filter-item data-filter-text="' + escapeHtml(searchText) + '" data-filter-cat="' + escapeHtml(n.category_id || '') + '">' +
          '<article class="portal-card portal-card-hover h-100 overflow-hidden d-flex flex-column">' +
          (pi.url ? '<div class="img-zoom-wrap"><img src="' + escapeHtml(pi.url) + '" loading="lazy" class="w-100" style="height:190px;object-fit:' + pi.fit + ';object-position:' + pi.x + '% ' + pi.y + '%" alt="' + escapeHtml(n.title) + '"></div>' : '') +
          '<div class="p-4 d-flex flex-column flex-grow-1"><div class="d-flex justify-content-between align-items-center gap-2 mb-2"><div class="small text-muted"><i class="bi bi-calendar3 me-1" style="color:var(--secondary)"></i>' + escapeHtml(formatDateId(n.published_at)) + (catName ? ' · <span style="color:var(--primary)">' + escapeHtml(catName) + '</span>' : '') + '</div>' + itemEditChip('berita', n.id, 'Edit') + '</div>' +
          '<h3 class="h6 fw-bold mb-2">' + escapeHtml(n.title) + '</h3>' +
          '<p class="small text-muted flex-grow-1">' + escapeHtml((n.excerpt || n.content || '').slice(0, 125)) + '</p>' +
          '<a href="#berita/' + escapeHtml(n.slug || n.id) + '" class="small fw-bold text-decoration-none" style="color:var(--primary)">Baca Selengkapnya <i class="bi bi-arrow-right ms-1"></i></a></div></article></div>';
      }).join('') : '<div class="col-12">' + emptyBox('Belum ada berita diterbitkan.') + '</div>') +
      '</div><div id="pubNewsEmpty" class="d-none mt-3">' + emptyBox('Tidak ada berita yang cocok dengan pencarian.') + '</div></div>';
  }

  // PENGUMUMAN
  if (page === 'pengumuman') {
    const annCats = Array.from(new Set(data.announcements.map(function (a) { return a.category || 'Umum'; })));
    return pageHeading('Informasi Resmi', 'Pengumuman Sekolah', 'Edaran dan pemberitahuan penting untuk siswa, orang tua, dan guru.', bannerEditBtn('pengumuman', 'Kelola Pengumuman')) +
      '<div class="container py-5">' +
      (data.announcements.length
        ? '<div class="filter-toolbar p-3 mb-4 d-flex flex-wrap gap-2 align-items-center">' +
          '<div class="input-group input-group-sm flex-grow-1" style="min-width:200px"><span class="input-group-text bg-white border-end-0 text-muted"><i class="bi bi-search"></i></span><input id="pubAnnSearch" type="search" class="form-control border-start-0" placeholder="Cari pengumuman..."></div>' +
          '<select id="pubAnnCatFilter" class="form-select form-select-sm" style="max-width:200px"><option value="">Semua Kategori</option>' + annCats.map(function (c) { return '<option value="' + escapeHtml(c) + '">' + escapeHtml(c) + '</option>'; }).join('') + '</select>' +
          '</div>'
        : '') +
      '<div id="pubAnnList" class="d-grid gap-3">' +
      (data.announcements.length ? data.announcements.map(function (a, idx) {
        const cat = a.category || 'Umum';
        return '<div class="portal-card portal-card-hover p-4 reveal reveal-delay-' + ((idx % 3) + 1) + '" data-filter-item data-filter-text="' + escapeHtml((a.title + ' ' + (a.content || '') + ' ' + cat).toLowerCase()) + '" data-filter-cat="' + escapeHtml(cat) + '">' +
          '<div class="d-flex flex-wrap justify-content-between align-items-center gap-2"><div class="small fw-semibold" style="color:var(--secondary)">' + escapeHtml(cat) + ' · <span class="text-muted fw-normal">' + escapeHtml(formatDateId(a.published_at)) + '</span></div>' + itemEditChip('pengumuman', a.id) + '</div>' +
          '<h2 class="h5 fw-bold mt-1 mb-2">' + escapeHtml(a.title) + '</h2><p class="text-muted mb-0 lh-lg">' + escapeHtml(a.content) + '</p></div>';
      }).join('') : emptyBox('Belum ada pengumuman.')) + '</div><div id="pubAnnEmpty" class="d-none mt-3">' + emptyBox('Tidak ada pengumuman yang cocok.') + '</div></div>';
  }

  // AGENDA
  if (page === 'agenda' || page === 'kalender') {
    return pageHeading('Kalender Pendidikan', 'Agenda Kegiatan', 'Jadwal kegiatan akademik dan kesiswaan ' + s.name, bannerEditBtn('agenda', 'Kelola Agenda')) +
      '<div class="container py-5"><div class="row g-4">' +
      (data.agendas.length ? data.agendas.map(function (a, idx) {
        return '<div class="col-md-6 reveal reveal-delay-' + ((idx % 2) + 1) + '"><div class="portal-card portal-card-hover p-4 h-100 d-flex gap-3 align-items-start">' +
          '<div class="agenda-date-tile text-center px-3 py-2 flex-shrink-0">' +
          '<div class="fw-bold fs-4 lh-1 tabular-nums">' + escapeHtml(String(a.start_date || '').slice(8, 10) || '--') + '</div>' +
          '<div class="fw-semibold mt-1" style="font-size:10px;color:var(--secondary)">' + escapeHtml(String(a.start_date || '').slice(0, 7)) + '</div></div>' +
          '<div class="flex-grow-1"><div class="d-flex justify-content-between align-items-center gap-2"><div class="small fw-semibold" style="color:var(--secondary)">' + escapeHtml(a.agenda_type || 'Kegiatan') + '</div>' + itemEditChip('agenda', a.id) + '</div>' +
          '<h3 class="h6 fw-bold mt-1 mb-2">' + escapeHtml(a.title) + '</h3>' +
          '<div class="small text-muted mb-1"><i class="bi bi-calendar3 me-1"></i>' + escapeHtml(formatDateId(a.start_date)) + ' s.d. ' + escapeHtml(formatDateId(a.end_date)) + '</div>' +
          '<div class="small text-muted"><i class="bi bi-geo-alt-fill me-1" style="color:var(--cta-hover)"></i>' + escapeHtml(a.location || '-') + '</div>' +
          (a.description ? '<p class="small text-muted mt-2 mb-0">' + escapeHtml(a.description) + '</p>' : '') + '</div></div></div>';
      }).join('') : '<div class="col-12">' + emptyBox('Belum ada agenda terdaftar.') + '</div>') + '</div></div>';
  }

  // GURU & TENDIK
  if (page === 'guru-tendik') {
    const teacherCards = data.teachers.map(function (t, i) {
      const pi = parseImageWithPos(t.photo_url);
      const editBtn = itemEditChip('guru', t.id, 'Edit Foto / Data');
      return '<div class="col-6 col-md-4 col-lg-3 reveal reveal-delay-' + ((i % 4) + 1) + '">' +
        '<div class="portal-card portal-card-hover overflow-hidden h-100 d-flex flex-column text-center">' +
        '<div class="staff-photo-wrap">' +
        (pi.url
          ? '<img src="' + escapeHtml(pi.url) + '" alt="' + escapeHtml(t.name) + '" loading="lazy" style="' + imageFrameStyle(pi) + '" data-lightbox="' + escapeHtml(pi.url) + '" data-title="' + escapeHtml(t.name + (t.subject ? ' — ' + t.subject : '')) + '">'
          : '<div class="staff-avatar-fallback" aria-hidden="true">' + escapeHtml(getInitials(t.name)) + '</div>') +
        '</div>' +
        '<div class="p-3 d-flex flex-column flex-grow-1 justify-content-center">' +
        '<div class="fw-bold text-dark small mb-1" style="line-height:1.35">' + escapeHtml(t.name) + '</div>' +
        '<div class="small fw-semibold" style="color:var(--primary)">' + escapeHtml(t.subject || '-') + '</div>' +
        (editBtn ? '<div class="mt-2 pt-2 border-top d-flex justify-content-center">' + editBtn + '</div>' : '') +
        '</div></div></div>';
    }).join('');

    const staffCards = data.staff.map(function (st, i) {
      const pi = parseImageWithPos(st.photo_url);
      const editBtn = itemEditChip('tendik', st.id, 'Edit Foto / Data');
      return '<div class="col-6 col-md-4 col-lg-3 reveal reveal-delay-' + ((i % 4) + 1) + '">' +
        '<div class="portal-card portal-card-hover overflow-hidden h-100 d-flex flex-column text-center">' +
        '<div class="staff-photo-wrap">' +
        (pi.url
          ? '<img src="' + escapeHtml(pi.url) + '" alt="' + escapeHtml(st.name) + '" loading="lazy" style="' + imageFrameStyle(pi) + '" data-lightbox="' + escapeHtml(pi.url) + '" data-title="' + escapeHtml(st.name + (st.position ? ' — ' + st.position : '')) + '">'
          : '<div class="staff-avatar-fallback tendik-tone" aria-hidden="true">' + escapeHtml(getInitials(st.name)) + '</div>') +
        '</div>' +
        '<div class="p-3 d-flex flex-column flex-grow-1 justify-content-center">' +
        '<div class="fw-bold text-dark small mb-1" style="line-height:1.35">' + escapeHtml(st.name) + '</div>' +
        '<div class="small fw-semibold" style="color:var(--secondary)">' + escapeHtml(st.position || '-') + '</div>' +
        (editBtn ? '<div class="mt-2 pt-2 border-top d-flex justify-content-center">' + editBtn + '</div>' : '') +
        '</div></div></div>';
    }).join('');

    return pageHeading('Sumber Daya Pendidik', 'Guru & Tenaga Kependidikan', 'Direktori pendidik dan tenaga kependidikan ' + s.name, bannerEditBtn('guru', 'Kelola Guru')) +
      '<div class="container py-5">' +
      '<div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3 reveal">' +
      '<h2 class="h4 fw-bold mb-0">Tenaga Pendidik (Guru)</h2>' +
      '<span class="small text-muted tabular-nums">' + data.teachers.length + ' guru</span></div>' +
      (data.teachers.length ? '<div class="row g-3 g-md-4 mb-5">' + teacherCards + '</div>' : '<div class="mb-5">' + emptyBox('Belum ada data guru.') + '</div>') +
      '<div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3 mt-4 reveal">' +
      '<h2 class="h4 fw-bold mb-0">Tenaga Kependidikan</h2>' +
      '<div class="d-flex align-items-center gap-2"><span class="small text-muted tabular-nums">' + data.staff.length + ' tendik</span>' +
      (canEdit('tendik') ? '<button type="button" data-quick-edit="tendik" class="quick-edit-chip"><i class="bi bi-pencil-square"></i>Kelola Tendik</button>' : '') +
      '</div></div>' +
      (data.staff.length ? '<div class="row g-3 g-md-4">' + staffCards + '</div>' : emptyBox('Belum ada data tenaga kependidikan.')) +
      '</div>';
  }

  // STATISTIK SISWA & ROMBEL
  if (page === 'statistik-siswa' || page === 'rombel') {
    return pageHeading('Data Akademik', 'Statistik Siswa & Rombongan Belajar', 'Rekap jumlah peserta didik per kelas', bannerEditBtn('kelas', 'Kelola Rombel')) +
      '<div class="container py-5"><div class="row g-4"><div class="col-lg-6 reveal-left"><div class="portal-card p-4 h-100"><h3 class="h5 fw-bold mb-3">Distribusi Siswa per Kelas</h3><div style="height:280px"><canvas id="chartStudentPublic"></canvas></div></div></div>' +
      '<div class="col-lg-6 reveal-right"><div class="portal-card p-4 h-100"><h3 class="h5 fw-bold mb-3">Daftar Rombel (' + data.classes.length + ')</h3>' +
      (data.classes.length ? '<div class="table-responsive"><table class="table table-modern table-hover small mb-0"><thead><tr><th>Kelas</th><th>Wali Kelas</th><th>Siswa</th></tr></thead><tbody>' +
      data.classes.map(function (c) { return '<tr><td class="fw-semibold">' + escapeHtml(c.name) + '</td><td>' + escapeHtml(c.homeroom_teacher || '-') + '</td><td class="tabular-nums">' + escapeHtml(c.student_count) + '/' + escapeHtml(c.capacity) + '</td></tr>'; }).join('') +
      '</tbody></table></div>' : emptyBox('Belum ada data rombel. Tambahkan melalui Admin → Data Kelas.')) + '</div></div></div></div>';
  }

  // PRESTASI / EKSKUL / SARPRAS
  if (page === 'prestasi') {
    const achLevels = Array.from(new Set(data.achievements.map(function (a) { return a.level || 'Lainnya'; })));
    return pageHeading('Apresiasi', 'Prestasi Sekolah & Siswa', 'Capaian akademik dan non-akademik', bannerEditBtn('prestasi', 'Kelola Prestasi')) +
      '<div class="container py-5">' +
      (data.achievements.length
        ? '<div class="filter-toolbar p-3 mb-4 d-flex flex-wrap gap-2 align-items-center">' +
          '<div class="input-group input-group-sm flex-grow-1" style="min-width:200px"><span class="input-group-text bg-white border-end-0 text-muted"><i class="bi bi-search"></i></span><input id="pubAchSearch" type="search" class="form-control border-start-0" placeholder="Cari prestasi atau nama siswa..."></div>' +
          '<select id="pubAchCatFilter" class="form-select form-select-sm" style="max-width:200px"><option value="">Semua Tingkat</option>' + achLevels.map(function (lv) { return '<option value="' + escapeHtml(lv) + '">' + escapeHtml(lv) + '</option>'; }).join('') + '</select>' +
          '</div>'
        : '') +
      '<div id="pubAchGrid" class="row g-4">' +
      (data.achievements.length ? data.achievements.map(function (a, idx) {
        const lv = a.level || 'Lainnya';
        return '<div class="col-md-6 col-lg-4 reveal reveal-delay-' + ((idx % 3) + 1) + '" data-filter-item data-filter-text="' + escapeHtml((a.title + ' ' + (a.student_or_team || '') + ' ' + lv + ' ' + (a.year || '')).toLowerCase()) + '" data-filter-cat="' + escapeHtml(lv) + '"><div class="portal-card portal-card-hover p-4 h-100 d-flex flex-column">' +
          '<div class="d-flex justify-content-between align-items-start mb-3"><span class="ach-trophy-icon"><i class="bi bi-trophy-fill"></i></span><div class="d-flex align-items-center gap-2"><span class="small text-muted tabular-nums">' + escapeHtml(a.year) + '</span>' + itemEditChip('prestasi', a.id) + '</div></div>' +
          '<div class="small fw-semibold" style="color:var(--secondary)">' + escapeHtml(a.level) + '</div>' +
          '<h3 class="h6 fw-bold mt-1">' + escapeHtml(a.title) + '</h3>' +
          '<div class="small text-muted flex-grow-1">' + escapeHtml(a.student_or_team) + '</div>' +
          '<div class="mt-3 small fw-bold" style="color:#0f766e"><i class="bi bi-award-fill me-1" style="color:var(--cta)"></i>' + escapeHtml(a.rank_label || '') + '</div></div></div>';
      }).join('') : '<div class="col-12">' + emptyBox('Belum ada data prestasi.') + '</div>') + '</div><div id="pubAchEmpty" class="d-none mt-3">' + emptyBox('Tidak ada prestasi yang cocok.') + '</div></div>';
  }
  if (page === 'ekstrakurikuler') {
    return pageHeading('Pengembangan Minat', 'Ekstrakurikuler', 'Wadah bakat dan kepemimpinan siswa', bannerEditBtn('ekskul', 'Kelola Ekskul')) +
      '<div class="container py-5"><div class="row g-4">' +
      (data.extracurriculars.length ? data.extracurriculars.map(function (e, idx) {
        return '<div class="col-md-6 col-lg-4 reveal reveal-delay-' + ((idx % 3) + 1) + '"><div class="portal-card portal-card-hover p-4 h-100">' +
          '<div class="d-flex justify-content-between align-items-start mb-3"><div class="kpi-icon-box kpi-icon-teal"><i class="bi bi-lightning-charge-fill"></i></div>' + itemEditChip('ekskul', e.id) + '</div>' +
          '<h3 class="h5 fw-bold">' + escapeHtml(e.name) + '</h3>' +
          '<div class="small text-muted">Pembina: <strong class="text-dark">' + escapeHtml(e.coach || '-') + '</strong></div>' +
          '<div class="small text-muted">Jadwal: ' + escapeHtml(e.schedule || '-') + '</div>' +
          '<p class="small text-muted mt-2 mb-0">' + escapeHtml(e.description || '') + '</p></div></div>';
      }).join('') : '<div class="col-12">' + emptyBox('Belum ada data ekstrakurikuler.') + '</div>') + '</div></div>';
  }
  if (page === 'sarpras') {
    return pageHeading('Fasilitas', 'Sarana & Prasarana', 'Inventaris gedung, ruang kelas, dan laboratorium', bannerEditBtn('sarpras', 'Kelola Sarpras')) +
      '<div class="container py-5 reveal">' +
      (data.facilities.length ? '<div class="portal-card overflow-hidden"><div class="table-responsive"><table class="table table-modern table-hover small mb-0"><thead><tr><th>Kode</th><th>Nama Fasilitas</th><th>Kategori</th><th>Jumlah</th><th>Kondisi</th></tr></thead><tbody>' +
      data.facilities.map(function (f) { return '<tr><td class="tabular-nums">' + escapeHtml(f.code) + '</td><td class="fw-semibold">' + escapeHtml(f.name) + '</td><td>' + escapeHtml(f.category || '-') + '</td><td class="tabular-nums">' + escapeHtml(f.quantity) + '</td><td>' + escapeHtml(f.condition || 'Baik') + '</td></tr>'; }).join('') +
      '</tbody></table></div></div>' : emptyBox('Belum ada data sarana & prasarana.')) + '</div>';
  }

  // GALERI FOTO & VIDEO
  if (page === 'galeri-foto') {
    const photos = data.galleries.filter(function (g) { return g.media_type !== 'video'; });
    return pageHeading('Dokumentasi', 'Galeri Foto', 'Momen kegiatan sekolah', bannerEditBtn('galeri-foto', 'Kelola Galeri')) +
      '<div class="container py-5"><div class="row g-4">' +
      (photos.length ? photos.map(function (g, idx) {
        const img = sanitizeUrl(g.cover_url);
        return '<div class="col-6 col-md-4 col-lg-3 reveal-scale reveal-delay-' + ((idx % 4) + 1) + '"><div class="portal-card portal-card-hover overflow-hidden h-100">' +
          '<div class="img-zoom-wrap">' +
          (img ? '<img src="' + escapeHtml(img) + '" loading="lazy" class="w-100" style="height:190px;object-fit:cover;cursor:pointer" data-lightbox="' + escapeHtml(img) + '" data-title="' + escapeHtml(g.title) + '" alt="' + escapeHtml(g.title) + '">' : '<div class="p-5 bg-light text-center text-muted"><i class="bi bi-image fs-2"></i></div>') +
          '</div><div class="p-3 d-flex justify-content-between align-items-center gap-2"><div class="min-w-0"><div class="small fw-bold text-truncate">' + escapeHtml(g.title) + '</div><div class="text-muted" style="font-size:11px">' + escapeHtml(formatDateId(g.event_date)) + '</div></div>' + itemEditChip('galeri-foto', g.id) + '</div></div></div>';
      }).join('') : '<div class="col-12">' + emptyBox('Belum ada album foto.') + '</div>') + '</div></div>';
  }
  if (page === 'galeri-video') {
    const videos = data.galleries.filter(function (g) { return g.media_type === 'video' || g.youtube_url; });
    return pageHeading('Dokumentasi Video', 'Galeri Video', 'Dokumentasi video YouTube resmi sekolah', bannerEditBtn('galeri-video', 'Kelola Video')) +
      '<div class="container py-5"><div class="row g-4">' +
      (videos.length ? videos.map(function (v, idx) {
        const id = extractYoutubeId(v.youtube_url);
        return '<div class="col-md-6 reveal reveal-delay-' + ((idx % 2) + 1) + '"><div class="portal-card overflow-hidden">' +
          (id ? '<div class="ratio ratio-16x9"><iframe src="https://www.youtube.com/embed/' + escapeHtml(id) + '" allowfullscreen loading="lazy" title="' + escapeHtml(v.title) + '"></iframe></div>' : '') +
          '<div class="p-3 d-flex justify-content-between align-items-center gap-2"><span class="fw-bold small">' + escapeHtml(v.title) + '</span>' + itemEditChip('galeri-video', v.id) + '</div></div></div>';
      }).join('') : '<div class="col-12">' + emptyBox('Belum ada video YouTube.') + '</div>') + '</div></div>';
  }

  // DOWNLOAD DOKUMEN
  if (page === 'download') {
    const docCats = Array.from(new Set(data.documents.map(function (d) { return d.category || 'Dokumen'; })));
    return pageHeading('Pusat Berkas', 'Download Dokumen', 'Formulir, panduan, dan dokumen resmi sekolah', bannerEditBtn('dokumen', 'Kelola Dokumen')) +
      '<div class="container py-5">' +
      (data.documents.length
        ? '<div class="filter-toolbar p-3 mb-4 d-flex flex-wrap gap-2 align-items-center">' +
          '<div class="input-group input-group-sm flex-grow-1" style="min-width:200px"><span class="input-group-text bg-white border-end-0 text-muted"><i class="bi bi-search"></i></span><input id="pubDocSearch" type="search" class="form-control border-start-0" placeholder="Cari dokumen atau formulir..."></div>' +
          '<select id="pubDocCatFilter" class="form-select form-select-sm" style="max-width:200px"><option value="">Semua Kategori</option>' + docCats.map(function (c) { return '<option value="' + escapeHtml(c) + '">' + escapeHtml(c) + '</option>'; }).join('') + '</select>' +
          '</div>'
        : '') +
      '<div id="pubDocList" class="d-grid gap-3">' +
      (data.documents.length ? data.documents.map(function (d, idx) {
        const link = sanitizeUrl(d.file_url);
        const cat = d.category || 'Dokumen';
        return '<div class="portal-card portal-card-hover p-4 d-flex flex-md-row align-items-md-center justify-content-between gap-3 reveal reveal-delay-' + ((idx % 3) + 1) + '" data-filter-item data-filter-text="' + escapeHtml((d.title + ' ' + (d.description || '') + ' ' + (d.file_name || '') + ' ' + cat).toLowerCase()) + '" data-filter-cat="' + escapeHtml(cat) + '">' +
          '<div><div class="small fw-semibold" style="color:var(--secondary)">' + escapeHtml(cat) + '</div>' +
          '<div class="fw-bold fs-6">' + escapeHtml(d.title) + '</div>' +
          '<div class="small text-muted">' + escapeHtml(d.description || d.file_name) + '</div></div>' +
          '<div class="d-flex align-items-center gap-2 flex-shrink-0">' + itemEditChip('dokumen', d.id) +
          (link ? '<a href="' + escapeHtml(link) + '" target="_blank" rel="noopener noreferrer" class="btn btn-brand btn-sm rounded-pill px-4"><i class="bi bi-download me-1"></i>Unduh</a>' : '') + '</div></div>';
      }).join('') : emptyBox('Belum ada dokumen unduhan.')) + '</div><div id="pubDocEmpty" class="d-none mt-3">' + emptyBox('Tidak ada dokumen yang cocok.') + '</div></div>';
  }

  // PPDB ONLINE (Formulir + Cek Status dua arah)
  if (page === 'ppdb') {
    const per = data.ppdbPeriod;
    const tracks = per && Array.isArray(per.tracks) ? per.tracks : [{ name: 'Zonasi', quota: 150 }, { name: 'Prestasi', quota: 90 }, { name: 'Afirmasi', quota: 45 }];
    const reqs = per && Array.isArray(per.requirements) ? per.requirements : ['Kartu Keluarga (KK)', 'Rapor / SKL', 'Pas Foto 3x4'];
    return pageHeading('Penerimaan Peserta Didik Baru', per ? per.title : 'PPDB Online', per ? ('Periode: ' + formatDateId(per.start_date) + ' s.d. ' + formatDateId(per.end_date) + ' · Kuota: ' + per.total_quota + ' siswa') : 'Pendaftaran Peserta Didik Baru', bannerEditBtn('ppdb', 'Kelola PPDB')) +
      '<div class="container py-5"><div class="row g-4">' +
      '<div class="col-lg-5 reveal-left"><div class="portal-card p-4 p-lg-5 mb-4">' +
      '<div class="section-eyebrow eyebrow-teal mb-3">Jalur &amp; Kuota</div>' +
      tracks.map(function (t) { return '<div class="d-flex justify-content-between py-2 border-bottom small"><span class="fw-medium">' + escapeHtml(t.name) + '</span><strong class="tabular-nums" style="color:var(--primary)">' + escapeHtml(t.quota) + ' siswa</strong></div>'; }).join('') +
      '<div class="section-eyebrow mt-4 mb-2">Persyaratan Berkas</div><ul class="small text-muted mb-0 ps-3">' +
      reqs.map(function (r) { return '<li class="mb-1">' + escapeHtml(r) + '</li>'; }).join('') + '</ul></div></div>' +
      '<div class="col-lg-7 reveal-right">' +
      '<ul class="nav ppdb-mode-tabs gap-2 mb-3" role="tablist">' +
      '<li class="nav-item"><button class="nav-link active" id="tabPpdbDaftar" data-bs-toggle="pill" data-bs-target="#panePpdbDaftar" type="button" role="tab"><i class="bi bi-pencil-square me-1"></i>Formulir Pendaftaran</button></li>' +
      '<li class="nav-item"><button class="nav-link" id="tabPpdbCek" data-bs-toggle="pill" data-bs-target="#panePpdbCek" type="button" role="tab"><i class="bi bi-search me-1"></i>Cek Status PPDB</button></li>' +
      '</ul>' +
      '<div class="tab-content">' +
      '<div class="tab-pane fade show active" id="panePpdbDaftar" role="tabpanel">' +
      '<div class="portal-card p-4 p-lg-5"><h2 class="h4 fw-bold mb-3">Formulir Pendaftaran Online</h2>' +
      '<div id="ppdbSuccessBox" class="d-none alert alert-success rounded-3 small"></div>' +
      '<div id="ppdbUploadWarnBox" class="d-none alert alert-warning rounded-3 small"></div>' +
      '<form id="ppdbPublicForm" class="row g-3">' +
      '<div class="col-md-6"><label class="form-label small fw-semibold">Nama Lengkap *</label><input name="fullName" required class="form-control"></div>' +
      '<div class="col-md-6"><label class="form-label small fw-semibold">NISN (10 digit) *</label><input name="nisn" required pattern="\\d{10}" class="form-control"></div>' +
      '<div class="col-md-4"><label class="form-label small fw-semibold">Jenis Kelamin</label><select name="gender" class="form-select"><option value="L">Laki-laki</option><option value="P">Perempuan</option></select></div>' +
      '<div class="col-md-8"><label class="form-label small fw-semibold">Asal Sekolah *</label><input name="originSchool" required class="form-control"></div>' +
      '<div class="col-md-6"><label class="form-label small fw-semibold">Jalur Pendaftaran</label><select name="track" class="form-select">' + tracks.map(function (t) { return '<option>' + escapeHtml(t.name) + '</option>'; }).join('') + '</select></div>' +
      '<div class="col-md-6"><label class="form-label small fw-semibold">Rata-rata Nilai</label><input name="averageScore" type="number" step="0.1" min="0" max="100" value="85" class="form-control"></div>' +
      '<div class="col-md-6"><label class="form-label small fw-semibold">Nama Orang Tua / Wali *</label><input name="parentName" required class="form-control"></div>' +
      '<div class="col-md-6"><label class="form-label small fw-semibold">No. HP / WhatsApp *</label><input name="phone" required class="form-control"></div>' +
      '<div class="col-12"><label class="form-label small fw-semibold">Alamat Lengkap</label><textarea name="address" rows="2" class="form-control"></textarea></div>' +
      '<div class="col-12"><label class="form-label small fw-semibold">Upload Berkas KK / Rapor (opsional, PDF/JPG/PNG — foto dikompres otomatis)</label><input name="docFile" type="file" accept=".pdf,.jpg,.jpeg,.png" class="form-control"></div>' +
      '<div class="col-12 pt-2"><button type="submit" class="btn btn-cta-warm rounded-pill px-4 py-2"' + (!per ? ' disabled' : '') + '><i class="bi bi-send-fill me-2"></i>Kirim Pendaftaran PPDB</button></div>' +
      '</form></div></div>' +
      '<div class="tab-pane fade" id="panePpdbCek" role="tabpanel">' +
      '<div class="portal-card p-4 p-lg-5"><h2 class="h4 fw-bold mb-2">Cek Status Pendaftaran</h2>' +
      '<p class="small text-muted mb-4">Masukkan Nomor Pendaftaran dan PIN yang Anda terima saat mendaftar untuk melihat status verifikasi terbaru.</p>' +
      '<form id="ppdbStatusCheckForm" class="row g-3 mb-3">' +
      '<div class="col-md-7"><label class="form-label small fw-semibold">Nomor Pendaftaran *</label><input name="regNo" required class="form-control" placeholder="Contoh: PPDB-2026-123456"></div>' +
      '<div class="col-md-5"><label class="form-label small fw-semibold">PIN Cek Status *</label><input name="pin" required class="form-control" placeholder="6 digit PIN"></div>' +
      '<div class="col-12"><button type="submit" class="btn btn-brand rounded-pill px-4 py-2 fw-semibold"><i class="bi bi-search me-2"></i>Periksa Status</button></div>' +
      '</form>' +
      '<div id="ppdbStatusResultBox" class="d-none"></div>' +
      '</div></div></div></div></div></div>';
  }

  // KONTAK (Pesan Masuk + WhatsApp + Media Sosial)
  if (page === 'kontak') {
    const contactMapSrc = extractMapEmbedUrl(s.map_embed_url);
    const waHref = buildWhatsAppUrl(s.whatsapp_number || '', 'Halo ' + (s.name || 'SMP Negeri 3 Gangga') + ', saya ingin bertanya mengenai informasi sekolah.');
    const socialLinks = [
      { url: sanitizeUrl(s.instagram_url), icon: 'bi-instagram', label: 'Instagram', cls: 'btn-outline-danger' },
      { url: sanitizeUrl(s.youtube_url), icon: 'bi-youtube', label: 'YouTube', cls: 'btn-outline-danger' },
      { url: sanitizeUrl(s.facebook_url), icon: 'bi-facebook', label: 'Facebook', cls: 'btn-outline-primary' },
      { url: sanitizeUrl(s.tiktok_url), icon: 'bi-tiktok', label: 'TikTok', cls: 'btn-outline-dark' },
    ].filter(function (x) { return Boolean(x.url); });
    return pageHeading('Hubungi Kami', 'Kontak & Lokasi Sekolah', s.name, bannerEditBtn('identitas', 'Edit Kontak & Peta')) +
      '<div class="container py-5"><div class="row g-4">' +
      '<div class="col-lg-5 reveal-left"><div class="portal-card p-4 p-lg-5 h-100 d-flex flex-column">' +
      '<div class="section-eyebrow mb-3">Alamat &amp; Saluran Resmi</div>' +
      '<p class="small mb-3 d-flex gap-2"><i class="bi bi-geo-alt-fill fs-6 flex-shrink-0" style="color:var(--cta-hover)"></i><span>' + escapeHtml(s.address || '-') + '</span></p>' +
      (s.phone && String(s.phone).trim() && String(s.phone).trim() !== '-' ? '<p class="small mb-3 d-flex gap-2"><i class="bi bi-telephone-fill fs-6 flex-shrink-0" style="color:var(--secondary)"></i><span>' + escapeHtml(s.phone) + '</span></p>' : '') +
      (s.email && String(s.email).trim() && String(s.email).trim() !== '-' ? '<p class="small mb-3 d-flex gap-2"><i class="bi bi-envelope-fill fs-6 flex-shrink-0" style="color:var(--primary)"></i><span>' + escapeHtml(s.email) + '</span></p>' : '') +
      (s.website && String(s.website).trim() && String(s.website).trim() !== '-' ? '<p class="small mb-3 d-flex gap-2"><i class="bi bi-globe2 fs-6 flex-shrink-0" style="color:var(--indigo)"></i><span>' + escapeHtml(s.website) + '</span></p>' : '') +
      (waHref ? '<a href="' + escapeHtml(waHref) + '" target="_blank" rel="noopener noreferrer" class="btn rounded-pill px-4 py-2 footer-wa-btn align-self-start mb-3"><i class="bi bi-whatsapp me-2"></i>Hubungi via WhatsApp</a>' : '') +
      (socialLinks.length ? '<div class="pt-3 border-top mt-auto"><div class="small fw-semibold text-muted mb-2">Media Sosial Resmi</div><div class="d-flex flex-wrap gap-2">' + socialLinks.map(function (x) {
        return '<a href="' + escapeHtml(x.url) + '" target="_blank" rel="noopener noreferrer" class="btn btn-sm rounded-pill px-3 ' + x.cls + '"><i class="bi ' + x.icon + ' me-1"></i>' + escapeHtml(x.label) + '</a>';
      }).join('') + '</div></div>' : '') +
      '</div></div>' +
      '<div class="col-lg-7 reveal-right"><div class="portal-card p-4 p-lg-5 h-100">' +
      '<div class="section-eyebrow eyebrow-teal mb-2">Layanan Pesan</div>' +
      '<h2 class="h4 fw-bold mb-3">Kirim Pesan / Pertanyaan</h2>' +
      '<div id="contactSuccessBox" class="d-none alert alert-success rounded-3 small"></div>' +
      '<form id="contactMessageForm" class="row g-3">' +
      '<div class="col-md-6"><label class="form-label small fw-semibold">Nama Lengkap *</label><input name="senderName" required minlength="2" class="form-control" placeholder="Nama Anda"></div>' +
      '<div class="col-md-6"><label class="form-label small fw-semibold">No. HP / Email *</label><input name="senderContact" required minlength="5" class="form-control" placeholder="08xx / email@domain.com"></div>' +
      '<div class="col-12"><label class="form-label small fw-semibold">Perihal</label><input name="subject" class="form-control" placeholder="Contoh: Informasi PPDB / Mutasi / Umum" value="Pertanyaan Umum"></div>' +
      '<div class="col-12"><label class="form-label small fw-semibold">Isi Pesan *</label><textarea name="message" required minlength="5" rows="4" class="form-control" placeholder="Tuliskan pertanyaan atau pesan Anda..."></textarea></div>' +
      '<div class="col-12"><button type="submit" class="btn btn-brand rounded-pill px-4 py-2 fw-semibold"><i class="bi bi-send-fill me-2"></i>Kirim Pesan</button></div>' +
      '</form></div></div>' +
      '<div class="col-12 reveal"><div class="portal-card overflow-hidden">' +
      (contactMapSrc ? '<iframe src="' + escapeHtml(contactMapSrc) + '" style="width:100%;min-height:340px;border:0" loading="lazy" title="Peta Lokasi Sekolah"></iframe>' : '<div class="p-5 text-center text-muted d-flex flex-column align-items-center justify-content-center" style="min-height:240px;background:linear-gradient(135deg,#eff6ff,#ecfdf5)"><i class="bi bi-map fs-1 mb-2" style="color:var(--primary)"></i>Peta Google Maps/OSM dapat diatur dari Dashboard Admin → Identitas Sekolah.</div>') +
      '</div></div></div></div>';
  }

  // PENCARIAN GLOBAL (Berita, Guru, Tendik, Pengumuman, Agenda, Prestasi, Dokumen)
  if (page === 'cari') {
    const q = (param || '').trim().toLowerCase();
    const inc = function (val) { return !q || String(val || '').toLowerCase().includes(q); };
    const matchedNews = data.news.filter(function (n) { return inc(n.title) || inc(n.excerpt) || inc(n.content); });
    const matchedTeachers = data.teachers.filter(function (t) { return inc(t.name) || inc(t.subject); });
    const matchedStaff = data.staff.filter(function (st) { return inc(st.name) || inc(st.position); });
    const matchedAnn = data.announcements.filter(function (a) { return inc(a.title) || inc(a.content) || inc(a.category); });
    const matchedAg = data.agendas.filter(function (a) { return inc(a.title) || inc(a.location) || inc(a.description); });
    const matchedAch = data.achievements.filter(function (a) { return inc(a.title) || inc(a.student_or_team) || inc(a.level) || inc(a.year); });
    const matchedDocs = data.documents.filter(function (d) { return inc(d.title) || inc(d.description) || inc(d.category) || inc(d.file_name); });
    const totalFound = matchedNews.length + matchedTeachers.length + matchedStaff.length + matchedAnn.length + matchedAg.length + matchedAch.length + matchedDocs.length;

    const sectionBlock = function (title, icon, itemsHtml) {
      return '<div class="mb-4"><h2 class="h5 fw-bold mb-3"><i class="bi ' + icon + ' me-2" style="color:var(--primary)"></i>' + escapeHtml(title) + '</h2><div class="d-grid gap-2">' + itemsHtml + '</div></div>';
    };

    return pageHeading('Pencarian Portal', 'Hasil Pencarian: "' + (param || '') + '"', totalFound + ' hasil ditemukan di seluruh portal') +
      '<div class="container py-5">' +
      (matchedNews.length ? sectionBlock('Berita (' + matchedNews.length + ')', 'bi-newspaper', matchedNews.map(function (n) {
        return '<a href="#berita/' + escapeHtml(n.slug || n.id) + '" class="portal-card portal-card-hover p-3 text-decoration-none text-dark d-flex justify-content-between align-items-center gap-2"><span class="fw-semibold">' + escapeHtml(n.title) + '</span><span class="small text-muted text-nowrap">' + escapeHtml(formatDateId(n.published_at)) + '</span></a>';
      }).join('')) : '') +
      (matchedTeachers.length ? sectionBlock('Guru (' + matchedTeachers.length + ')', 'bi-person-badge', matchedTeachers.map(function (t) {
        return '<a href="#guru-tendik" class="portal-card portal-card-hover p-3 text-decoration-none text-dark"><strong>' + escapeHtml(t.name) + '</strong> — <span class="text-muted">' + escapeHtml(t.subject || '-') + '</span></a>';
      }).join('')) : '') +
      (matchedStaff.length ? sectionBlock('Tenaga Kependidikan (' + matchedStaff.length + ')', 'bi-person-workspace', matchedStaff.map(function (st) {
        return '<a href="#guru-tendik" class="portal-card portal-card-hover p-3 text-decoration-none text-dark"><strong>' + escapeHtml(st.name) + '</strong> — <span class="text-muted">' + escapeHtml(st.position || '-') + '</span></a>';
      }).join('')) : '') +
      (matchedAnn.length ? sectionBlock('Pengumuman (' + matchedAnn.length + ')', 'bi-megaphone', matchedAnn.map(function (a) {
        return '<a href="#pengumuman" class="portal-card portal-card-hover p-3 text-decoration-none text-dark"><strong>' + escapeHtml(a.title) + '</strong><div class="small text-muted">' + escapeHtml((a.content || '').slice(0, 110)) + '</div></a>';
      }).join('')) : '') +
      (matchedAg.length ? sectionBlock('Agenda Kegiatan (' + matchedAg.length + ')', 'bi-calendar-event', matchedAg.map(function (a) {
        return '<a href="#agenda" class="portal-card portal-card-hover p-3 text-decoration-none text-dark d-flex justify-content-between align-items-center gap-2"><strong>' + escapeHtml(a.title) + '</strong><span class="small text-muted text-nowrap">' + escapeHtml(formatDateId(a.start_date)) + '</span></a>';
      }).join('')) : '') +
      (matchedAch.length ? sectionBlock('Prestasi (' + matchedAch.length + ')', 'bi-trophy', matchedAch.map(function (a) {
        return '<a href="#prestasi" class="portal-card portal-card-hover p-3 text-decoration-none text-dark"><strong>' + escapeHtml(a.title) + '</strong> — <span class="text-muted">' + escapeHtml(a.student_or_team || '') + ' (' + escapeHtml(a.year || '') + ')</span></a>';
      }).join('')) : '') +
      (matchedDocs.length ? sectionBlock('Dokumen Download (' + matchedDocs.length + ')', 'bi-file-earmark-arrow-down', matchedDocs.map(function (d) {
        const link = sanitizeUrl(d.file_url);
        return '<a href="' + escapeHtml(link || '#download') + '"' + (link ? ' target="_blank" rel="noopener noreferrer"' : '') + ' class="portal-card portal-card-hover p-3 text-decoration-none text-dark d-flex justify-content-between align-items-center gap-2"><strong>' + escapeHtml(d.title) + '</strong><span class="small text-muted">' + escapeHtml(d.category || 'Dokumen') + '</span></a>';
      }).join('')) : '') +
      (!totalFound ? emptyBox('Tidak ada hasil yang cocok dengan kata kunci tersebut.') : '') + '</div>';
  }

  return pageHeading('Halaman', 'Halaman tidak ditemukan', '') + '<div class="container py-5"><a href="#beranda" class="btn btn-brand btn-sm rounded-pill px-4">Kembali ke Beranda</a></div>';
}

function bindClientFilter(searchId, catId, containerId, emptyId) {
  const searchEl = document.getElementById(searchId);
  const catEl = document.getElementById(catId);
  const container = document.getElementById(containerId);
  const emptyEl = document.getElementById(emptyId);
  if (!container) return;
  const apply = function () {
    const q = (searchEl ? searchEl.value : '').trim().toLowerCase();
    const cat = catEl ? catEl.value : '';
    let visible = 0;
    container.querySelectorAll('[data-filter-item]').forEach(function (el) {
      const txt = el.getAttribute('data-filter-text') || '';
      const itemCat = el.getAttribute('data-filter-cat') || '';
      const ok = (!q || txt.includes(q)) && (!cat || itemCat === cat);
      el.classList.toggle('d-none', !ok);
      if (ok) visible++;
    });
    if (emptyEl) emptyEl.classList.toggle('d-none', visible > 0);
  };
  searchEl?.addEventListener('input', apply);
  catEl?.addEventListener('change', apply);
}

export function bindPublicPageEvents(page, data) {
  if ((!page || page === 'beranda') && window.bootstrap) {
    const carouselEl = document.getElementById('heroPortalCarousel');
    if (carouselEl) {
      window.bootstrap.Carousel.getOrCreateInstance(carouselEl, { interval: 6500, ride: 'carousel' });
    }
  }

  if ((page === 'statistik-siswa' || page === 'rombel') && window.Chart) {
    const canvas = document.getElementById('chartStudentPublic');
    if (canvas) {
      const palette = ['#1d4ed8', '#312e81', '#0d9488', '#10b981', '#f59e0b', '#0284c7'];
      const barColors = data.classes.length
        ? data.classes.map(function (_, i) { return palette[i % palette.length]; })
        : ['#1d4ed8'];
      new window.Chart(canvas, {
        type: 'bar',
        data: {
          labels: data.classes.length ? data.classes.map(function (c) { return c.name; }) : ['Belum Ada Data'],
          datasets: [{ label: 'Jumlah Siswa', data: data.classes.length ? data.classes.map(function (c) { return Number(c.student_count) || 0; }) : [0], backgroundColor: barColors, borderRadius: 8 }],
        },
        options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } } },
      });
    }
  }

  if (page === 'berita') {
    bindClientFilter('pubNewsSearch', 'pubNewsCatFilter', 'pubNewsGrid', 'pubNewsEmpty');
    document.getElementById('btnCopyArticleLink')?.addEventListener('click', async function (e) {
      const url = e.currentTarget.getAttribute('data-share-url') || location.href;
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(url);
        } else {
          const tmp = document.createElement('textarea');
          tmp.value = url;
          document.body.appendChild(tmp);
          tmp.select();
          document.execCommand('copy');
          tmp.remove();
        }
        showToast('Tautan berita berhasil disalin!', 'success');
      } catch (err) {
        showToast('Tidak dapat menyalin tautan otomatis.', 'warning');
      }
    });
  }
  if (page === 'pengumuman') bindClientFilter('pubAnnSearch', 'pubAnnCatFilter', 'pubAnnList', 'pubAnnEmpty');
  if (page === 'prestasi') bindClientFilter('pubAchSearch', 'pubAchCatFilter', 'pubAchGrid', 'pubAchEmpty');
  if (page === 'download') bindClientFilter('pubDocSearch', 'pubDocCatFilter', 'pubDocList', 'pubDocEmpty');

  if (!page || page === 'beranda' || page === 'galeri-foto' || page === 'guru-tendik') {
    document.querySelectorAll('[data-lightbox]').forEach(function (img) {
      img.addEventListener('click', function () {
        const modalImg = document.getElementById('lightboxImg');
        const modalTitle = document.getElementById('lightboxTitle');
        if (modalImg) modalImg.src = img.getAttribute('data-lightbox');
        if (modalTitle) modalTitle.textContent = img.getAttribute('data-title') || '';
        const modalEl = document.getElementById('lightboxModal');
        if (modalEl && window.bootstrap) new window.bootstrap.Modal(modalEl).show();
      });
    });
  }

  if (page === 'ppdb') {
    const form = document.getElementById('ppdbPublicForm');
    if (form) {
      form.addEventListener('submit', async function (e) {
        e.preventDefault();
        const fd = new FormData(form);
        const docFile = fd.get('docFile');
        const files = docFile && docFile.size > 0 ? [{ docType: 'Dokumen Persyaratan', file: docFile }] : [];
        try {
          const res = await submitPpdbApplication({
            periodId: data.ppdbPeriod.id,
            fullName: fd.get('fullName'),
            nisn: fd.get('nisn'),
            gender: fd.get('gender'),
            originSchool: fd.get('originSchool'),
            track: fd.get('track'),
            averageScore: fd.get('averageScore'),
            parentName: fd.get('parentName'),
            phone: fd.get('phone'),
            address: fd.get('address'),
          }, files);
          const box = document.getElementById('ppdbSuccessBox');
          if (box) {
            box.classList.remove('d-none');
            box.innerHTML = '<strong>Pendaftaran Berhasil!</strong><br>Nomor Pendaftaran: <code>' + escapeHtml(res.registrationNumber) + '</code><br>PIN Cek Status: <code>' + escapeHtml(res.pin) + '</code><br><small class="text-muted">Simpan Nomor &amp; PIN ini untuk mengecek status seleksi di tab Cek Status PPDB.</small><br><button type="button" class="btn btn-sm btn-outline-success mt-2" onclick="window.print()">Cetak Bukti Pendaftaran</button>';
          }
          const warnBox = document.getElementById('ppdbUploadWarnBox');
          if (warnBox) {
            if (res.uploadWarnings && res.uploadWarnings.length) {
              warnBox.classList.remove('d-none');
              warnBox.innerHTML = '<strong>Catatan Unggah Berkas:</strong> Pendaftaran tersimpan, namun sebagian berkas gagal diunggah (' + escapeHtml(res.uploadWarnings.join('; ')) + '). Anda dapat menghubungi panitia PPDB.';
            } else {
              warnBox.classList.add('d-none');
            }
          }
          form.reset();
          showToast('Pendaftaran PPDB berhasil dikirim!', 'success');
        } catch (err) {
          showToast('Gagal mendaftar: ' + err.message, 'danger');
        }
      });
    }

    const statusForm = document.getElementById('ppdbStatusCheckForm');
    if (statusForm) {
      statusForm.addEventListener('submit', async function (e) {
        e.preventDefault();
        const fd = new FormData(statusForm);
        const box = document.getElementById('ppdbStatusResultBox');
        if (!box) return;
        box.classList.remove('d-none');
        box.innerHTML = '<div class="alert alert-light border small mb-0">Memeriksa status pendaftaran...</div>';
        try {
          const result = await checkPpdbStatus(fd.get('regNo'), fd.get('pin'));
          if (!result) {
            box.innerHTML = '<div class="alert alert-warning rounded-3 small mb-0"><strong>Data tidak ditemukan.</strong> Periksa kembali Nomor Pendaftaran dan 6 digit PIN Anda.</div>';
            return;
          }
          const st = String(result.status || 'Menunggu verifikasi');
          const tone = st === 'Lulus seleksi' || st === 'Daftar ulang' ? 'success' : st === 'Tidak lulus' ? 'danger' : st === 'Perlu perbaikan dokumen' ? 'warning' : 'primary';
          box.innerHTML = '<div class="border rounded-4 p-4 bg-light-subtle">' +
            '<div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">' +
            '<div><div class="small text-muted">Nomor Pendaftaran</div><div class="fw-bold font-monospace">' + escapeHtml(result.registration_number) + '</div></div>' +
            '<span class="badge bg-' + tone + ' rounded-pill px-3 py-2">' + escapeHtml(st) + '</span></div>' +
            '<div class="row g-2 small">' +
            '<div class="col-sm-6"><span class="text-muted d-block">Nama Pendaftar</span><strong>' + escapeHtml(result.full_name) + '</strong></div>' +
            '<div class="col-sm-6"><span class="text-muted d-block">Asal Sekolah</span><strong>' + escapeHtml(result.origin_school || '-') + '</strong></div>' +
            '<div class="col-sm-6"><span class="text-muted d-block">Jalur</span><strong>' + escapeHtml(result.track || '-') + '</strong></div>' +
            '<div class="col-sm-6"><span class="text-muted d-block">Diperbarui</span><strong>' + escapeHtml(formatDateId(result.updated_at)) + '</strong></div>' +
            (result.verification_note ? '<div class="col-12 mt-2"><div class="alert alert-info py-2 px-3 small mb-0"><strong>Catatan Panitia:</strong> ' + escapeHtml(result.verification_note) + '</div></div>' : '') +
            '</div></div>';
        } catch (err) {
          if (isMissingSchemaError(err)) {
            box.innerHTML = '<div class="alert alert-warning rounded-3 small mb-0"><strong>Fitur Cek Status belum diaktifkan di database.</strong> Admin perlu menjalankan file <code>supabase/upgrade_features_v2.sql</code> di Supabase SQL Editor.</div>';
          } else {
            box.innerHTML = '<div class="alert alert-danger rounded-3 small mb-0">Gagal memeriksa status: ' + escapeHtml(err.message) + '</div>';
          }
        }
      });
    }
  }

  if (page === 'kontak') {
    const cForm = document.getElementById('contactMessageForm');
    if (cForm) {
      cForm.addEventListener('submit', async function (e) {
        e.preventDefault();
        const fd = new FormData(cForm);
        const btn = cForm.querySelector('button[type="submit"]');
        if (btn) btn.disabled = true;
        try {
          const { error } = await supabase.from('contact_messages').insert({
            school_id: SUPABASE_CONFIG.SCHOOL_ID,
            sender_name: String(fd.get('senderName') || '').trim(),
            sender_contact: String(fd.get('senderContact') || '').trim(),
            subject: String(fd.get('subject') || 'Pertanyaan Umum').trim(),
            message: String(fd.get('message') || '').trim(),
          });
          if (error) throw error;
          const okBox = document.getElementById('contactSuccessBox');
          if (okBox) {
            okBox.classList.remove('d-none');
            okBox.textContent = 'Terima kasih! Pesan Anda telah dikirim dan akan segera ditinjau oleh admin sekolah.';
          }
          cForm.reset();
          showToast('Pesan berhasil dikirim!', 'success');
        } catch (err) {
          if (isMissingSchemaError(err)) {
            showToast('Form pesan belum aktif di database. Jalankan supabase/upgrade_features_v2.sql di Supabase.', 'warning');
          } else {
            showToast('Gagal mengirim pesan: ' + err.message, 'danger');
          }
        } finally {
          if (btn) btn.disabled = false;
        }
      });
    }
  }
}
