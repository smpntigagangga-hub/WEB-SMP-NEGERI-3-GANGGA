import { supabase } from './supabaseClient.js';
import { SUPABASE_CONFIG } from './config.js';
import { escapeHtml, sanitizeUrl, formatDateId, extractYoutubeId, DEFAULT_MENUS, showToast } from './uiHelpers.js';
import { submitPpdbApplication } from './ppdb.js';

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
    documents, ppdbPeriods, ppdbResults, pages,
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
  ]);

  const school = schools[0] || {
    id: sid,
    name: 'SMA Negeri 1 Nusantara',
    level: 'SMA',
    npsn: '20219876',
    accreditation: 'A (Unggul)',
    tagline: 'Unggul dalam Prestasi, Berkarakter Pancasila, dan Berwawasan Global',
    primary_color: '#1d4ed8',
    accent_color: '#38bdf8',
    dark_color: '#0f172a',
    address: 'Jl. Pendidikan Raya No. 45, Indonesia',
    phone: '(022) 720-4589',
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
  };
}

export function splitDesktopMenus(menus, maxVisible) {
  const top = (menus || []).filter(function (m) { return !m.parent_id; });
  return { primary: top.slice(0, maxVisible || 8), overflow: top.slice(maxVisible || 8) };
}

function pageHeading(kicker, title, subtitle) {
  return '<section class="bg-white border-bottom py-4 py-lg-5">' +
    '<div class="container">' +
    '<div class="text-uppercase fw-bold small" style="color:var(--primary);letter-spacing:.06em">' + escapeHtml(kicker) + '</div>' +
    '<h1 class="h2 fw-bold mt-1 mb-2">' + escapeHtml(title) + '</h1>' +
    (subtitle ? '<p class="text-muted mb-0">' + escapeHtml(subtitle) + '</p>' : '') +
    '</div></section>';
}

function emptyBox(text) {
  return '<div class="card border-0 shadow-sm p-4 text-center text-muted small">' + escapeHtml(text) + '</div>';
}

