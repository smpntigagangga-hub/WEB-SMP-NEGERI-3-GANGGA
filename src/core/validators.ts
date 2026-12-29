import type { MenuItem, PpdbStatus } from './types';

export const PPDB_STATUSES: PpdbStatus[] = [
  'Menunggu verifikasi',
  'Perlu perbaikan dokumen',
  'Terverifikasi',
  'Lulus seleksi',
  'Tidak lulus',
  'Daftar ulang',
];

export function validateNip(nip: string): { valid: boolean; message?: string } {
  const cleaned = nip.trim();
  if (!cleaned) return { valid: true };
  if (!/^\d{18}$/.test(cleaned)) {
    return { valid: false, message: 'NIP harus terdiri dari tepat 18 digit angka.' };
  }
  return { valid: true };
}

export function validateNuptk(nuptk: string): { valid: boolean; message?: string } {
  const cleaned = nuptk.trim();
  if (!cleaned) return { valid: true };
  if (!/^\d{16}$/.test(cleaned)) {
    return { valid: false, message: 'NUPTK harus terdiri dari tepat 16 digit angka.' };
  }
  return { valid: true };
}

export function validateNisn(nisn: string): { valid: boolean; message?: string } {
  const cleaned = nisn.trim();
  if (!/^\d{10}$/.test(cleaned)) {
    return { valid: false, message: 'NISN wajib terdiri dari tepat 10 digit angka.' };
  }
  return { valid: true };
}

export function hasDuplicateValue<T>(
  items: T[],
  extractor: (item: T) => string,
  candidate: string,
  excludePredicate?: (item: T) => boolean,
): boolean {
  const normalized = candidate.trim().toLowerCase();
  if (!normalized) return false;
  return items.some((item) => {
    if (excludePredicate && excludePredicate(item)) return false;
    return extractor(item).trim().toLowerCase() === normalized;
  });
}

export function parseYoutubeId(url: string): string | null {
  const trimmed = url.trim();
  if (!trimmed) return null;
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/shorts\/)([a-zA-Z0-9_-]{11})/,
    /youtube\.com\/watch\?.*[&?]v=([a-zA-Z0-9_-]{11})/,
  ];
  for (const regex of patterns) {
    const match = trimmed.match(regex);
    if (match?.[1]) return match[1];
  }
  return null;
}

export function sanitizeUrl(url: string): string {
  const trimmed = url.trim();
  if (!trimmed) return '#';
  if (/^(https?:\/\/|\/|#|mailto:|tel:)/i.test(trimmed)) {
    return trimmed;
  }
  if (/^data:image\/(png|jpeg|jpg|webp|svg\+xml);base64,/i.test(trimmed)) {
    return trimmed;
  }
  return '#';
}

export function sanitizeHtml(html: string): string {
  return html
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
    .replace(/<iframe[\s\S]*?>[\s\S]*?<\/iframe>/gi, '')
    .replace(/<object[\s\S]*?>[\s\S]*?<\/object>/gi, '')
    .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/javascript:/gi, '');
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

export function splitTopLevelMenus(
  menus: MenuItem[],
  maxPrimary: number = 8,
): { primary: MenuItem[]; overflow: MenuItem[]; childrenByParent: Record<number, MenuItem[]> } {
  const active = menus.filter((m) => m.isActive).sort((a, b) => a.sortOrder - b.sortOrder);
  const topLevel = active.filter((m) => m.parentId === null);
  const childrenByParent: Record<number, MenuItem[]> = {};

  for (const item of active) {
    if (item.parentId !== null) {
      if (!childrenByParent[item.parentId]) {
        childrenByParent[item.parentId] = [];
      }
      childrenByParent[item.parentId].push(item);
    }
  }

  return {
    primary: topLevel.slice(0, maxPrimary),
    overflow: topLevel.slice(maxPrimary),
    childrenByParent,
  };
}

export function generatePpdbCredentials(existingNumbers: string[], year: number = 2026): {
  registrationNumber: string;
  pin: string;
} {
  let seq = existingNumbers.length + 1;
  let registrationNumber = `PPDB-${year}-${String(seq).padStart(4, '0')}`;
  while (existingNumbers.includes(registrationNumber)) {
    seq += 1;
    registrationNumber = `PPDB-${year}-${String(seq).padStart(4, '0')}`;
  }
  const pin = String(Math.floor(100000 + Math.random() * 900000));
  return { registrationNumber, pin };
}

export function escapeCsvCell(value: string | number | null | undefined): string {
  const str = String(value ?? '');
  const neutralized = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  if (/[",\n\r]/.test(neutralized)) {
    return `"${neutralized.replace(/"/g, '""')}"`;
  }
  return neutralized;
}

export function toCsv(headers: string[], rows: (string | number | null | undefined)[][]): string {
  const headerLine = headers.map(escapeCsvCell).join(',');
  const dataLines = rows.map((r) => r.map(escapeCsvCell).join(','));
  return [headerLine, ...dataLines].join('\n');
}

export function parseCsv(csvText: string): { headers: string[]; rows: Record<string, string>[] } {
  const lines = csvText
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length === 0) return { headers: [], rows: [] };

  const parseLine = (line: string): string[] => {
    const cells: string[] = [];
    let current = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i += 1) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') {
          current += '"';
          i += 1;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === ',' && !inQuotes) {
        cells.push(current.trim());
        current = '';
      } else {
        current += ch;
      }
    }
    cells.push(current.trim());
    return cells;
  };

  const headers = parseLine(lines[0]).map((h) => h.replace(/^'/, ''));
  const rows = lines.slice(1).map((line) => {
    const values = parseLine(line);
    const record: Record<string, string> = {};
    headers.forEach((h, idx) => {
      record[h] = (values[idx] ?? '').replace(/^'/, '');
    });
    return record;
  });

  return { headers, rows };
}

export function formatIndonesianDate(isoDate: string): string {
  if (!isoDate) return '-';
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return isoDate;
  return d.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}
