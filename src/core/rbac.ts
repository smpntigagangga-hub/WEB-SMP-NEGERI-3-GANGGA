import type { AdminMenuId, LoginAttempt, RoleCode, RoleDefinition } from './types';

export interface AdminMenuSpec {
  id: AdminMenuId;
  label: string;
  group: 'Utama' | 'Konten & CMS' | 'Data Sekolah' | 'Media & PPDB' | 'Sistem';
  number: number;
}

export const ADMIN_MENUS: AdminMenuSpec[] = [
  { id: 'dashboard', label: 'Dashboard', group: 'Utama', number: 1 },
  { id: 'identitas', label: 'Identitas Sekolah', group: 'Utama', number: 2 },
  { id: 'profil', label: 'Profil Sekolah', group: 'Utama', number: 3 },
  { id: 'halaman', label: 'Manajemen Halaman', group: 'Konten & CMS', number: 4 },
  { id: 'menu', label: 'Manajemen Menu', group: 'Konten & CMS', number: 5 },
  { id: 'slider', label: 'Slider / Banner', group: 'Konten & CMS', number: 6 },
  { id: 'berita', label: 'Berita Sekolah', group: 'Konten & CMS', number: 7 },
  { id: 'kategori_berita', label: 'Kategori Berita', group: 'Konten & CMS', number: 8 },
  { id: 'pengumuman', label: 'Pengumuman', group: 'Konten & CMS', number: 9 },
  { id: 'agenda', label: 'Agenda & Kalender', group: 'Konten & CMS', number: 10 },
  { id: 'guru', label: 'Data Guru', group: 'Data Sekolah', number: 11 },
  { id: 'tendik', label: 'Tenaga Kependidikan', group: 'Data Sekolah', number: 12 },
  { id: 'siswa', label: 'Data Siswa', group: 'Data Sekolah', number: 13 },
  { id: 'kelas', label: 'Data Kelas / Rombel', group: 'Data Sekolah', number: 14 },
  { id: 'prestasi', label: 'Prestasi', group: 'Data Sekolah', number: 15 },
  { id: 'ekskul', label: 'Ekstrakurikuler', group: 'Data Sekolah', number: 16 },
  { id: 'sarpras', label: 'Sarana & Prasarana', group: 'Data Sekolah', number: 17 },
  { id: 'galeri_foto', label: 'Galeri Foto', group: 'Media & PPDB', number: 18 },
  { id: 'galeri_video', label: 'Galeri Video', group: 'Media & PPDB', number: 19 },
  { id: 'dokumen', label: 'Dokumen Download', group: 'Media & PPDB', number: 20 },
  { id: 'ppdb', label: 'PPDB Online', group: 'Media & PPDB', number: 21 },
  { id: 'pengguna', label: 'Pengguna & Hak Akses', group: 'Sistem', number: 22 },
  { id: 'statistik', label: 'Statistik Pengunjung', group: 'Sistem', number: 23 },
  { id: 'pengaturan', label: 'Pengaturan & SEO', group: 'Sistem', number: 24 },
  { id: 'backup', label: 'Backup & Restore', group: 'Sistem', number: 25 },
  { id: 'audit_log', label: 'Log Aktivitas', group: 'Sistem', number: 26 },
];

export const ROLE_DEFINITIONS: RoleDefinition[] = [
  {
    id: 1,
    code: 'super_admin',
    name: 'Super Admin',
    description: 'Akses penuh seluruh 26 modul, manajemen pengguna, backup database, dan audit log.',
  },
  {
    id: 2,
    code: 'admin_sekolah',
    name: 'Admin Sekolah',
    description: 'Kelola identitas sekolah, seluruh konten CMS, data master, galeri, dokumen, dan PPDB.',
  },
  {
    id: 3,
    code: 'editor',
    name: 'Editor',
    description: 'Kelola konten berita, kategori, halaman, pengumuman, agenda, galeri, dan dokumen.',
  },
  {
    id: 4,
    code: 'operator',
    name: 'Operator',
    description: 'Kelola data guru, tenaga kependidikan, siswa, kelas/rombel, prestasi, ekskul, dan sarpras.',
  },
  {
    id: 5,
    code: 'panitia_ppdb',
    name: 'Panitia PPDB',
    description: 'Akses khusus pengelolaan periode, kuota, verifikasi berkas, kelulusan, dan laporan PPDB.',
  },
];

const ALL_MENU_IDS = ADMIN_MENUS.map((m) => m.id);

export const ROLE_MENU_MATRIX: Record<RoleCode, AdminMenuId[]> = {
  super_admin: ALL_MENU_IDS,
  admin_sekolah: [
    'dashboard',
    'identitas',
    'profil',
    'halaman',
    'menu',
    'slider',
    'berita',
    'kategori_berita',
    'pengumuman',
    'agenda',
    'guru',
    'tendik',
    'siswa',
    'kelas',
    'prestasi',
    'ekskul',
    'sarpras',
    'galeri_foto',
    'galeri_video',
    'dokumen',
    'ppdb',
    'statistik',
    'pengaturan',
  ],
  editor: [
    'dashboard',
    'halaman',
    'slider',
    'berita',
    'kategori_berita',
    'pengumuman',
    'agenda',
    'galeri_foto',
    'galeri_video',
    'dokumen',
  ],
  operator: [
    'dashboard',
    'guru',
    'tendik',
    'siswa',
    'kelas',
    'prestasi',
    'ekskul',
    'sarpras',
  ],
  panitia_ppdb: ['dashboard', 'ppdb'],
};

export function canAccessMenu(role: RoleCode, menuId: AdminMenuId): boolean {
  return ROLE_MENU_MATRIX[role]?.includes(menuId) ?? false;
}

export function getAccessibleMenus(role: RoleCode): AdminMenuSpec[] {
  return ADMIN_MENUS.filter((m) => canAccessMenu(role, m.id));
}

export function getRoleName(role: RoleCode): string {
  return ROLE_DEFINITIONS.find((r) => r.code === role)?.name ?? role;
}

export const LOGIN_MAX_ATTEMPTS = 5;
export const LOGIN_WINDOW_MS = 15 * 60 * 1000; // 15 minutes

export function checkLoginRateLimit(
  attempts: LoginAttempt[],
  email: string,
  nowMs: number = Date.now(),
): { allowed: boolean; remaining: number; retryAfterSeconds: number } {
  const normalized = email.trim().toLowerCase();
  const windowStart = nowMs - LOGIN_WINDOW_MS;
  const recentFailures = attempts
    .filter((a) => a.email.toLowerCase() === normalized && !a.success && a.attemptedAt >= windowStart)
    .sort((a, b) => a.attemptedAt - b.attemptedAt);

  if (recentFailures.length >= LOGIN_MAX_ATTEMPTS) {
    const oldest = recentFailures[0].attemptedAt;
    const retryAfterSeconds = Math.max(1, Math.ceil((oldest + LOGIN_WINDOW_MS - nowMs) / 1000));
    return { allowed: false, remaining: 0, retryAfterSeconds };
  }

  return {
    allowed: true,
    remaining: LOGIN_MAX_ATTEMPTS - recentFailures.length,
    retryAfterSeconds: 0,
  };
}
