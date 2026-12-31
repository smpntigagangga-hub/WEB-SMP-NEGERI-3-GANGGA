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

export const NEWS_IMAGE_LAYOUTS = ['top', 'left', 'right', 'full', 'bottom'];

export function parseImageWithPos(rawUrl) {
  var safe = sanitizeUrl(rawUrl);
  if (!safe) return { url: '', x: 50, y: 50, fit: 'cover', layout: 'top', height: 400, zoom: 100 };
  var hashIdx = safe.indexOf('#imgpos=');
  if (hashIdx === -1) return { url: safe, x: 50, y: 50, fit: 'cover', layout: 'top', height: 400, zoom: 100 };
  var url = safe.slice(0, hashIdx);
  var raw = safe.slice(hashIdx + 8).split('&')[0];
  var parts = raw.split(',');
  var clamp = function (n, min, max, fallback) {
    var v = Number(n);
    return Number.isFinite(v) ? Math.min(max, Math.max(min, Math.round(v))) : fallback;
  };
  var fit = parts[2] === 'contain' ? 'contain' : 'cover';
  var layout = NEWS_IMAGE_LAYOUTS.indexOf(parts[3]) !== -1 ? parts[3] : 'top';
  return {
    url: url,
    x: clamp(parts[0], 0, 100, 50),
    y: clamp(parts[1], 0, 100, 50),
    fit: fit,
    layout: layout,
    height: clamp(parts[4], 200, 680, 400),
    zoom: clamp(parts[5], 100, 250, 100),
  };
}

export function buildImageWithPos(rawUrl, opts) {
  var cleanBase = sanitizeUrl(String(rawUrl || '').split('#imgpos=')[0].trim());
  if (!cleanBase) return '';
  var clamp = function (n, min, max, fallback) {
    var v = Number(n);
    return Number.isFinite(v) ? Math.min(max, Math.max(min, Math.round(v))) : fallback;
  };
  var x = clamp(opts && opts.x, 0, 100, 50);
  var y = clamp(opts && opts.y, 0, 100, 50);
  var fit = opts && opts.fit === 'contain' ? 'contain' : 'cover';
  var layout = opts && NEWS_IMAGE_LAYOUTS.indexOf(opts.layout) !== -1 ? opts.layout : 'top';
  var height = clamp(opts && opts.height, 200, 680, 400);
  var zoom = clamp(opts && opts.zoom, 100, 250, 100);
  if (x === 50 && y === 50 && fit === 'cover' && layout === 'top' && height === 400 && zoom === 100) return cleanBase;
  var vals = [x, y, fit, layout, height];
  if (zoom !== 100) vals.push(zoom);
  return cleanBase + '#imgpos=' + vals.join(',');
}

