import { generatePostgresSchemaSql, generatePostgresUpgradeSql } from './schemaTables.mjs';

export function buildSupabaseFiles() {
  return {
    '.nojekyll': '\n',

    'js/config.js': `// Konfigurasi Supabase — cukup isi URL & Anon Key proyek Anda
export const SUPABASE_CONFIG = {
  SUPABASE_URL: 'https://YOUR-PROJECT-ID.supabase.co',
  SUPABASE_ANON_KEY: 'YOUR-SUPABASE-ANON-KEY',
  SCHOOL_ID: 1,
  PUBLIC_BUCKET: 'public-media',
  PPDB_PRIVATE_BUCKET: 'ppdb-documents',
  SIGNED_URL_TTL_SECONDS: 300,
};
`,

    'js/supabaseClient.js': `import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';
import { SUPABASE_CONFIG } from './config.js';

export const supabase = createClient(
  SUPABASE_CONFIG.SUPABASE_URL,
  SUPABASE_CONFIG.SUPABASE_ANON_KEY,
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: false,
    },
  },
);
`,

    'js/uiHelpers.js': `export function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}

export function sanitizeUrl(url) {
  if (!url) return '';
  var s = String(url).trim();
  if (/^(https?:\\/\\/|\\.\\/|\\/)/i.test(s)) return s;
  return '';
}

export function formatDateId(dateStr) {
  if (!dateStr) return '-';
  try {
    var d = new Date(dateStr);
    if (isNaN(d.getTime())) return String(dateStr);
    return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
  } catch (e) {
    return String(dateStr);
  }
}

export function extractYoutubeId(url) {
  if (!url) return '';
  var s = String(url).trim();
  var m = s.match(/(?:youtube\\.com\\/(?:watch\\?v=|embed\\/|shorts\\/)|youtu\\.be\\/)([a-zA-Z0-9_-]{11})/);
  return m ? m[1] : '';
}

export function slugify(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9\\s-]/g, '')
    .trim()
    .replace(/\\s+/g, '-')
    .slice(0, 120) || ('item-' + Date.now());
}

export function toCsv(headers, rows) {
  var esc = function (cell) {
    var s = String(cell ?? '');
    if (/^[=+\\-@]/.test(s)) s = "'" + s;
    return '"' + s.replace(/"/g, '""') + '"';
  };
  return [headers.map(esc).join(',')].concat(rows.map(function (r) { return r.map(esc).join(','); })).join('\\r\\n');
}

export function downloadTextFile(filename, content, mime) {
  var blob = new Blob([content], { type: mime || 'text/plain;charset=utf-8' });
  var url = URL.createObjectURL(blob);
  var a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(function () { URL.revokeObjectURL(url); }, 10000);
}

export function showToast(message, type) {
  var container = document.getElementById('toastContainer');
  if (!container) return;
  var bg = type === 'danger' ? 'bg-danger' : type === 'warning' ? 'bg-warning text-dark' : 'bg-success';
  var el = document.createElement('div');
  el.className = 'toast show align-items-center text-white border-0 shadow mb-2 ' + bg;
  el.setAttribute('role', 'alert');
  el.innerHTML = '<div class="d-flex"><div class="toast-body small fw-semibold">' + escapeHtml(message) + '</div><button type="button" class="btn-close btn-close-white me-2 m-auto" aria-label="Tutup"></button></div>';
  el.querySelector('button').addEventListener('click', function () { el.remove(); });
  container.appendChild(el);
  setTimeout(function () { el.remove(); }, 4000);
}

export const DEFAULT_MENUS = [
  { id: 1, parent_id: null, label: 'Beranda', target_page: 'beranda', sort_order: 1, is_active: true },
  { id: 2, parent_id: null, label: 'Profil', target_page: 'profil', sort_order: 2, is_active: true },
  { id: 3, parent_id: null, label: 'Visi & Misi', target_page: 'visi-misi', sort_order: 3, is_active: true },
  { id: 4, parent_id: null, label: 'Guru & Tendik', target_page: 'guru-tendik', sort_order: 4, is_active: true },
  { id: 5, parent_id: null, label: 'Statistik Siswa', target_page: 'statistik-siswa', sort_order: 5, is_active: true },
  { id: 6, parent_id: null, label: 'Berita', target_page: 'berita', sort_order: 6, is_active: true },
  { id: 7, parent_id: null, label: 'Pengumuman', target_page: 'pengumuman', sort_order: 7, is_active: true },
  { id: 8, parent_id: null, label: 'Prestasi', target_page: 'prestasi', sort_order: 8, is_active: true },
  { id: 9, parent_id: null, label: 'Agenda', target_page: 'agenda', sort_order: 9, is_active: true },
  { id: 10, parent_id: null, label: 'Ekstrakurikuler', target_page: 'ekstrakurikuler', sort_order: 10, is_active: true },
  { id: 11, parent_id: null, label: 'Sarana & Prasarana', target_page: 'sarpras', sort_order: 11, is_active: true },
  { id: 12, parent_id: null, label: 'Galeri Foto', target_page: 'galeri-foto', sort_order: 12, is_active: true },
  { id: 13, parent_id: null, label: 'Galeri Video', target_page: 'galeri-video', sort_order: 13, is_active: true },
  { id: 14, parent_id: null, label: 'Download', target_page: 'download', sort_order: 14, is_active: true },
  { id: 15, parent_id: null, label: 'Kontak', target_page: 'kontak', sort_order: 15, is_active: true },
];
`,

    'js/auth.js': `import { supabase } from './supabaseClient.js';

export const RBAC_MENUS = {
  super_admin: ['dashboard','identitas','profil','halaman','menu','slider','berita','kategori','pengumuman','agenda','guru','tendik','siswa','kelas','prestasi','ekskul','sarpras','galeri-foto','galeri-video','dokumen','ppdb','pengguna','statistik','pengaturan','backup','audit'],
  admin_sekolah: ['dashboard','identitas','profil','halaman','menu','slider','berita','kategori','pengumuman','agenda','guru','tendik','siswa','kelas','prestasi','ekskul','sarpras','galeri-foto','galeri-video','dokumen','ppdb','statistik','pengaturan'],
  editor: ['dashboard','halaman','slider','berita','kategori','pengumuman','agenda','galeri-foto','galeri-video','dokumen'],
  operator: ['dashboard','guru','tendik','siswa','kelas','prestasi','ekskul','sarpras'],
  panitia_ppdb: ['dashboard','ppdb'],
};

export async function signInWithEmail(email, password) {
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;
  const { data: profile, error: profErr } = await supabase
    .from('users')
    .select('id, name, email, status, role_id, roles(code, name)')
    .eq('auth_uid', data.user.id)
    .single();
  if (profErr) {
    return {
      session: data.session,
      profile: { id: null, name: data.user.email, email: data.user.email, status: 'Aktif', roles: { code: 'editor', name: 'Editor (Belum tertaut)' } },
    };
  }
  return { session: data.session, profile };
}

export async function signOut() {
  return supabase.auth.signOut();
}

export async function getActiveProfile() {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) return null;
  const { data } = await supabase
    .from('users')
    .select('id, name, email, status, role_id, roles(code, name)')
    .eq('auth_uid', session.user.id)
    .single();
  if (data) return data;
  return { id: null, name: session.user.email, email: session.user.email, status: 'Aktif', roles: { code: 'editor', name: 'Editor' } };
}
`,

    'js/storage.js': `import { supabase } from './supabaseClient.js';
import { SUPABASE_CONFIG } from './config.js';

const ALLOWED_IMAGE_EXT = ['jpg', 'jpeg', 'png', 'webp', 'gif'];
const ALLOWED_DOC_EXT = ['pdf', 'jpg', 'jpeg', 'png', 'doc', 'docx'];

function randomFileName(originalName, allowedExts) {
  const ext = (originalName.split('.').pop() || '').toLowerCase();
  if (!allowedExts.includes(ext)) {
    throw new Error('Ekstensi berkas tidak diizinkan: .' + ext);
  }
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  const rand = Array.from(bytes, function (b) { return b.toString(16).padStart(2, '0'); }).join('');
  return Date.now() + '_' + rand + '.' + ext;
}

export async function uploadPublicMedia(file, folder) {
  if (file.size > 5 * 1024 * 1024) throw new Error('Ukuran file maksimal 5 MB.');
  const path = (folder || 'general') + '/' + randomFileName(file.name, ALLOWED_IMAGE_EXT);
  const { error } = await supabase.storage.from(SUPABASE_CONFIG.PUBLIC_BUCKET).upload(path, file);
  if (error) throw error;
  const { data } = supabase.storage.from(SUPABASE_CONFIG.PUBLIC_BUCKET).getPublicUrl(path);
  return { path, publicUrl: data.publicUrl };
}

export async function uploadPpdbDocument(file, registrationNumber) {
  if (file.size > 3 * 1024 * 1024) throw new Error('Ukuran berkas PPDB maksimal 3 MB.');
  const path = registrationNumber + '/' + randomFileName(file.name, ALLOWED_DOC_EXT);
  const { error } = await supabase.storage.from(SUPABASE_CONFIG.PPDB_PRIVATE_BUCKET).upload(path, file);
  if (error) throw error;
  return { path };
}

export async function getAuthorizedPpdbSignedUrl(storagePath) {
  const { data, error } = await supabase.storage
    .from(SUPABASE_CONFIG.PPDB_PRIVATE_BUCKET)
    .createSignedUrl(storagePath, SUPABASE_CONFIG.SIGNED_URL_TTL_SECONDS);
  if (error) throw error;
  return data.signedUrl;
}
`,

    'js/ppdb.js': `import { supabase } from './supabaseClient.js';
import { SUPABASE_CONFIG } from './config.js';
import { uploadPpdbDocument } from './storage.js';

export const PPDB_STATUSES = [
  'Menunggu verifikasi',
  'Perlu perbaikan dokumen',
  'Terverifikasi',
  'Lulus seleksi',
  'Tidak lulus',
  'Daftar ulang',
];

async function sha256Hex(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf), function (b) { return b.toString(16).padStart(2, '0'); }).join('');
}

export async function submitPpdbApplication(payload, files) {
  const year = new Date().getFullYear();
  const regNo = 'PPDB-' + year + '-' + String(Math.floor(1000 + Math.random() * 9000));
  const pin = String(Math.floor(100000 + Math.random() * 900000));
  const pinHash = await sha256Hex(regNo + ':' + pin);

  const { data: applicant, error } = await supabase
    .from('ppdb_applicants')
    .insert({
      school_id: SUPABASE_CONFIG.SCHOOL_ID,
      period_id: payload.periodId,
      registration_number: regNo,
      pin_hash: pinHash,
      full_name: payload.fullName,
      nisn: payload.nisn,
      gender: payload.gender,
      birth_place: payload.birthPlace || null,
      birth_date: payload.birthDate || null,
      origin_school: payload.originSchool,
      track: payload.track,
      average_score: Number(payload.averageScore) || 0,
      parent_name: payload.parentName,
      phone: payload.phone,
      address: payload.address,
      status: 'Menunggu verifikasi',
    })
    .select()
    .single();
  if (error) throw error;

  for (const item of (files || [])) {
    if (!item.file) continue;
    try {
      const uploaded = await uploadPpdbDocument(item.file, regNo);
      await supabase.from('ppdb_documents').insert({
        school_id: SUPABASE_CONFIG.SCHOOL_ID,
        applicant_id: applicant.id,
        doc_type: item.docType,
        storage_path: uploaded.path,
        original_name: item.file.name,
      });
    } catch (uploadErr) {
      console.warn('Upload berkas dilewati:', uploadErr.message);
    }
  }

  return { applicant, registrationNumber: regNo, pin };
}
`,

    'js/publicApp.js': `import { supabase } from './supabaseClient.js';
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
      '<div class="col-md-6"><label class="form-label small fw-semibold">NISN (10 digit) *</label><input name="nisn" required pattern="\\d{10}" class="form-control form-control-sm"></div>' +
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
`,

    'js/adminApp.js': `import { supabase } from './supabaseClient.js';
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
      '<div class="col-12"><label class="form-label small fw-semibold">Misi (1 poin per baris)</label><textarea name="mission" rows="4" class="form-control form-control-sm">' + escapeHtml((Array.isArray(p.mission) ? p.mission : []).join('\\n')) + '</textarea></div>' +
      '<div class="col-12"><label class="form-label small fw-semibold">Program Akademik</label><textarea name="academic_program" rows="3" class="form-control form-control-sm">' + escapeHtml(p.academic_program || '') + '</textarea></div>' +
      '<div class="col-12 border-top pt-3 mt-2"><h2 class="h6 fw-bold mb-1">Profil Kepala Sekolah</h2><p class="small text-muted mb-0">Ditampilkan pada halaman publik <strong>Profil → Kepala Sekolah</strong>.</p></div>' +
      '<div class="col-12"><label class="form-label small fw-semibold">Riwayat Pendidikan Kepala Sekolah</label><textarea name="principal_education" rows="2" class="form-control form-control-sm">' + escapeHtml(pp.education || '') + '</textarea></div>' +
      '<div class="col-12"><label class="form-label small fw-semibold">Pengalaman / Ringkasan Karier</label><textarea name="principal_career" rows="3" class="form-control form-control-sm">' + escapeHtml(pp.career_summary || pp.careerSummary || '') + '</textarea></div>' +
      '<div class="col-12"><label class="form-label small fw-semibold">Motto Kepemimpinan</label><textarea name="principal_motto" rows="2" class="form-control form-control-sm">' + escapeHtml(pp.motto || '') + '</textarea></div>' +
      '<div class="col-12"><button type="submit" class="btn btn-primary fw-semibold px-4">Simpan Profil Sekolah</button></div></div></form>';
    document.getElementById('formProfil').addEventListener('submit', async function (e) {
      e.preventDefault();
      const fd = new FormData(e.target);
      const missionArr = String(fd.get('mission') || '').split('\\n').map(function (x) { return x.trim(); }).filter(Boolean);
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
`,

    'js/main.js': `import { fetchPortalBootstrap, splitDesktopMenus, renderPublicPage, bindPublicPageEvents } from './publicApp.js';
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
`,

    'css/style.css': `:root { --primary:#1d4ed8; --accent:#38bdf8; --dark:#0f172a; --surface:#ffffff; --bg:#f8fafc; }
body { font-family: 'Plus Jakarta Sans', system-ui, sans-serif; background: var(--bg); color: var(--dark); }
.tabular-nums { font-variant-numeric: tabular-nums; }
.offcanvas.offcanvas-end { z-index: 1055 !important; }
.offcanvas-body { overflow-y: auto; -webkit-overflow-scrolling: touch; overscroll-behavior: contain; }
img { max-width: 100%; height: auto; }
.hero-section { min-height: 360px; display: flex; align-items: center; }
.admin-sidebar { width: 260px; background: var(--dark); flex-shrink: 0; }
.admin-nav-btn:hover { background: rgba(255,255,255,.08); color: #fff !important; }
@media (max-width: 991.98px) {
  .admin-layout { flex-direction: column; }
  .admin-sidebar { width: 100%; }
}
@media print {
  header, footer, .topbar, .btn, .toast-container { display: none !important; }
}
`,

    'index.html': `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>School Portal CMS v1.0 Fix — Supabase + GitHub Pages</title>
  <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap" rel="stylesheet" />
  <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css" rel="stylesheet" />
  <link href="https://cdn.jsdelivr.net/npm/bootstrap-icons@1.11.3/font/bootstrap-icons.min.css" rel="stylesheet" />
  <link rel="stylesheet" href="./css/style.css" />
</head>
<body>
  <div id="portal-root"><div class="d-flex justify-content-center align-items-center min-vh-100 text-muted small"><div class="spinner-border spinner-border-sm text-primary me-2"></div>Memuat portal sekolah...</div></div>

  <!-- Mobile Offcanvas Drawer (terpisah dari sticky header agar scroll mulus) -->
  <div class="offcanvas offcanvas-end" tabindex="-1" id="mobileDrawer" aria-labelledby="mobileDrawerLabel">
    <div class="offcanvas-header border-bottom">
      <h5 class="offcanvas-title fw-bold fs-6" id="mobileDrawerLabel">Menu Navigasi</h5>
      <button type="button" class="btn-close" data-bs-dismiss="offcanvas" aria-label="Tutup"></button>
    </div>
    <div class="offcanvas-body" id="mobileDrawerBody"></div>
  </div>

  <!-- Modal Login Supabase Auth -->
  <div class="modal fade" id="loginModal" tabindex="-1" aria-hidden="true">
    <div class="modal-dialog modal-dialog-centered" style="max-width:400px">
      <form id="supabaseLoginForm" class="modal-content border-0 shadow">
        <div class="modal-header border-bottom"><h5 class="modal-title fw-bold fs-6">Login Dashboard Admin</h5><button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Tutup"></button></div>
        <div class="modal-body p-4">
          <div id="loginErrorBox" class="alert alert-danger small d-none"></div>
          <div class="mb-3"><label class="form-label small fw-semibold">Email Admin</label><input name="email" type="email" required class="form-control form-control-sm" placeholder="admin@sekolah.sch.id"></div>
          <div class="mb-3"><label class="form-label small fw-semibold">Kata Sandi</label><input name="password" type="password" required class="form-control form-control-sm" placeholder="••••••••"></div>
          <button type="submit" class="btn btn-primary btn-sm w-100 fw-semibold py-2">Masuk ke Dashboard</button>
        </div>
      </form>
    </div>
  </div>

  <!-- Modal Lightbox Galeri -->
  <div class="modal fade" id="lightboxModal" tabindex="-1" aria-hidden="true">
    <div class="modal-dialog modal-lg modal-dialog-centered">
      <div class="modal-content bg-dark text-white border-0">
        <div class="modal-header border-secondary"><h6 class="modal-title" id="lightboxTitle">Foto</h6><button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal"></button></div>
        <div class="modal-body text-center p-2"><img id="lightboxImg" src="" alt="" class="img-fluid rounded"></div>
      </div>
    </div>
  </div>

  <!-- Toast Notifikasi -->
  <div class="toast-container position-fixed bottom-0 end-0 p-3" id="toastContainer" style="z-index:1080"></div>

  <script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/js/bootstrap.bundle.min.js"></script>
  <script src="https://cdn.jsdelivr.net/npm/chart.js@4.4.4/dist/chart.umd.min.js"></script>
  <script type="module" src="./js/main.js"></script>
</body>
</html>`,

    'supabase/schema_postgresql.sql': generatePostgresSchemaSql(),
    'supabase/upgrade_policies_and_seed.sql': generatePostgresUpgradeSql(),

    'README_SUPABASE_GITHUB.md': `# School Portal CMS v1.0 Fix — Mode Supabase + GitHub Pages (Lengkap)

## Fitur Lengkap Tanpa Build Step
- Website publik lengkap (Beranda, Profil, Sejarah, Visi & Misi, Struktur, Kepsek, Akademik, Guru & Tendik, Statistik Siswa Chart.js, Rombel, Berita + Detail, Pengumuman, Agenda, Prestasi, Ekstrakurikuler, Sarpras, Galeri Foto Lightbox, Galeri Video YouTube, Download Dokumen, PPDB Online + Upload Berkas Privat, Kontak, dan Pencarian Global).
- Header Desktop 2 Baris rapi + dropdown **Lainnya** otomatis (>8 menu) + **Mobile Offcanvas Drawer** scrollable mulus.
- Dashboard Admin SaaS lengkap langsung terhubung ke **Supabase PostgreSQL**, **Supabase Auth**, dan **2 bucket Storage** (\`public-media\` & \`ppdb-documents\`).

## Langkah Deploy Baru
1. Buat proyek di [Supabase](https://supabase.com).
2. Jalankan seluruh isi \`supabase/schema_postgresql.sql\` di **SQL Editor**.
3. Buat akun Super Admin di **Authentication -> Users**, lalu tautkan ke tabel \`public.users\` (\`role_id = 1\`).
4. Isi \`SUPABASE_URL\` dan \`SUPABASE_ANON_KEY\` di \`js/config.js\`.
5. Push seluruh file ke repositori GitHub dan aktifkan **Settings -> Pages**.

## Upgrade dari Versi Starter Lama (Data Aman)
Jika Anda sudah menjalankan \`schema_postgresql.sql\` versi sebelumnya:
1. Cukup jalankan \`supabase/upgrade_policies_and_seed.sql\` di **SQL Editor** Supabase (aman dijalankan ulang, tidak menghapus data).
2. Timpa file \`index.html\`, \`css/\`, dan \`js/\` di repositori GitHub Anda (jangan lupa pertahankan \`js/config.js\` milik Anda!).
`,
  };
}
