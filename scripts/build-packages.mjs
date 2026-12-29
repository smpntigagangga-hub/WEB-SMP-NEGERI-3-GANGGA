import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { execFileSync } from 'node:child_process';
import JSZip from 'jszip';
import { CANONICAL_31_TABLES } from './generators/schemaTables.mjs';
import { generateCanvasHtml } from './generators/buildCanvasHtml.mjs';
import { buildSupabaseFiles } from './generators/buildSupabaseZip.mjs';
import { buildGasFiles } from './generators/buildGasZip.mjs';
import { buildCpanelFiles } from './generators/buildCpanelZip.mjs';

const OUT_DIR = path.resolve(process.cwd(), 'public/downloads');
const GEN_DIR = path.resolve(process.cwd(), 'src/generated');
fs.mkdirSync(OUT_DIR, { recursive: true });
fs.mkdirSync(GEN_DIR, { recursive: true });

function assertCondition(cond, msg) {
  if (!cond) {
    throw new Error('[AUDIT GAGAL] ' + msg);
  }
}

function checkJsSyntax(code, filename) {
  // Strip ES module import/export keywords lightly for vm.Script parse check
  const transformed = code
    .replace(/^\s*import\s+[\s\S]*?from\s+['"][^'"]+['"];?/gm, '')
    .replace(/^\s*export\s+default\s+/gm, '')
    .replace(/^\s*export\s+(?=(const|let|var|function|async|class))/gm, '');
  try {
    new vm.Script(transformed, { filename });
  } catch (err) {
    throw new Error(`[AUDIT JS SINTAKS] ${filename}: ${err.message}`);
  }
}

function checkPhpSyntaxBasic(code, filename) {
  assertCondition(code.includes('<?php'), `${filename} tidak memiliki pembuka <?php`);
  // Check balanced curly braces outside strings
  let depth = 0;
  let inSingle = false;
  let inDouble = false;
  for (let i = 0; i < code.length; i += 1) {
    const ch = code[i];
    const prev = code[i - 1];
    if (ch === "'" && !inDouble && prev !== '\\') inSingle = !inSingle;
    else if (ch === '"' && !inSingle && prev !== '\\') inDouble = !inDouble;
    else if (!inSingle && !inDouble) {
      if (ch === '{') depth += 1;
      else if (ch === '}') depth -= 1;
    }
  }
  assertCondition(depth === 0, `${filename} memiliki kurung kurawal tidak seimbang (delta=${depth})`);
}