export function renderPublicPage(page, data, param, onReload) {
  const s = data.school;
  const p = data.profile || {};
  const totalStudents = data.classes.reduce(function (sum, c) { return sum + (Number(c.student_count) || 0); }, 0);
  const totalGuruTendik = data.teachers.length + data.staff.length;

  // BERANDA
  if (!page || page === 'beranda') {
    const hero = data.sliders[0] || {
      title: s.tagline || ('Selamat Datang di ' + s.name),
      subtitle: 'Portal resmi ' + s.name + ' (Jenjang ' + s.level + ' · Akreditasi ' + (s.accreditation || 'A') + ') untuk layanan informasi akademik, berita, prestasi, dan PPDB Online.',
      image_url: '',
      cta_label: 'Daftar PPDB Online',
      cta_target: 'ppdb',
    };
    const heroImg = sanitizeUrl(hero.image_url);
    const heroBg = heroImg
      ? 'background-image:linear-gradient(90deg,rgba(15,23,42,.88),rgba(15,23,42,.55)),url(' + heroImg + ');background-size:cover;background-position:center;'
      : 'background:linear-gradient(135deg,#0f172a 0%,var(--primary) 65%,#0ea5e9 100%);';

    const newsCards = data.news.slice(0, 4).map(function (n) {
      const thumb = sanitizeUrl(n.thumbnail_url);
      return '<div class="col-md-6 col-lg-3"><article class="card h-100 border-0 shadow-sm overflow-hidden">' +
        (thumb ? '<img src="' + escapeHtml(thumb) + '" class="card-img-top" style="height:160px;object-fit:cover" alt="' + escapeHtml(n.title) + '">' : '<div class="d-flex align-items-center justify-content-center text-white" style="height:130px;background:linear-gradient(135deg,#1e3a8a,var(--primary))"><i class="bi bi-newspaper fs-1 opacity-75"></i></div>') +
        '<div class="card-body d-flex flex-column"><div class="small text-muted mb-1">' + escapeHtml(formatDateId(n.published_at)) + '</div>' +
        '<h3 class="h6 fw-bold mb-2">' + escapeHtml(n.title) + '</h3>' +
        '<p class="small text-muted flex-grow-1 mb-2">' + escapeHtml((n.excerpt || n.content || '').slice(0, 95)) + '...</p>' +
        '<a href="#berita/' + escapeHtml(n.slug || n.id) + '" class="small fw-semibold text-decoration-none" style="color:var(--primary)">Baca selengkapnya <i class="bi bi-arrow-right"></i></a>' +
        '</div></article></div>';
    }).join('');

    const annItems = data.announcements.slice(0, 4).map(function (a) {
      return '<div class="list-group-item border-0 border-bottom px-0 py-3">' +
        '<div class="small fw-semibold" style="color:var(--primary)">' + escapeHtml(a.category || 'Umum') + ' · ' + escapeHtml(formatDateId(a.published_at)) + '</div>' +
        '<div class="fw-bold mt-1">' + escapeHtml(a.title) + '</div>' +
        '<p class="small text-muted mb-0 mt-1">' + escapeHtml((a.content || '').slice(0, 140)) + '</p></div>';
    }).join('');

    const agendaItems = data.agendas.slice(0, 4).map(function (ag) {
      return '<div class="d-flex gap-3 py-2 border-bottom">' +
        '<div class="rounded-3 text-center px-2 py-1 flex-shrink-0" style="background:#eff6ff;color:var(--primary);min-width:54px">' +
        '<div class="fw-bold fs-5 lh-1">' + escapeHtml(String(ag.start_date || '').slice(8, 10) || '--') + '</div>' +
        '<div class="small" style="font-size:10px">' + escapeHtml(String(ag.start_date || '').slice(0, 7)) + '</div></div>' +
        '<div><div class="fw-semibold small">' + escapeHtml(ag.title) + '</div>' +
        '<div class="text-muted" style="font-size:12px"><i class="bi bi-geo-alt me-1"></i>' + escapeHtml(ag.location || 'Kampus Sekolah') + '</div></div></div>';
    }).join('');

    const achItems = data.achievements.slice(0, 4).map(function (ac) {
      return '<div class="col-md-6 col-lg-3"><div class="card h-100 border-0 shadow-sm p-3">' +
        '<div class="d-flex justify-content-between small mb-2"><span class="fw-semibold" style="color:var(--primary)">' + escapeHtml(ac.level || 'Nasional') + '</span><span class="text-muted">' + escapeHtml(ac.year) + '</span></div>' +
        '<div class="fw-bold small mb-1">' + escapeHtml(ac.title) + '</div>' +
        '<div class="text-muted small mb-2">' + escapeHtml(ac.student_or_team) + '</div>' +
        '<div class="mt-auto small fw-semibold text-success"><i class="bi bi-trophy me-1"></i>' + escapeHtml(ac.rank_label || 'Juara') + '</div></div></div>';
    }).join('');

    const galleryItems = data.galleries.filter(function (g) { return g.media_type !== 'video'; }).slice(0, 4).map(function (g) {
      const img = sanitizeUrl(g.cover_url);
      return '<div class="col-6 col-lg-3"><div class="card border-0 shadow-sm overflow-hidden h-100">' +
        (img ? '<img src="' + escapeHtml(img) + '" style="height:150px;object-fit:cover" alt="' + escapeHtml(g.title) + '">' : '<div class="d-flex align-items-center justify-content-center bg-light text-secondary" style="height:150px"><i class="bi bi-image fs-2"></i></div>') +
        '<div class="p-2 small fw-semibold text-truncate">' + escapeHtml(g.title) + '</div></div></div>';
    }).join('');

    const mapSrc = sanitizeUrl(s.map_embed_url);

    return '<section class="text-white py-5 hero-section" style="' + heroBg + '">' +
      '<div class="container py-lg-5"><div class="col-lg-8">' +
      '<div class="small fw-semibold mb-2" style="color:var(--accent)">' + escapeHtml(s.name) + ' · Jenjang ' + escapeHtml(s.level) + ' · Akreditasi ' + escapeHtml(s.accreditation || 'A') + '</div>' +
      '<h1 class="display-5 fw-bold mb-3 lh-sm">' + escapeHtml(hero.title) + '</h1>' +
      '<p class="lead fs-6 text-white mb-4" style="opacity:.92">' + escapeHtml(hero.subtitle || '') + '</p>' +
      '<div class="d-flex flex-wrap gap-2">' +
      '<a href="#' + escapeHtml(hero.cta_target || 'ppdb') + '" class="btn btn-light fw-semibold px-4" style="color:var(--primary)">' + escapeHtml(hero.cta_label || 'Daftar PPDB Online') + ' <i class="bi bi-arrow-right ms-1"></i></a>' +
      '<a href="#profil" class="btn btn-outline-light fw-semibold px-4">Profil Sekolah</a>' +
      '</div></div></div></section>' +

      '<section class="bg-white border-bottom py-4"><div class="container"><div class="row g-3 text-center text-md-start">' +
      '<div class="col-6 col-md-3"><div class="h3 fw-bold mb-0 tabular-nums" style="color:var(--primary)">' + escapeHtml(totalStudents) + '</div><div class="small fw-semibold">Peserta Didik</div></div>' +
      '<div class="col-6 col-md-3"><div class="h3 fw-bold mb-0 tabular-nums" style="color:var(--primary)">' + escapeHtml(totalGuruTendik) + '</div><div class="small fw-semibold">Guru &amp; Tendik</div></div>' +
      '<div class="col-6 col-md-3"><div class="h3 fw-bold mb-0 tabular-nums" style="color:var(--primary)">' + escapeHtml(data.classes.length) + '</div><div class="small fw-semibold">Rombongan Belajar</div></div>' +
      '<div class="col-6 col-md-3"><div class="h3 fw-bold mb-0 tabular-nums" style="color:var(--primary)">' + escapeHtml(data.achievements.length) + '</div><div class="small fw-semibold">Prestasi Tercatat</div></div>' +
      '</div></div></section>' +

      '<section class="py-5"><div class="container"><div class="card border-0 shadow-sm p-4 p-lg-5"><div class="row align-items-center g-4">' +
      '<div class="col-md-4 col-lg-3 text-center">' +
      (sanitizeUrl(s.principal_photo_url) ? '<img src="' + escapeHtml(sanitizeUrl(s.principal_photo_url)) + '" class="rounded-4 w-100" style="max-height:260px;object-fit:cover" alt="Kepala Sekolah">' : '<div class="rounded-4 d-flex align-items-center justify-content-center mx-auto border" style="width:150px;height:150px;background:#eff6ff;color:var(--primary)"><i class="bi bi-person-fill display-3"></i></div>') +
      '<div class="fw-bold mt-3">' + escapeHtml(s.principal_name || 'Kepala Sekolah') + '</div>' +
      '<div class="small text-muted">Kepala ' + escapeHtml(s.name) + '</div></div>' +
      '<div class="col-md-8 col-lg-9"><div class="small fw-bold text-uppercase mb-1" style="color:var(--primary)">Sambutan Kepala Sekolah</div>' +
      '<h2 class="h4 fw-bold mb-3">Mewujudkan Pendidikan Berkualitas &amp; Berkarakter</h2>' +
      '<p class="text-muted lh-lg mb-3">' + escapeHtml(s.principal_greeting || p.overview || 'Selamat datang di portal resmi sekolah kami.') + '</p>' +
      '<div class="d-flex flex-wrap gap-2"><a href="#profil" class="btn btn-sm btn-primary">Profil Lengkap</a><a href="#visi-misi" class="btn btn-sm btn-outline-secondary">Visi &amp; Misi</a></div>' +
      '</div></div></div></div></section>' +

      '<section class="py-5 bg-white border-top border-bottom"><div class="container">' +
      '<div class="d-flex justify-content-between align-items-end mb-4"><div><div class="small fw-bold text-uppercase" style="color:var(--primary)">Warta Sekolah</div><h2 class="h4 fw-bold mb-0">Berita Terbaru</h2></div><a href="#berita" class="small fw-semibold text-decoration-none">Lihat semua</a></div>' +
      (newsCards ? '<div class="row g-4">' + newsCards + '</div>' : emptyBox('Belum ada berita diterbitkan. Tambahkan lewat Dashboard Admin → Berita Sekolah.')) +
      '</div></section>' +

      '<section class="py-5"><div class="container"><div class="row g-4">' +
      '<div class="col-lg-7"><div class="card border-0 shadow-sm p-4 h-100"><div class="d-flex justify-content-between align-items-center mb-3"><h2 class="h5 fw-bold mb-0">Pengumuman Resmi</h2><a href="#pengumuman" class="small text-decoration-none">Semua</a></div>' +
      (annItems ? '<div class="list-group list-group-flush">' + annItems + '</div>' : emptyBox('Belum ada pengumuman.')) +
      '</div></div>' +
      '<div class="col-lg-5"><div class="card border-0 shadow-sm p-4 h-100"><div class="d-flex justify-content-between align-items-center mb-3"><h2 class="h5 fw-bold mb-0">Agenda Kegiatan</h2><a href="#agenda" class="small text-decoration-none">Semua</a></div>' +
      (agendaItems || emptyBox('Belum ada agenda terjadwal.')) +
      '</div></div></div></div></section>' +

      (achItems ? '<section class="py-5 bg-white border-top border-bottom"><div class="container"><div class="d-flex justify-content-between align-items-end mb-4"><h2 class="h4 fw-bold mb-0">Prestasi Sekolah &amp; Siswa</h2><a href="#prestasi" class="small text-decoration-none">Semua prestasi</a></div><div class="row g-4">' + achItems + '</div></div></section>' : '') +

      (galleryItems ? '<section class="py-5"><div class="container"><div class="d-flex justify-content-between align-items-end mb-4"><h2 class="h4 fw-bold mb-0">Galeri Kegiatan</h2><a href="#galeri-foto" class="small text-decoration-none">Buka galeri</a></div><div class="row g-3">' + galleryItems + '</div></div></section>' : '') +

      '<section class="py-5 bg-white border-top"><div class="container"><div class="row g-4 align-items-stretch">' +
      '<div class="col-lg-7"><div class="rounded-4 p-4 p-lg-5 text-white h-100 d-flex flex-column justify-content-between" style="background:linear-gradient(135deg,#0f172a,var(--primary))">' +
      '<div><div class="small fw-semibold mb-1" style="color:var(--accent)">Penerimaan Peserta Didik Baru</div>' +
      '<h2 class="h3 fw-bold mb-2">' + escapeHtml(data.ppdbPeriod ? data.ppdbPeriod.title : 'PPDB Online') + '</h2>' +
      '<p class="text-white-50 mb-4">Daftarkan calon peserta didik secara daring, unggah dokumen persyaratan dengan aman, dan pantau hasil seleksi secara transparan.</p></div>' +
      '<div><a href="#ppdb" class="btn btn-light fw-semibold px-4" style="color:var(--primary)">Buka Halaman PPDB Online</a></div></div></div>' +
      '<div class="col-lg-5"><div class="card border-0 shadow-sm h-100 overflow-hidden">' +
      (mapSrc ? '<iframe src="' + escapeHtml(mapSrc) + '" style="width:100%;height:210px;border:0" loading="lazy" title="Peta Lokasi Sekolah"></iframe>' : '<div class="p-4 bg-light text-center text-muted" style="height:180px;display:flex;align-items:center;justify-content:center"><div><i class="bi bi-geo-alt fs-1" style="color:var(--primary)"></i><div class="small mt-1">Peta lokasi dapat diisi di Admin → Identitas Sekolah</div></div></div>') +
      '<div class="p-3 small"><div class="fw-bold">Lokasi Sekolah</div><div class="text-muted">' + escapeHtml(s.address || '-') + '</div><div class="mt-2"><a href="#kontak" class="fw-semibold text-decoration-none">Hubungi Kami →</a></div></div>' +
      '</div></div></div></div></section>';
  }

  // PROFIL / SEJARAH / VISI MISI / STRUKTUR / KEPSEK / AKADEMIK
  if (page === 'profil' || page === 'sejarah' || page === 'visi-misi' || page === 'struktur' || page === 'kepsek' || page === 'akademik') {
    const missions = Array.isArray(p.mission) ? p.mission : [];
    return pageHeading('Profil Institusi', {
      profil: 'Profil Sekolah', sejarah: 'Sejarah Sekolah', 'visi-misi': 'Visi dan Misi',
      struktur: 'Struktur Organisasi', kepsek: 'Profil Kepala Sekolah', akademik: 'Program Akademik',
    }[page], s.name + ' · Jenjang ' + s.level + ' · NPSN ' + s.npsn) +
    '<div class="container py-5"><div class="row g-4"><div class="col-lg-8">' +
    '<div class="card border-0 shadow-sm p-4 space-y-3">' +
    (page === 'sejarah' ? '<h2 class="h5 fw-bold">Perjalanan &amp; Sejarah</h2><p class="text-muted lh-lg">' + escapeHtml(p.history || 'Perbarui sejarah sekolah melalui Dashboard Admin → Profil Sekolah.') + '</p>' : '') +
    (page === 'visi-misi' ? '<h2 class="h5 fw-bold">Visi</h2><p class="fs-6 fw-semibold" style="color:var(--primary)">' + escapeHtml(p.vision || 'Terwujudnya peserta didik berkarakter dan berprestasi.') + '</p><h2 class="h5 fw-bold mt-4">Misi</h2><ol class="text-muted lh-lg">' + (missions.length ? missions.map(function (m) { return '<li>' + escapeHtml(m) + '</li>'; }).join('') : '<li>Tambahkan poin misi melalui Dashboard Admin → Profil Sekolah.</li>') + '</ol>' : '') +
    (page === 'kepsek' ? (function () {
      const pp = p.principal_profile || {};
      const ppImg = sanitizeUrl(s.principal_photo_url);
      return (ppImg ? '<img src="' + escapeHtml(ppImg) + '" class="img-fluid rounded-4 mb-3 border" style="max-height:280px;object-fit:cover" alt="' + escapeHtml(s.principal_name || 'Kepala Sekolah') + '">' : '') +
        '<h2 class="h5 fw-bold">' + escapeHtml(s.principal_name || 'Kepala Sekolah') + '</h2>' +
        '<p class="small text-muted">NIP: ' + escapeHtml(s.principal_nip || '-') + '</p>' +
        '<p class="text-muted lh-lg">' + escapeHtml(s.principal_greeting || '-') + '</p>' +
        '<hr class="my-3"><div class="small text-muted d-grid gap-2">' +
        '<div><strong class="text-dark">Riwayat Pendidikan:</strong> ' + escapeHtml(pp.education || '-') + '</div>' +
        '<div><strong class="text-dark">Pengalaman:</strong> ' + escapeHtml(pp.career_summary || pp.careerSummary || '-') + '</div>' +
        '<div><strong class="text-dark">Motto Kepemimpinan:</strong> ' + (pp.motto ? '“' + escapeHtml(pp.motto) + '”' : '-') + '</div></div>';
    })() : '') +
    (page === 'akademik' ? '<h2 class="h5 fw-bold">Program Pembelajaran</h2><p class="text-muted lh-lg">' + escapeHtml(p.academic_program || 'Kurikulum Merdeka & penguatan karakter.') + '</p><p class="text-muted lh-lg">' + escapeHtml(p.curriculum_summary || '') + '</p>' : '') +
    (page === 'struktur' ? '<h2 class="h5 fw-bold">Struktur Organisasi</h2>' + (Array.isArray(p.organization_structure) && p.organization_structure.length ? '<div class="list-group">' + p.organization_structure.map(function (o) { return '<div class="list-group-item"><strong>' + escapeHtml(o.role || o.jabatan) + '</strong> — ' + escapeHtml(o.name || o.nama) + '</div>'; }).join('') + '</div>' : emptyBox('Data struktur organisasi dapat ditambahkan di Admin → Profil Sekolah.')) : '') +
    (page === 'profil' ? '<h2 class="h5 fw-bold">Tentang ' + escapeHtml(s.name) + '</h2><p class="text-muted lh-lg">' + escapeHtml(p.overview || s.tagline || '-') + '</p><hr><h3 class="h6 fw-bold">Visi</h3><p class="text-muted">' + escapeHtml(p.vision || '-') + '</p>' : '') +
    '</div></div><div class="col-lg-4"><div class="card border-0 shadow-sm p-4"><h3 class="h6 fw-bold mb-3">Identitas Resmi</h3>' +
    '<div class="small mb-2"><span class="text-muted d-block">NPSN</span><strong>' + escapeHtml(s.npsn) + '</strong></div>' +
    '<div class="small mb-2"><span class="text-muted d-block">Jenjang</span><strong>' + escapeHtml(s.level) + '</strong></div>' +
    '<div class="small mb-2"><span class="text-muted d-block">Akreditasi</span><strong>' + escapeHtml(s.accreditation || '-') + '</strong></div>' +
    '<div class="small mb-2"><span class="text-muted d-block">Email</span><strong>' + escapeHtml(s.email || '-') + '</strong></div>' +
    '<div class="small"><span class="text-muted d-block">Telepon</span><strong>' + escapeHtml(s.phone || '-') + '</strong></div>' +
    '</div></div></div></div>';
  }

  // BERITA & DETAIL
  if (page === 'berita') {
    if (param) {
      const article = data.news.find(function (n) { return String(n.slug) === param || String(n.id) === param; });
      if (!article) return pageHeading('Berita', 'Artikel tidak ditemukan', '') + '<div class="container py-5"><a href="#berita" class="btn btn-primary btn-sm">Kembali ke Daftar Berita</a></div>';
      const thumb = sanitizeUrl(article.thumbnail_url);
      return pageHeading('Berita Sekolah', article.title, formatDateId(article.published_at)) +
        '<div class="container py-5"><div class="col-lg-9 mx-auto card border-0 shadow-sm p-4 p-lg-5">' +
        (thumb ? '<img src="' + escapeHtml(thumb) + '" class="img-fluid rounded-3 mb-4" alt="' + escapeHtml(article.title) + '">' : '') +
        '<div class="lh-lg" style="white-space:pre-line">' + escapeHtml(article.content) + '</div>' +
        '<div class="mt-4 pt-3 border-top"><a href="#berita" class="btn btn-outline-primary btn-sm"><i class="bi bi-arrow-left me-1"></i>Kembali ke Berita</a></div></div></div>';
    }
    return pageHeading('Warta Sekolah', 'Berita & Artikel', 'Informasi kegiatan dan capaian terbaru ' + s.name) +
      '<div class="container py-5"><div class="row g-4">' +
      (data.news.length ? data.news.map(function (n) {
        const thumb = sanitizeUrl(n.thumbnail_url);
        return '<div class="col-md-6 col-lg-4"><article class="card h-100 border-0 shadow-sm overflow-hidden">' +
          (thumb ? '<img src="' + escapeHtml(thumb) + '" style="height:180px;object-fit:cover" alt="' + escapeHtml(n.title) + '">' : '') +
          '<div class="card-body d-flex flex-column"><div class="small text-muted mb-1">' + escapeHtml(formatDateId(n.published_at)) + '</div>' +
          '<h3 class="h6 fw-bold">' + escapeHtml(n.title) + '</h3>' +
          '<p class="small text-muted flex-grow-1">' + escapeHtml((n.excerpt || n.content || '').slice(0, 120)) + '</p>' +
          '<a href="#berita/' + escapeHtml(n.slug || n.id) + '" class="small fw-semibold text-decoration-none">Baca Selengkapnya →</a></div></article></div>';
      }).join('') : '<div class="col-12">' + emptyBox('Belum ada berita diterbitkan.') + '</div>') +
      '</div></div>';
  }

  // PENGUMUMAN
  if (page === 'pengumuman') {
    return pageHeading('Informasi Resmi', 'Pengumuman Sekolah', 'Edaran dan pemberitahuan penting untuk siswa, orang tua, dan guru.') +
      '<div class="container py-5"><div class="d-grid gap-3">' +
      (data.announcements.length ? data.announcements.map(function (a) {
        return '<div class="card border-0 shadow-sm p-4"><div class="small fw-semibold" style="color:var(--primary)">' + escapeHtml(a.category || 'Umum') + ' · ' + escapeHtml(formatDateId(a.published_at)) + '</div>' +
          '<h2 class="h5 fw-bold mt-1">' + escapeHtml(a.title) + '</h2><p class="text-muted mb-0">' + escapeHtml(a.content) + '</p></div>';
      }).join('') : emptyBox('Belum ada pengumuman.')) + '</div></div>';
  }

  // AGENDA
  if (page === 'agenda' || page === 'kalender') {
    return pageHeading('Kalender Pendidikan', 'Agenda Kegiatan', 'Jadwal kegiatan akademik dan kesiswaan ' + s.name) +
      '<div class="container py-5"><div class="row g-3">' +
      (data.agendas.length ? data.agendas.map(function (a) {
        return '<div class="col-md-6"><div class="card border-0 shadow-sm p-4 h-100"><div class="small fw-semibold" style="color:var(--primary)">' + escapeHtml(a.agenda_type || 'Kegiatan') + '</div>' +
          '<h3 class="h6 fw-bold mt-1">' + escapeHtml(a.title) + '</h3>' +
          '<div class="small text-muted mb-2"><i class="bi bi-calendar3 me-1"></i>' + escapeHtml(formatDateId(a.start_date)) + ' s.d. ' + escapeHtml(formatDateId(a.end_date)) + '</div>' +
          '<div class="small text-muted"><i class="bi bi-geo-alt me-1"></i>' + escapeHtml(a.location || '-') + '</div>' +
          (a.description ? '<p class="small mt-2 mb-0">' + escapeHtml(a.description) + '</p>' : '') + '</div></div>';
      }).join('') : '<div class="col-12">' + emptyBox('Belum ada agenda terdaftar.') + '</div>') + '</div></div>';
  }

  // GURU & TENDIK
  if (page === 'guru-tendik') {
    return pageHeading('Sumber Daya Pendidik', 'Guru & Tenaga Kependidikan', 'Direktori pendidik dan tenaga kependidikan ' + s.name) +
      '<div class="container py-5"><h2 class="h5 fw-bold mb-3">Tenaga Pendidik (Guru)</h2>' +
      (data.teachers.length ? '<div class="table-responsive bg-white rounded-3 shadow-sm mb-5"><table class="table table-hover mb-0 small"><thead class="table-light"><tr><th>Nama</th><th>NIP / NUPTK</th><th>Mata Pelajaran</th><th>Status</th></tr></thead><tbody>' +
      data.teachers.map(function (t) { return '<tr><td class="fw-semibold">' + escapeHtml(t.name) + '</td><td>' + escapeHtml(t.nip || t.nuptk || '-') + '</td><td>' + escapeHtml(t.subject) + '</td><td>' + escapeHtml(t.employment_status || '-') + '</td></tr>'; }).join('') +
      '</tbody></table></div>' : emptyBox('Belum ada data guru.')) +
      '<h2 class="h5 fw-bold mb-3 mt-4">Tenaga Kependidikan</h2>' +
      (data.staff.length ? '<div class="table-responsive bg-white rounded-3 shadow-sm"><table class="table table-hover mb-0 small"><thead class="table-light"><tr><th>Nama</th><th>Jabatan</th><th>Unit</th><th>Status</th></tr></thead><tbody>' +
      data.staff.map(function (st) { return '<tr><td class="fw-semibold">' + escapeHtml(st.name) + '</td><td>' + escapeHtml(st.position) + '</td><td>' + escapeHtml(st.unit || '-') + '</td><td>' + escapeHtml(st.employment_status || '-') + '</td></tr>'; }).join('') +
      '</tbody></table></div>' : emptyBox('Belum ada data tenaga kependidikan.')) + '</div>';
  }

  // STATISTIK SISWA & ROMBEL
  if (page === 'statistik-siswa' || page === 'rombel') {
    return pageHeading('Data Akademik', 'Statistik Siswa & Rombongan Belajar', 'Rekap jumlah peserta didik per kelas') +
      '<div class="container py-5"><div class="row g-4"><div class="col-lg-6"><div class="card border-0 shadow-sm p-4"><h3 class="h6 fw-bold mb-3">Distribusi Siswa per Kelas</h3><div style="height:260px"><canvas id="chartStudentPublic"></canvas></div></div></div>' +
      '<div class="col-lg-6"><div class="card border-0 shadow-sm p-4"><h3 class="h6 fw-bold mb-3">Daftar Rombel (' + data.classes.length + ')</h3>' +
      (data.classes.length ? '<div class="table-responsive"><table class="table table-sm small mb-0"><thead class="table-light"><tr><th>Kelas</th><th>Wali Kelas</th><th>Siswa</th></tr></thead><tbody>' +
      data.classes.map(function (c) { return '<tr><td class="fw-semibold">' + escapeHtml(c.name) + '</td><td>' + escapeHtml(c.homeroom_teacher || '-') + '</td><td>' + escapeHtml(c.student_count) + '/' + escapeHtml(c.capacity) + '</td></tr>'; }).join('') +
      '</tbody></table></div>' : emptyBox('Belum ada data rombel. Tambahkan melalui Admin → Data Kelas.')) + '</div></div></div></div>';
  }

  // PRESTASI / EKSKUL / SARPRAS
  if (page === 'prestasi') {
    return pageHeading('Apresiasi', 'Prestasi Sekolah & Siswa', 'Capaian akademik dan non-akademik') +
      '<div class="container py-5"><div class="row g-4">' +
      (data.achievements.length ? data.achievements.map(function (a) {
        return '<div class="col-md-6 col-lg-4"><div class="card border-0 shadow-sm p-4 h-100"><div class="small fw-semibold" style="color:var(--primary)">' + escapeHtml(a.level) + ' · ' + escapeHtml(a.year) + '</div><h3 class="h6 fw-bold mt-1">' + escapeHtml(a.title) + '</h3><div class="small text-muted">' + escapeHtml(a.student_or_team) + '</div><div class="mt-2 small fw-semibold text-success">' + escapeHtml(a.rank_label || '') + '</div></div></div>';
      }).join('') : '<div class="col-12">' + emptyBox('Belum ada data prestasi.') + '</div>') + '</div></div>';
  }
  if (page === 'ekstrakurikuler') {
    return pageHeading('Pengembangan Minat', 'Ekstrakurikuler', 'Wadah bakat dan kepemimpinan siswa') +
      '<div class="container py-5"><div class="row g-4">' +
      (data.extracurriculars.length ? data.extracurriculars.map(function (e) {
        return '<div class="col-md-6 col-lg-4"><div class="card border-0 shadow-sm p-4 h-100"><h3 class="h6 fw-bold">' + escapeHtml(e.name) + '</h3><div class="small text-muted">Pembina: ' + escapeHtml(e.coach || '-') + '</div><div class="small text-muted">Jadwal: ' + escapeHtml(e.schedule || '-') + '</div><p class="small mt-2 mb-0">' + escapeHtml(e.description || '') + '</p></div></div>';
      }).join('') : '<div class="col-12">' + emptyBox('Belum ada data ekstrakurikuler.') + '</div>') + '</div></div>';
  }
  if (page === 'sarpras') {
    return pageHeading('Fasilitas', 'Sarana & Prasarana', 'Inventaris gedung, ruang kelas, dan laboratorium') +
      '<div class="container py-5">' +
      (data.facilities.length ? '<div class="table-responsive bg-white rounded-3 shadow-sm"><table class="table table-hover small mb-0"><thead class="table-light"><tr><th>Kode</th><th>Nama Fasilitas</th><th>Kategori</th><th>Jumlah</th><th>Kondisi</th></tr></thead><tbody>' +
      data.facilities.map(function (f) { return '<tr><td>' + escapeHtml(f.code) + '</td><td class="fw-semibold">' + escapeHtml(f.name) + '</td><td>' + escapeHtml(f.category || '-') + '</td><td>' + escapeHtml(f.quantity) + '</td><td>' + escapeHtml(f.condition || 'Baik') + '</td></tr>'; }).join('') +
      '</tbody></table></div>' : emptyBox('Belum ada data sarana & prasarana.')) + '</div>';
  }

  // GALERI FOTO & VIDEO
  if (page === 'galeri-foto') {
    const photos = data.galleries.filter(function (g) { return g.media_type !== 'video'; });
    return pageHeading('Dokumentasi', 'Galeri Foto', 'Momen kegiatan sekolah') +
      '<div class="container py-5"><div class="row g-4">' +
      (photos.length ? photos.map(function (g) {
        const img = sanitizeUrl(g.cover_url);
        return '<div class="col-6 col-md-4 col-lg-3"><div class="card border-0 shadow-sm overflow-hidden h-100">' +
          (img ? '<img src="' + escapeHtml(img) + '" style="height:180px;object-fit:cover;cursor:pointer" data-lightbox="' + escapeHtml(img) + '" data-title="' + escapeHtml(g.title) + '" alt="' + escapeHtml(g.title) + '">' : '<div class="p-5 bg-light text-center text-muted"><i class="bi bi-image fs-2"></i></div>') +
          '<div class="p-3"><div class="small fw-bold">' + escapeHtml(g.title) + '</div><div class="text-muted" style="font-size:11px">' + escapeHtml(formatDateId(g.event_date)) + '</div></div></div></div>';
      }).join('') : '<div class="col-12">' + emptyBox('Belum ada album foto.') + '</div>') + '</div></div>';
  }
  if (page === 'galeri-video') {
    const videos = data.galleries.filter(function (g) { return g.media_type === 'video' || g.youtube_url; });
    return pageHeading('Dokumentasi Video', 'Galeri Video', 'Dokumentasi video YouTube resmi sekolah') +
      '<div class="container py-5"><div class="row g-4">' +
      (videos.length ? videos.map(function (v) {
        const id = extractYoutubeId(v.youtube_url);
        return '<div class="col-md-6"><div class="card border-0 shadow-sm overflow-hidden">' +
          (id ? '<div class="ratio ratio-16x9"><iframe src="https://www.youtube.com/embed/' + escapeHtml(id) + '" allowfullscreen loading="lazy" title="' + escapeHtml(v.title) + '"></iframe></div>' : '') +
          '<div class="p-3 fw-bold small">' + escapeHtml(v.title) + '</div></div></div>';
      }).join('') : '<div class="col-12">' + emptyBox('Belum ada video YouTube.') + '</div>') + '</div></div>';
  }

  // DOWNLOAD DOKUMEN
  if (page === 'download') {
    return pageHeading('Pusat Berkas', 'Download Dokumen', 'Formulir, panduan, dan dokumen resmi sekolah') +
      '<div class="container py-5"><div class="d-grid gap-3">' +
      (data.documents.length ? data.documents.map(function (d) {
        const link = sanitizeUrl(d.file_url);
        return '<div class="card border-0 shadow-sm p-4 d-flex flex-md-row align-items-md-center justify-content-between gap-3"><div><div class="small fw-semibold" style="color:var(--primary)">' + escapeHtml(d.category || 'Dokumen') + '</div><div class="fw-bold">' + escapeHtml(d.title) + '</div><div class="small text-muted">' + escapeHtml(d.description || d.file_name) + '</div></div>' +
          (link ? '<a href="' + escapeHtml(link) + '" target="_blank" rel="noopener noreferrer" class="btn btn-primary btn-sm flex-shrink-0"><i class="bi bi-download me-1"></i>Unduh</a>' : '') + '</div>';
      }).join('') : emptyBox('Belum ada dokumen unduhan.')) + '</div></div>';
  }

  // PPDB ONLINE
  if (page === 'ppdb') {
    const per = data.ppdbPeriod;
    const tracks = per && Array.isArray(per.tracks) ? per.tracks : [{ name: 'Zonasi', quota: 150 }, { name: 'Prestasi', quota: 90 }, { name: 'Afirmasi', quota: 45 }];
    const reqs = per && Array.isArray(per.requirements) ? per.requirements : ['Kartu Keluarga (KK)', 'Rapor / SKL', 'Pas Foto 3x4'];
    return pageHeading('Penerimaan Peserta Didik Baru', per ? per.title : 'PPDB Online', per ? ('Periode: ' + formatDateId(per.start_date) + ' s.d. ' + formatDateId(per.end_date) + ' · Kuota: ' + per.total_quota + ' siswa') : 'Pendaftaran Peserta Didik Baru') +
      '<div class="container py-5"><div class="row g-4">' +
      '<div class="col-lg-5"><div class="card border-0 shadow-sm p-4 mb-4"><h2 class="h6 fw-bold mb-3">Jalur &amp; Kuota</h2>' +
      tracks.map(function (t) { return '<div class="d-flex justify-content-between py-2 border-bottom small"><span>' + escapeHtml(t.name) + '</span><strong>' + escapeHtml(t.quota) + ' siswa</strong></div>'; }).join('') +
      '<h2 class="h6 fw-bold mt-4 mb-2">Persyaratan Berkas</h2><ul class="small text-muted mb-0">' +
      reqs.map(function (r) { return '<li>' + escapeHtml(r) + '</li>'; }).join('') + '</ul></div></div>' +
      '<div class="col-lg-7"><div class="card border-0 shadow-sm p-4"><h2 class="h5 fw-bold mb-3">Formulir Pendaftaran Online</h2>' +
      '<div id="ppdbSuccessBox" class="d-none alert alert-success small"></div>' +
      '<form id="ppdbPublicForm" class="row g-3">' +
      '<div class="col-md-6"><label class="form-label small fw-semibold">Nama Lengkap *</label><input name="fullName" required class="form-control form-control-sm"></div>' +
      '<div class="col-md-6"><label class="form-label small fw-semibold">NISN (10 digit) *</label><input name="nisn" required pattern="\d{10}" class="form-control form-control-sm"></div>' +
      '<div class="col-md-4"><label class="form-label small fw-semibold">Jenis Kelamin</label><select name="gender" class="form-select form-select-sm"><option value="L">Laki-laki</option><option value="P">Perempuan</option></select></div>' +
      '<div class="col-md-8"><label class="form-label small fw-semibold">Asal Sekolah *</label><input name="originSchool" required class="form-control form-control-sm"></div>' +
      '<div class="col-md-6"><label class="form-label small fw-semibold">Jalur Pendaftaran</label><select name="track" class="form-select form-select-sm">' + tracks.map(function (t) { return '<option>' + escapeHtml(t.name) + '</option>'; }).join('') + '</select></div>' +
      '<div class="col-md-6"><label class="form-label small fw-semibold">Rata-rata Nilai</label><input name="averageScore" type="number" step="0.1" min="0" max="100" value="85" class="form-control form-control-sm"></div>' +
      '<div class="col-md-6"><label class="form-label small fw-semibold">Nama Orang Tua / Wali *</label><input name="parentName" required class="form-control form-control-sm"></div>' +
      '<div class="col-md-6"><label class="form-label small fw-semibold">No. HP / WhatsApp *</label><input name="phone" required class="form-control form-control-sm"></div>' +
      '<div class="col-12"><label class="form-label small fw-semibold">Alamat Lengkap</label><textarea name="address" rows="2" class="form-control form-control-sm"></textarea></div>' +
      '<div class="col-12"><label class="form-label small fw-semibold">Upload Berkas KK / Rapor (opsional, PDF/JPG/PNG maks 3MB)</label><input name="docFile" type="file" accept=".pdf,.jpg,.jpeg,.png" class="form-control form-control-sm"></div>' +
      '<div class="col-12"><button type="submit" class="btn btn-primary fw-semibold px-4"' + (!per ? ' disabled' : '') + '>Kirim Pendaftaran PPDB</button></div>' +
      '</form></div></div></div></div>';
  }

  // KONTAK
  if (page === 'kontak') {
    return pageHeading('Hubungi Kami', 'Kontak & Lokasi Sekolah', s.name) +
      '<div class="container py-5"><div class="row g-4"><div class="col-md-5"><div class="card border-0 shadow-sm p-4 h-100">' +
      '<h2 class="h6 fw-bold mb-3">Alamat &amp; Saluran Resmi</h2>' +
      '<p class="small mb-2"><i class="bi bi-geo-alt me-2 text-primary"></i>' + escapeHtml(s.address || '-') + '</p>' +
      '<p class="small mb-2"><i class="bi bi-telephone me-2 text-primary"></i>' + escapeHtml(s.phone || '-') + '</p>' +
      '<p class="small mb-2"><i class="bi bi-envelope me-2 text-primary"></i>' + escapeHtml(s.email || '-') + '</p>' +
      '<p class="small mb-0"><i class="bi bi-globe me-2 text-primary"></i>' + escapeHtml(s.website || '-') + '</p></div></div>' +
      '<div class="col-md-7"><div class="card border-0 shadow-sm overflow-hidden h-100">' +
      (sanitizeUrl(s.map_embed_url) ? '<iframe src="' + escapeHtml(sanitizeUrl(s.map_embed_url)) + '" style="width:100%;min-height:280px;border:0" loading="lazy"></iframe>' : '<div class="p-5 text-center text-muted">Peta Google Maps/OSM dapat diatur dari Dashboard Admin → Identitas Sekolah.</div>') +
      '</div></div></div></div>';
  }

  // PENCARIAN GLOBAL
  if (page === 'cari') {
    const q = (param || '').toLowerCase();
    const matchedNews = data.news.filter(function (n) { return (n.title + ' ' + (n.content || '')).toLowerCase().includes(q); });
    const matchedTeachers = data.teachers.filter(function (t) { return (t.name + ' ' + (t.subject || '')).toLowerCase().includes(q); });
    return pageHeading('Pencarian Portal', 'Hasil Pencarian: "' + (param || '') + '"', (matchedNews.length + matchedTeachers.length) + ' hasil ditemukan') +
      '<div class="container py-5">' +
      (matchedNews.length ? '<h2 class="h6 fw-bold mb-2">Berita</h2><div class="list-group mb-4">' + matchedNews.map(function (n) { return '<a href="#berita/' + escapeHtml(n.slug || n.id) + '" class="list-group-item list-group-item-action fw-semibold">' + escapeHtml(n.title) + '</a>'; }).join('') + '</div>' : '') +
      (matchedTeachers.length ? '<h2 class="h6 fw-bold mb-2">Guru</h2><div class="list-group">' + matchedTeachers.map(function (t) { return '<div class="list-group-item"><strong>' + escapeHtml(t.name) + '</strong> — ' + escapeHtml(t.subject) + '</div>'; }).join('') + '</div>' : '') +
      (!matchedNews.length && !matchedTeachers.length ? emptyBox('Tidak ada hasil yang cocok dengan kata kunci tersebut.') : '') + '</div>';
  }

  return pageHeading('Halaman', 'Halaman tidak ditemukan', '') + '<div class="container py-5"><a href="#beranda" class="btn btn-primary btn-sm">Kembali ke Beranda</a></div>';
}

