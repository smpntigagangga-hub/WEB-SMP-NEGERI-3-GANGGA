import { downloadTextFile } from './uiHelpers.js';

export const IMPORT_CONFIGS = {
  guru: {
    module: 'guru',
    table: 'teachers',
    title: 'Data Guru',
    templateBaseName: 'template_data_guru',
    uniqueKey: null,
    columns: [
      { key: 'name', label: 'Nama Lengkap', required: true, text: true, width: 28, aliases: ['nama', 'nama lengkap', 'nama guru', 'name'], note: 'Wajib diisi. Contoh: Budi Santoso, S.Pd.' },
      { key: 'nip', label: 'NIP', required: false, text: true, width: 22, aliases: ['nip'], note: 'Opsional. Format teks agar angka 0 di depan tidak hilang.' },
      { key: 'nuptk', label: 'NUPTK', required: false, text: true, width: 20, aliases: ['nuptk'], note: 'Opsional. Format teks.' },
      { key: 'gender', label: 'L/P', required: false, text: true, width: 10, aliases: ['l/p', 'lp', 'jenis kelamin', 'jk', 'gender'], note: 'Isi L (Laki-laki) atau P (Perempuan).' },
      { key: 'subject', label: 'Mata Pelajaran', required: true, text: true, width: 24, aliases: ['mata pelajaran', 'mapel', 'bidang studi', 'subject'], note: 'Wajib diisi. Contoh: Matematika.' },
      { key: 'education', label: 'Pendidikan Terakhir', required: false, text: true, width: 18, aliases: ['pendidikan', 'pendidikan terakhir', 'education'], note: 'Opsional. Contoh: S1 Pendidikan Matematika.' },
      { key: 'employment_status', label: 'Status Kepegawaian', required: false, text: true, width: 20, aliases: ['status', 'status kepegawaian', 'employment_status'], note: 'Contoh: PNS, PPPK, atau Honorer.' },
      { key: 'email', label: 'Email', required: false, text: true, width: 26, aliases: ['email', 'surel'], note: 'Opsional.' },
      { key: 'phone', label: 'No. HP', required: false, text: true, width: 18, aliases: ['no hp', 'hp', 'telepon', 'no telepon', 'telp', 'wa', 'whatsapp', 'phone'], note: 'Opsional. Format teks.' },
    ],
    sampleRows: [
      {
        name: 'Budi Santoso, S.Pd.',
        nip: '198504122010011005',
        nuptk: '1234763664200012',
        gender: 'L',
        subject: 'Matematika',
        education: 'S1 Pendidikan Matematika',
        employment_status: 'PNS',
        email: 'budi.santoso@sekolah.sch.id',
        phone: '081234567890',
      },
      {
        name: 'Siti Aminah, S.Pd., M.Pd.',
        nip: '199008192019032008',
        nuptk: '2345768669210034',
        gender: 'P',
        subject: 'Bahasa Indonesia',
        education: 'S2 Pendidikan Bahasa',
        employment_status: 'PPPK',
        email: 'siti.aminah@sekolah.sch.id',
        phone: '081298765432',
      },
    ],
    previewCols: ['name', 'nip', 'gender', 'subject', 'employment_status'],
  },

  tendik: {
    module: 'tendik',
    table: 'staff',
    title: 'Tenaga Kependidikan',
    templateBaseName: 'template_tenaga_kependidikan',
    uniqueKey: null,
    columns: [
      { key: 'name', label: 'Nama Lengkap', required: true, text: true, width: 28, aliases: ['nama', 'nama lengkap', 'nama tendik', 'nama pegawai', 'name'], note: 'Wajib diisi. Contoh: Ahmad Fauzi.' },
      { key: 'nip', label: 'NIP', required: false, text: true, width: 22, aliases: ['nip'], note: 'Opsional. Format teks.' },
      { key: 'nuptk', label: 'NUPTK', required: false, text: true, width: 20, aliases: ['nuptk'], note: 'Opsional. Format teks.' },
      { key: 'gender', label: 'L/P', required: false, text: true, width: 10, aliases: ['l/p', 'lp', 'jenis kelamin', 'jk', 'gender'], note: 'Isi L (Laki-laki) atau P (Perempuan).' },
      { key: 'position', label: 'Jabatan', required: true, text: true, width: 26, aliases: ['jabatan', 'tugas', 'posisi', 'position'], note: 'Wajib diisi. Contoh: Kepala Tata Usaha.' },
      { key: 'unit', label: 'Unit Kerja', required: false, text: true, width: 20, aliases: ['unit', 'unit kerja', 'bagian'], note: 'Opsional. Contoh: Tata Usaha, Perpustakaan.' },
      { key: 'employment_status', label: 'Status Kepegawaian', required: false, text: true, width: 20, aliases: ['status', 'status kepegawaian', 'employment_status'], note: 'Contoh: PNS, PPPK, atau Honorer.' },
      { key: 'phone', label: 'No. HP', required: false, text: true, width: 18, aliases: ['no hp', 'hp', 'telepon', 'no telepon', 'telp', 'wa', 'whatsapp', 'phone'], note: 'Opsional. Format teks.' },
    ],
    sampleRows: [
      {
        name: 'Ahmad Fauzi',
        nip: '198207152014061002',
        nuptk: '',
        gender: 'L',
        position: 'Kepala Tata Usaha',
        unit: 'Tata Usaha',
        employment_status: 'PNS',
        phone: '081355667788',
      },
      {
        name: 'Rina Kusuma',
        nip: '',
        nuptk: '3456771672230019',
        gender: 'P',
        position: 'Pustakawan',
        unit: 'Perpustakaan',
        employment_status: 'PPPK',
        phone: '081911223344',
      },
    ],
    previewCols: ['name', 'gender', 'position', 'unit', 'employment_status'],
  },

  siswa: {
    module: 'siswa',
    table: 'students',
    title: 'Data Siswa',
    templateBaseName: 'template_data_siswa',
    uniqueKey: 'school_id,nisn',
    columns: [
      { key: 'nisn', label: 'NISN', required: true, text: true, width: 16, aliases: ['nisn'], note: 'Wajib diisi (unik, umumnya 10 digit). Jika NISN sudah ada, data otomatis diperbarui.' },
      { key: 'nis', label: 'NIS', required: false, text: true, width: 14, aliases: ['nis', 'nipd', 'no induk'], note: 'Opsional. Nomor Induk Siswa.' },
      { key: 'name', label: 'Nama Lengkap', required: true, text: true, width: 28, aliases: ['nama', 'nama lengkap', 'nama siswa', 'name'], note: 'Wajib diisi. Contoh: Muhammad Rizki.' },
      { key: 'gender', label: 'L/P', required: false, text: true, width: 10, aliases: ['l/p', 'lp', 'jenis kelamin', 'jk', 'gender'], note: 'Isi L (Laki-laki) atau P (Perempuan).' },
      { key: 'grade_level', label: 'Tingkat / Kelas', required: false, text: true, width: 16, aliases: ['tingkat', 'tingkat / kelas', 'tingkat kelas', 'kelas', 'rombel', 'grade_level'], note: 'Contoh: VII, VIII, IX.' },
      { key: 'status', label: 'Status Siswa', required: false, text: true, width: 15, aliases: ['status', 'status siswa'], note: 'Kosongkan untuk default Aktif (atau isi Lulus/Pindah).' },
      { key: 'parent_phone', label: 'No. HP Orang Tua', required: false, text: true, width: 20, aliases: ['no hp orang tua', 'hp ortu', 'telepon ortu', 'no hp ortu', 'parent_phone', 'no hp', 'telepon', 'wa'], note: 'Opsional. Format teks.' },
    ],
    sampleRows: [
      {
        nisn: '0098765432',
        nis: '24001',
        name: 'Muhammad Rizki Pratama',
        gender: 'L',
        grade_level: 'VII',
        status: 'Aktif',
        parent_phone: '081234000111',
      },
      {
        nisn: '0098765433',
        nis: '24002',
        name: 'Nadia Putri Rahma',
        gender: 'P',
        grade_level: 'VIII',
        status: 'Aktif',
        parent_phone: '081234000222',
      },
    ],
    previewCols: ['nisn', 'nis', 'name', 'gender', 'grade_level', 'status'],
  },
};