function hasPhpCli() {
  try {
    execFileSync('php', ['-v'], { stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
}

async function writeZip(zipPath, filesMap) {
  // Use Python's standard zipfile writer for maximum compatibility with
  // Windows Explorer, WinRAR, 7-Zip, macOS Archive Utility, Android, and cPanel.
  const entries = Object.entries(filesMap).map(([relPath, content]) => ({
    path: String(relPath).replace(/\\/g, '/').replace(/^\/+/, ''),
    content: String(content),
  }));

  try {
    const tmpJson = `${zipPath}.entries.json`;
    fs.writeFileSync(tmpJson, JSON.stringify(entries), 'utf8');
    execFileSync(
      'python3',
      [
        '-c',
        `
import json, sys, zipfile, time
out_path, in_json = sys.argv[1], sys.argv[2]
with open(in_json, 'r', encoding='utf-8') as f:
    entries = json.load(f)
now = time.localtime()[:6]
with zipfile.ZipFile(out_path, 'w', compression=zipfile.ZIP_DEFLATED, compresslevel=9) as zf:
    dirs_seen = set()
    for item in entries:
        rel = item['path']
        parts = rel.split('/')
        for i in range(1, len(parts)):
            d = '/'.join(parts[:i]) + '/'
            if d not in dirs_seen:
                dirs_seen.add(d)
                di = zipfile.ZipInfo(d, date_time=now)
                di.create_system = 0
                di.compress_type = zipfile.ZIP_STORED
                di.external_attr = 0x10
                zf.writestr(di, b'')
        data = item['content'].encode('utf-8')
        zi = zipfile.ZipInfo(rel, date_time=now)
        zi.create_system = 0
        zi.flag_bits = 0
        zi.compress_type = zipfile.ZIP_DEFLATED if len(data) > 0 else zipfile.ZIP_STORED
        zi.external_attr = 0x20
        zf.writestr(zi, data)
with zipfile.ZipFile(out_path, 'r') as zf:
    bad = zf.testzip()
    if bad is not None:
        raise SystemExit(f'ZIP corrupt entry: {bad}')
`,
        zipPath,
        tmpJson,
      ],
      { stdio: 'pipe' },
    );
    fs.unlinkSync(tmpJson);
  } catch {
    const zip = new JSZip();
    for (const item of entries) {
      zip.file(item.path, item.content, { unixPermissions: '644' });
    }
    const buffer = await zip.generateAsync({
      type: 'nodebuffer',
      platform: 'DOS',
      compression: 'DEFLATE',
      compressionOptions: { level: 6 },
    });
    fs.writeFileSync(zipPath, buffer);
  }

  return fs.statSync(zipPath).size;
}

async function main() {
  console.log('=== Membangun & Mengaudit 4 Paket Keluaran School Portal CMS v1.0 Fix ===');

  // 1. Canvas Standalone HTML5
  const canvasHtml = generateCanvasHtml();
  const scriptMatches = [...canvasHtml.matchAll(/<script>([\s\S]*?)<\/script>/g)];
  assertCondition(scriptMatches.length === 1, 'Canvas HTML harus berisi blok inline <script> utama');
  checkJsSyntax(scriptMatches[0][1], 'school-portal-cms-canvas.html');
  const canvasPath = path.join(OUT_DIR, 'school-portal-cms-canvas.html');
  fs.writeFileSync(canvasPath, canvasHtml, 'utf8');
  const canvasSize = Buffer.byteLength(canvasHtml, 'utf8');
  console.log(`✓ Output 1: school-portal-cms-canvas.html (${canvasSize} bytes, JS valid)`);

  // 2. Supabase + GitHub Pages ZIP
  const supabaseFiles = buildSupabaseFiles();
  for (const [file, content] of Object.entries(supabaseFiles)) {
    if (file.endsWith('.js')) checkJsSyntax(content, `supabase/${file}`);
  }
  const pgSql = supabaseFiles['supabase/schema_postgresql.sql'];
  for (const table of CANONICAL_31_TABLES) {
    assertCondition(
      pgSql.includes(`public.${table}`),
      `PostgreSQL schema kehilangan tabel: ${table}`,
    );
  }
  assertCondition(pgSql.includes('ENABLE ROW LEVEL SECURITY'), 'RLS PostgreSQL harus aktif');
  assertCondition(pgSql.includes("'ppdb-documents'"), 'Bucket privat ppdb-documents harus ada');
  const supabaseZipPath = path.join(OUT_DIR, 'school-portal-cms-supabase-github.zip');
  const supabaseSize = await writeZip(supabaseZipPath, supabaseFiles);
  console.log(
    `✓ Output 2: school-portal-cms-supabase-github.zip (${Object.keys(supabaseFiles).length} files, ${supabaseSize} bytes, 31 tabel + RLS valid)`,
  );

  // 3. Google Apps Script (GAS) ZIP
  const gasFiles = buildGasFiles();
  for (const [file, content] of Object.entries(gasFiles)) {
    if (file.endsWith('.gs')) checkJsSyntax(content, `gas/${file}`);
  }
  const gasDb = gasFiles['Database.gs'];
  for (const table of CANONICAL_31_TABLES) {
    assertCondition(gasDb.includes(`"${table}"`), `GAS Database.gs kehilangan sheet: ${table}`);
  }
  assertCondition(gasDb.includes('LockService.getScriptLock()'), 'GAS wajib menggunakan LockService');
  assertCondition(gasDb.includes('CacheService.getScriptCache()'), 'GAS wajib menggunakan CacheService');
  assertCondition(gasFiles['Auth.gs'].includes('SHA_256'), 'GAS Auth wajib memakai SHA-256 + salt');
  const gasZipPath = path.join(OUT_DIR, 'school-portal-cms-gas.zip');
  const gasSize = await writeZip(gasZipPath, gasFiles);
  console.log(
    `✓ Output 3: school-portal-cms-gas.zip (${Object.keys(gasFiles).length} files, ${gasSize} bytes, 31 sheet + LockService valid)`,
  );

  // 4. Hosting cPanel + MySQL ZIP
  const cpanelFiles = buildCpanelFiles();
  const phpBinaryAvailable = hasPhpCli();
  const tmpPhpDir = path.resolve(process.cwd(), '.tmp_php_lint');
  if (phpBinaryAvailable) fs.mkdirSync(tmpPhpDir, { recursive: true });

  let coreCount = 0;
  let pubCtrlCount = 0;
  let admCtrlCount = 0;
  let modelCount = 0;
  let docsCount = 0;

  for (const [file, content] of Object.entries(cpanelFiles)) {
    if (file.startsWith('app/Core/')) coreCount += 1;
    if (file.startsWith('app/Controllers/Public/')) pubCtrlCount += 1;
    if (file.startsWith('app/Controllers/Admin/')) admCtrlCount += 1;
    if (file.startsWith('app/Models/')) modelCount += 1;
    if (file.startsWith('docs/')) docsCount += 1;

    if (file.endsWith('.php')) {
      checkPhpSyntaxBasic(content, `cpanel/${file}`);
      if (file.startsWith('app/Views/')) {
        // Ensure zero hardcoded root paths in href="/..." or src="/..."
        assertCondition(
          !/\b(?:href|src|action)=["']\/(?!\/)/.test(content),
          `Ditemukan path root hardcoded pada view ${file}`,
        );
      }
      if (phpBinaryAvailable) {
        const tmpFile = path.join(tmpPhpDir, file.replace(/\//g, '__'));
        fs.writeFileSync(tmpFile, content, 'utf8');
        execFileSync('php', ['-l', tmpFile], { stdio: 'pipe' });
      }
    }
    if (file.endsWith('.js')) checkJsSyntax(content, `cpanel/${file}`);
  }
  if (phpBinaryAvailable) fs.rmSync(tmpPhpDir, { recursive: true, force: true });

  assertCondition(coreCount === 14, `Expected 14 Core classes, got ${coreCount}`);
  assertCondition(pubCtrlCount === 6, `Expected 6 Public controllers, got ${pubCtrlCount}`);
  assertCondition(admCtrlCount === 28, `Expected 28 Admin controllers, got ${admCtrlCount}`);
  assertCondition(modelCount === 29, `Expected 29 Models, got ${modelCount}`);
  assertCondition(docsCount === 6, `Expected 6 Docs files, got ${docsCount}`);

  const mySql = cpanelFiles['database/school_portal_cms_final.sql'];
  for (const table of CANONICAL_31_TABLES) {
    assertCondition(
      mySql.includes(`CREATE TABLE IF NOT EXISTS ${table}`),
      `MySQL schema kehilangan tabel: ${table}`,
    );
  }
  assertCondition(
    cpanelFiles['app/Core/Database.php'].includes("cfg['dbname']") &&
      cpanelFiles['app/Core/Database.php'].includes("cfg['database']"),
    'Database.php wajib mendukung kunci dbname maupun database',
  );
  assertCondition(
    cpanelFiles['app/Core/Router.php'].includes('Security::verifyCsrf()'),
    'CSRF wajib aktif pada seluruh POST di Router.php',
  );

  const cpanelZipPath = path.join(OUT_DIR, 'school-portal-cms-cpanel-mysql.zip');
  const cpanelSize = await writeZip(cpanelZipPath, cpanelFiles);
  console.log(
    `✓ Output 4: school-portal-cms-cpanel-mysql.zip (${Object.keys(cpanelFiles).length} files, ${cpanelSize} bytes, 14 Core / 6 Pub / 28 Adm / 29 Models / 31 Tables valid)`,
  );

  // Write manifest.json for DeliverablesHub UI
  const manifest = {
    generatedAt: new Date().toISOString(),
    version: '1.0 Fix',
    tablesCount: CANONICAL_31_TABLES.length,
    phpLintedWithCli: phpBinaryAvailable,
    packages: [
      {
        id: 'canvas',
        fileName: 'school-portal-cms-canvas.html',
        title: 'Aplikasi Single-File Gemini Canvas',
        stack: 'HTML5 · Bootstrap 5 · Chart.js · localStorage',
        description:
          'Aplikasi satu berkas HTML5 siap buka langsung di browser atau Gemini Canvas tanpa server, lengkap dengan seed data, 5 role RBAC, PPDB Online, Backup JSON, CSV, dan Print-to-PDF.',
        highlights: [
          'Header 2 baris desktop + auto-dropdown Lainnya (>8 menu)',
          'Mobile Offcanvas Drawer Bootstrap 5 scrollable mulus',
          '5 Role Switcher RBAC + Backup/Restore JSON & Reset Demo',
        ],
        fileCount: 1,
        sizeBytes: canvasSize,
        auditPassed: true,
        sampleFiles: ['school-portal-cms-canvas.html'],
      },
      {
        id: 'supabase',
        fileName: 'school-portal-cms-supabase-github.zip',
        title: 'Paket 1 — Mode Supabase + GitHub Pages',
        stack: 'Vanilla ES Modules · PostgreSQL 31 Tabel · RLS · Signed URL',
        description:
          'Frontend statis tanpa build step siap push ke GitHub Pages (root maupun subfolder repo), terhubung ke Supabase Auth, PostgreSQL 31 tabel + RLS, dan 2 bucket Storage aman.',
        highlights: [
          'supabase/schema_postgresql.sql (31 tabel multi-school + RLS 5 role)',
          'Bucket public-media & ppdb-documents privat (Signed URL)',
          'Konfigurasi 1 file (js/config.js) + README_SUPABASE_GITHUB.md',
        ],
        fileCount: Object.keys(supabaseFiles).length,
        sizeBytes: supabaseSize,
        auditPassed: true,
        sampleFiles: Object.keys(supabaseFiles),
      },
      {
        id: 'gas',
        fileName: 'school-portal-cms-gas.zip',
        title: 'Paket 2 — Mode Google Apps Script (GAS)',
        stack: 'Google Apps Script · 31 Google Sheets · Google Drive',
        description:
          'Backend modular 8 file .gs dengan setupDatabase() otomatis 31 tab Google Sheets, LockService, CacheService, SHA-256+salt auth, rate limiting, dan folder privat Drive untuk berkas PPDB.',
        highlights: [
          '8 modul .gs terpisah + appsscript.json + HtmlService template',
          'setupDatabase() otomatis 31 sheet + LockService & CacheService',
          'Folder Drive publik & privat PPDB + panduan Editor & clasp',
        ],
        fileCount: Object.keys(gasFiles).length,
        sizeBytes: gasSize,
        auditPassed: true,
        sampleFiles: Object.keys(gasFiles),
      },
      {
        id: 'cpanel',
        fileName: 'school-portal-cms-cpanel-mysql.zip',
        title: 'Paket 3 — Mode Hosting cPanel + MySQL',
        stack: 'PHP Native 8.x · MySQL 8.x InnoDB · PDO · Zero Composer',
        description:
          'MVC PHP Native lengkap tanpa framework/Composer: 14 kelas Core, 6 Public + 28 Admin Controllers, 29 Models, 31 tabel MySQL, install.php otomatis, kompatibel root & subfolder cPanel.',
        highlights: [
          '14 Core (PDO, CSRF, GD Thumbnail, Excel ZipArchive, Pure-PHP PDF, Backup SQL)',
          '6 Public + 28 Admin Controllers + 29 Models + 0 path root hardcoded',
          'install.php (storage/installed.lock) + .htaccess hardening + 6 panduan docs/',
        ],
        fileCount: Object.keys(cpanelFiles).length,
        sizeBytes: cpanelSize,
        auditPassed: true,
        sampleFiles: [
          'index.php',
          'install.php',
          '.htaccess',
          'config/app.php',
          'config/database.php',
          'database/school_portal_cms_final.sql',
          'app/Core/Database.php (+13 kelas Core lainnya)',
          'app/Controllers/Public/ (6 Controllers)',
          'app/Controllers/Admin/ (28 Controllers)',
          'app/Models/ (29 Models)',
          'uploads/.htaccess & storage/ppdb/.htaccess',
          'docs/ (6 file panduan lengkap)',
        ],
      },
    ],
  };

  fs.writeFileSync(path.join(OUT_DIR, 'manifest.json'), JSON.stringify(manifest, null, 2), 'utf8');
  fs.writeFileSync(
    path.join(GEN_DIR, 'packageSources.json'),
    JSON.stringify({
      manifest,
      files: {
        canvas: { 'school-portal-cms-canvas.html': canvasHtml },
        supabase: supabaseFiles,
        gas: gasFiles,
        cpanel: cpanelFiles,
      },
    }),
    'utf8',
  );
  console.log('✓ Audit Integritas & Sintaks Lulus 100%! Manifes disimpan ke public/downloads/manifest.json & src/generated/packageSources.json');
}

main().catch((err) => {
  console.error(err.message || err);
  process.exit(1);
});