export function imageFrameStyle(pi) {
  var x = pi && Number.isFinite(pi.x) ? pi.x : 50;
  var y = pi && Number.isFinite(pi.y) ? pi.y : 50;
  var fit = pi && pi.fit === 'contain' ? 'contain' : 'cover';
  var zoom = pi && Number.isFinite(pi.zoom) ? pi.zoom : 100;
  var css = 'object-fit:' + fit + ';object-position:' + x + '% ' + y + '%;';
  if (zoom > 100) {
    css += 'transform:scale(' + (zoom / 100).toFixed(2) + ');transform-origin:' + x + '% ' + y + '%;';
  }
  return css;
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

export function toDateInputValue(dateStr) {
  if (!dateStr) return '';
  var s = String(dateStr).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  var d = new Date(s);
  if (isNaN(d.getTime())) return '';
  var y = d.getFullYear();
  var m = String(d.getMonth() + 1).padStart(2, '0');
  var day = String(d.getDate()).padStart(2, '0');
  return y + '-' + m + '-' + day;
}

export function fromDateInputToIso(dateInput, existingIso) {
  var s = String(dateInput || '').trim();
  var m = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return existingIso || new Date().toISOString();
  if (existingIso && toDateInputValue(existingIso) === s) {
    return existingIso;
  }
  var d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 12, 0, 0);
  if (isNaN(d.getTime())) return existingIso || new Date().toISOString();
  return d.toISOString();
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

export function getInitials(name) {
  var clean = String(name || '').replace(/,.*$/, '').replace(/[^a-zA-Z0-9\s]/g, ' ').trim();
  if (!clean) return 'GT';
  var parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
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

export function estimateReadingMinutes(text) {
  var clean = String(text || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  if (!clean) return 1;
  var words = clean.split(' ').filter(Boolean).length;
  return Math.max(1, Math.round(words / 200));
}

export function normalizeIndonesianPhone(raw) {
  var digits = String(raw || '').replace(/[^\d]/g, '');
  if (!digits) return '';
  if (digits.startsWith('00')) digits = digits.slice(2);
  if (digits.startsWith('0')) digits = '62' + digits.slice(1);
  if (!digits.startsWith('62') && digits.startsWith('8')) digits = '62' + digits;
  return digits.length >= 9 ? digits : '';
}

export function buildWhatsAppUrl(phone, message) {
  var normalized = normalizeIndonesianPhone(phone);
  if (!normalized) return '';
  var base = 'https://wa.me/' + normalized;
  return message ? base + '?text=' + encodeURIComponent(String(message)) : base;
}

export function isMissingSchemaError(err) {
  if (!err) return false;
  var msg = String(err.message || err.details || err.hint || err).toLowerCase();
  var code = String(err.code || '').toUpperCase();
  return (
    code === '42P01' ||
    code === '42703' ||
    code === '42883' ||
    code === 'PGRST202' ||
    code === 'PGRST204' ||
    code === 'PGRST205' ||
    msg.includes('could not find the table') ||
    msg.includes('could not find the function') ||
    msg.includes('could not find the') && msg.includes('column') ||
    msg.includes('does not exist')
  );
}

export function exportToExcelOrCsv(filenameBase, sheetName, headers, rows) {
  var safeBase = String(filenameBase || 'export').replace(/[^a-zA-Z0-9_-]/g, '-');
  if (typeof window !== 'undefined' && window.XLSX) {
    var aoa = [headers].concat(rows.map(function (r) {
      return r.map(function (cell) {
        var s = cell === null || cell === undefined ? '' : String(cell);
        return /^[=+\-@]/.test(s) ? "'" + s : s;
      });
    }));
    var ws = window.XLSX.utils.aoa_to_sheet(aoa);
    ws['!cols'] = headers.map(function (h, idx) {
      var maxLen = String(h || '').length;
      rows.forEach(function (r) {
        var l = String(r[idx] ?? '').length;
        if (l > maxLen) maxLen = l;
      });
      return { wch: Math.min(48, Math.max(12, maxLen + 2)) };
    });
    var wb = window.XLSX.utils.book_new();
    window.XLSX.utils.book_append_sheet(wb, ws, String(sheetName || 'Data').slice(0, 31));
    window.XLSX.writeFile(wb, safeBase + '.xlsx');
    return 'xlsx';
  }
  downloadTextFile(safeBase + '.csv', '\ufeff' + toCsv(headers, rows), 'text/csv;charset=utf-8');
  return 'csv';
}

export function confirmActionModal(opts) {
  var cfg = opts || {};
  return new Promise(function (resolve) {
    var modalEl = document.getElementById('confirmDeleteModal');
    if (!modalEl || typeof window === 'undefined' || !window.bootstrap) {
      resolve(false);
      return;
    }
    var titleEl = document.getElementById('confirmDeleteTitle');
    var msgEl = document.getElementById('confirmDeleteMessage');
    var okBtn = document.getElementById('confirmDeleteOkBtn');
    if (titleEl) titleEl.textContent = cfg.title || 'Konfirmasi Hapus';
    if (msgEl) msgEl.textContent = cfg.message || 'Apakah Anda yakin ingin menghapus data ini? Tindakan ini tidak dapat dibatalkan.';
    if (okBtn) {
      okBtn.textContent = cfg.confirmLabel || 'Ya, Hapus';
      okBtn.className = 'btn btn-sm fw-semibold rounded-pill px-4 ' + (cfg.confirmClass || 'btn-danger');
    }

    var decided = false;
    var bsModal = window.bootstrap.Modal.getOrCreateInstance(modalEl);

    function onConfirm() {
      decided = true;
      bsModal.hide();
      resolve(true);
    }
    function onHidden() {
      okBtn?.removeEventListener('click', onConfirm);
      modalEl.removeEventListener('hidden.bs.modal', onHidden);
      if (!decided) resolve(false);
    }

    okBtn?.addEventListener('click', onConfirm, { once: true });
    modalEl.addEventListener('hidden.bs.modal', onHidden, { once: true });
    bsModal.show();
  });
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