export function normalizeHeader(h) {
  return String(h || '')
    .replace(/^\uFEFF/, '')
    .toLowerCase()
    .replace(/[*()]/g, ' ')
    .replace(/[_.-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function normalizeGender(val) {
  if (val === null || val === undefined) return null;
  const s = String(val).trim().toLowerCase();
  if (!s) return null;
  if (s === 'l' || s === 'lk' || s.startsWith('laki') || s === 'pria' || s === 'male' || s === 'm') return 'L';
  if (s === 'p' || s === 'pr' || s.startsWith('perempuan') || s === 'wanita' || s === 'female' || s === 'f') return 'P';
  return null;
}

function cleanCellValue(val) {
  if (val === null || val === undefined) return '';
  return String(val).replace(/^\s*'+/, '').trim();
}

export function parseCsvText(text) {
  const cleanText = String(text || '').replace(/^\uFEFF/, '');
  const firstLine = cleanText.split(/\r?\n/)[0] || '';
  const delim = (firstLine.split(';').length > firstLine.split(',').length) ? ';' : ',';

  const rows = [];
  let row = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < cleanText.length; i++) {
    const ch = cleanText[i];
    const next = cleanText[i + 1];
    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === delim) {
      row.push(cell);
      cell = '';
    } else if (ch === '\n') {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
    } else if (ch !== '\r') {
      cell += ch;
    }
  }
  if (cell.length > 0 || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }

  const nonEmpty = rows.filter(function (r) {
    return r.some(function (c) { return String(c || '').trim() !== ''; });
  });
  if (!nonEmpty.length) return [];

  const headers = nonEmpty[0].map(function (h) { return String(h || '').trim(); });
  return nonEmpty.slice(1).map(function (r) {
    const obj = {};
    headers.forEach(function (h, idx) {
      if (h) obj[h] = r[idx] ?? '';
    });
    return obj;
  });
}

export function mapRowsForModule(modKey, rawObjects, schoolId) {
  const cfg = IMPORT_CONFIGS[modKey];
  if (!cfg) return { validRows: [], invalidRows: [{ rowNum: 0, reason: 'Modul import tidak dikenal.' }], skippedEmpty: 0 };

  // Build normalized alias -> column map
  const aliasMap = {};
  cfg.columns.forEach(function (col) {
    aliasMap[normalizeHeader(col.label)] = col.key;
    aliasMap[normalizeHeader(col.key)] = col.key;
    (col.aliases || []).forEach(function (a) {
      aliasMap[normalizeHeader(a)] = col.key;
    });
  });

  const validRows = [];
  const invalidRows = [];
  const seenNisn = new Set();
  let skippedEmpty = 0;

  (rawObjects || []).forEach(function (raw, idx) {
    const rowNum = idx + 2; // Excel row number (header = row 1)
    const mapped = { school_id: schoolId };
    let hasAnyValue = false;

    Object.keys(raw || {}).forEach(function (rawHeader) {
      const targetKey = aliasMap[normalizeHeader(rawHeader)];
      if (!targetKey) return;
      const val = cleanCellValue(raw[rawHeader]);
      if (val !== '') hasAnyValue = true;
      mapped[targetKey] = val || null;
    });

    if (!hasAnyValue) {
      skippedEmpty++;
      return;
    }

    // Normalize fields
    if ('gender' in mapped) {
      mapped.gender = normalizeGender(mapped.gender);
    }
    if (modKey === 'siswa' && !mapped.status) {
      mapped.status = 'Aktif';
    }

    // Validate required fields
    const missing = [];
    cfg.columns.forEach(function (col) {
      if (col.required && !mapped[col.key]) {
        missing.push(col.label);
      }
    });
    if (missing.length) {
      invalidRows.push({ rowNum: rowNum, reason: 'Kolom wajib kosong: ' + missing.join(', ') });
      return;
    }

    // Ensure unique NISN within the same uploaded file for siswa
    if (modKey === 'siswa') {
      const key = String(mapped.nisn);
      if (seenNisn.has(key)) {
        invalidRows.push({ rowNum: rowNum, reason: 'Duplikat NISN di dalam file: ' + key });
        return;
      }
      seenNisn.add(key);
    }

    validRows.push(mapped);
  });

  return { validRows, invalidRows, skippedEmpty };
}

export async function readSpreadsheetFile(file) {
  const name = String(file.name || '').toLowerCase();
  if (name.endsWith('.csv') || name.endsWith('.txt')) {
    const text = await file.text();
    return parseCsvText(text);
  }
  if (!window.XLSX) {
    throw new Error('Library Excel (SheetJS) belum termuat. Periksa koneksi internet atau gunakan file CSV.');
  }
  const buffer = await file.arrayBuffer();
  const wb = window.XLSX.read(buffer, { type: 'array', raw: false });
  const sheetName = wb.SheetNames[0];
  if (!sheetName) return [];
  const ws = wb.Sheets[sheetName];
  return window.XLSX.utils.sheet_to_json(ws, { defval: '', raw: false });
}

export function downloadTemplateCsv(modKey) {
  const cfg = IMPORT_CONFIGS[modKey];
  if (!cfg) return;
  const esc = function (cell) {
    const s = String(cell ?? '');
    return '"' + s.replace(/"/g, '""') + '"';
  };
  const headerLine = cfg.columns.map(function (c) { return esc(c.label); }).join(',');
  const dataLines = cfg.sampleRows.map(function (row) {
    return cfg.columns.map(function (c) {
      const v = row[c.key] ?? '';
      return esc(v);
    }).join(',');
  });
  const csvContent = '\uFEFF' + [headerLine].concat(dataLines).join('\r\n');
  downloadTextFile(cfg.templateBaseName + '.csv', csvContent, 'text/csv;charset=utf-8');
}

export function downloadTemplateXlsx(modKey) {
  const cfg = IMPORT_CONFIGS[modKey];
  if (!cfg) return;
  if (!window.XLSX) {
    downloadTemplateCsv(modKey);
    return;
  }
  const XLSX = window.XLSX;
  const headers = cfg.columns.map(function (c) { return c.label; });
  const aoa = [headers];
  cfg.sampleRows.forEach(function (row) {
    aoa.push(cfg.columns.map(function (c) { return String(row[c.key] ?? ''); }));
  });

  const ws = XLSX.utils.aoa_to_sheet(aoa);
  // Enforce text format ('@') so Excel keeps leading zeros on NIP/NUPTK/NISN/HP
  const range = XLSX.utils.decode_range(ws['!ref']);
  for (let R = 1; R <= Math.max(range.e.r, 200); R++) {
    for (let C = 0; C < cfg.columns.length; C++) {
      const ref = XLSX.utils.encode_cell({ r: R, c: C });
      if (ws[ref]) {
        ws[ref].t = 's';
        ws[ref].z = '@';
      }
    }
  }
  ws['!cols'] = cfg.columns.map(function (c) { return { wch: c.width || 18 }; });

  // Second sheet: Panduan Pengisian
  const guideAoa = [
    ['Kolom', 'Wajib?', 'Keterangan Pengisian'],
    ...cfg.columns.map(function (c) { return [c.label, c.required ? 'YA' : 'Tidak', c.note]; }),
    ['', '', ''],
    ['Tips', '', 'Hapus atau timpa 2 baris contoh pada sheet Data sebelum mengimport data asli sekolah.'],
    ['Format File', '', 'Mendukung file .xlsx, .xls, dan .csv.'],
  ];
  const wsGuide = XLSX.utils.aoa_to_sheet(guideAoa);
  wsGuide['!cols'] = [{ wch: 24 }, { wch: 10 }, { wch: 62 }];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Data');
  XLSX.utils.book_append_sheet(wb, wsGuide, 'Panduan Pengisian');
  XLSX.writeFile(wb, cfg.templateBaseName + '.xlsx');
}
