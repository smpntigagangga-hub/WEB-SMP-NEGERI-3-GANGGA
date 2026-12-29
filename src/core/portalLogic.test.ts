import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ADMIN_MENUS,
  canAccessMenu,
  checkLoginRateLimit,
  getAccessibleMenus,
  LOGIN_MAX_ATTEMPTS,
  LOGIN_WINDOW_MS,
} from './rbac';
import {
  escapeCsvCell,
  generatePpdbCredentials,
  hasDuplicateValue,
  parseCsv,
  parseYoutubeId,
  sanitizeHtml,
  sanitizeUrl,
  splitTopLevelMenus,
  toCsv,
  validateNip,
  validateNisn,
  validateNuptk,
} from './validators';
import { createSeedDatabase } from './seedData';

test('RBAC defines exactly 26 admin menus and enforces 5-role permissions', () => {
  assert.equal(ADMIN_MENUS.length, 26);
  assert.equal(getAccessibleMenus('super_admin').length, 26);
  assert.equal(canAccessMenu('super_admin', 'backup'), true);
  assert.equal(canAccessMenu('super_admin', 'pengguna'), true);

  assert.equal(canAccessMenu('admin_sekolah', 'identitas'), true);
  assert.equal(canAccessMenu('admin_sekolah', 'backup'), false);
  assert.equal(canAccessMenu('admin_sekolah', 'pengguna'), false);

  assert.equal(canAccessMenu('editor', 'berita'), true);
  assert.equal(canAccessMenu('editor', 'siswa'), false);
  assert.equal(canAccessMenu('editor', 'ppdb'), false);

  assert.equal(canAccessMenu('operator', 'guru'), true);
  assert.equal(canAccessMenu('operator', 'siswa'), true);
  assert.equal(canAccessMenu('operator', 'berita'), false);

  assert.equal(canAccessMenu('panitia_ppdb', 'ppdb'), true);
  assert.equal(canAccessMenu('panitia_ppdb', 'dashboard'), true);
  assert.equal(canAccessMenu('panitia_ppdb', 'identitas'), false);
  assert.equal(getAccessibleMenus('panitia_ppdb').length, 2);
});

test('Login rate limiter blocks after 5 failed attempts within 15 minutes', () => {
  const now = 1_700_000_000_000;
  const attempts = Array.from({ length: LOGIN_MAX_ATTEMPTS }, (_, idx) => ({
    email: 'admin@sekolah.sch.id',
    attemptedAt: now - (idx + 1) * 1000,
    success: false,
  }));

  const blocked = checkLoginRateLimit(attempts, 'admin@sekolah.sch.id', now);
  assert.equal(blocked.allowed, false);
  assert.equal(blocked.remaining, 0);
  assert.ok(blocked.retryAfterSeconds > 0);

  const afterWindow = checkLoginRateLimit(attempts, 'admin@sekolah.sch.id', now + LOGIN_WINDOW_MS + 1000);
  assert.equal(afterWindow.allowed, true);
  assert.equal(afterWindow.remaining, LOGIN_MAX_ATTEMPTS);
});

test('Desktop top-level menu splitter keeps max 8 primary items and moves remainder to overflow', () => {
  const seed = createSeedDatabase();
  const split = splitTopLevelMenus(seed.menus, 8);
  assert.equal(split.primary.length, 8);
  assert.equal(split.overflow.length, 4);
  assert.equal(split.overflow[0].label, 'Agenda');
  assert.ok(split.childrenByParent[2].length >= 5);
});

test('NIP, NUPTK, NISN validators and duplicate detector enforce integrity', () => {
  assert.equal(validateNip('197405141999031004').valid, true);
  assert.equal(validateNip('12345').valid, false);
  assert.equal(validateNuptk('4846752654200012').valid, true);
  assert.equal(validateNuptk('48467526').valid, false);
  assert.equal(validateNisn('0094512301').valid, true);
  assert.equal(validateNisn('ABC1234567').valid, false);

  const list = [{ id: 1, nisn: '0094512301' }];
  assert.equal(hasDuplicateValue(list, (x) => x.nisn, '0094512301'), true);
  assert.equal(hasDuplicateValue(list, (x) => x.nisn, '0094512301', (x) => x.id === 1), false);
});

test('YouTube ID parser, URL sanitizer, and HTML sanitizer neutralize unsafe inputs', () => {
  assert.equal(parseYoutubeId('https://www.youtube.com/watch?v=ysz5S6PUM-U'), 'ysz5S6PUM-U');
  assert.equal(parseYoutubeId('https://youtu.be/jNQXAC9IVRw?si=abc'), 'jNQXAC9IVRw');
  assert.equal(parseYoutubeId('invalid-url'), null);

  assert.equal(sanitizeUrl('javascript:alert(1)'), '#');
  assert.equal(sanitizeUrl('https://sman1nusantara.sch.id'), 'https://sman1nusantara.sch.id');

  const dirty = '<p onclick="alert(1)">Aman</p><script>evil()</script><a href="javascript:void(0)">Link</a>';
  const clean = sanitizeHtml(dirty);
  assert.equal(clean.includes('<script>'), false);
  assert.equal(clean.includes('onclick'), false);
  assert.equal(clean.includes('javascript:'), false);
  assert.equal(clean.includes('Aman'), true);
});

test('PPDB credentials generator creates unique registration numbers and 6-digit PINs', () => {
  const { registrationNumber, pin } = generatePpdbCredentials(['PPDB-2026-0001', 'PPDB-2026-0002'], 2026);
  assert.equal(registrationNumber, 'PPDB-2026-0003');
  assert.match(pin, /^\d{6}$/);
});

test('CSV serialization neutralizes formula injection and round-trips cleanly', () => {
  assert.equal(escapeCsvCell('=CMD()'), "'=CMD()");
  const csv = toCsv(['NISN', 'Nama'], [
    ['0094512301', 'Aditya, Putra'],
    ['0094512302', '=SUM(A1:A2)'],
  ]);
  const parsed = parseCsv(csv);
  assert.deepEqual(parsed.headers, ['NISN', 'Nama']);
  assert.equal(parsed.rows.length, 2);
  assert.equal(parsed.rows[0].Nama, 'Aditya, Putra');
  assert.equal(parsed.rows[1].Nama, '=SUM(A1:A2)');
});
