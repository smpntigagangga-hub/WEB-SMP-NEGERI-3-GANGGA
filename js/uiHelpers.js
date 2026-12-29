export function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}

export function sanitizeUrl(url) {
  if (!url) return '';
  var s = String(url).trim();
  if (/^(https?:\/\/|\.\/|\/)/i.test(s)) return s;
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
  var m = s.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/);
  return m ? m[1] : '';
}

export function slugify(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .slice(0, 120) || ('item-' + Date.now());
}

export function toCsv(headers, rows) {
  var esc = function (cell) {
    var s = String(cell ?? '');
    if (/^[=+\-@]/.test(s)) s = "'" + s;
    return '"' + s.replace(/"/g, '""') + '"';
  };
  return [headers.map(esc).join(',')].concat(rows.map(function (r) { return r.map(esc).join(','); })).join('\r\n');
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