export function bindPublicPageEvents(page, data) {
  if ((page === 'statistik-siswa' || page === 'rombel') && window.Chart) {
    const canvas = document.getElementById('chartStudentPublic');
    if (canvas) {
      new window.Chart(canvas, {
        type: 'bar',
        data: {
          labels: data.classes.length ? data.classes.map(function (c) { return c.name; }) : ['Belum Ada Data'],
          datasets: [{ label: 'Jumlah Siswa', data: data.classes.length ? data.classes.map(function (c) { return Number(c.student_count) || 0; }) : [0], backgroundColor: '#1d4ed8', borderRadius: 6 }],
        },
        options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } } },
      });
    }
  }

  if (page === 'galeri-foto') {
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
            box.innerHTML = '<strong>Pendaftaran Berhasil!</strong><br>Nomor Pendaftaran: <code>' + escapeHtml(res.registrationNumber) + '</code><br>PIN Cek Status: <code>' + escapeHtml(res.pin) + '</code><br><button type="button" class="btn btn-sm btn-outline-success mt-2" onclick="window.print()">Cetak Bukti Pendaftaran</button>';
          }
          form.reset();
          showToast('Pendaftaran PPDB berhasil dikirim!', 'success');
        } catch (err) {
          showToast('Gagal mendaftar: ' + err.message, 'danger');
        }
      });
    }
  }
}
