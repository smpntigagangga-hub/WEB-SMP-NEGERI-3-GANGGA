import { CANONICAL_31_TABLES } from './schemaTables.mjs';

export function buildGasFiles() {
  return {
    'appsscript.json': JSON.stringify(
      {
        timeZone: 'Asia/Jakarta',
        dependencies: {},
        exceptionLogging: 'STACKDRIVER',
        runtimeVersion: 'V8',
        webapp: {
          executeAs: 'USER_DEPLOYING',
          access: 'ANYONE_ANONYMOUS',
        },
      },
      null,
      2,
    ),
    'Code.gs': `/**
 * School Portal CMS v1.0 Fix — Google Apps Script Web App Router
 */
function doGet(e) {
  var action = (e && e.parameter && e.parameter.action) || '';
  if (action === 'api_bootstrap') {
    return jsonResponse({ ok: true, data: getPublicBootstrapData() });
  }
  if (action === 'ppdb_private_file') {
    return handlePrivatePpdbFileRequest(e.parameter);
  }
  var tpl = HtmlService.createTemplateFromFile('index');
  return tpl
    .evaluate()
    .setTitle('School Portal CMS v1.0 Fix — Google Apps Script')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL)
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

function include(filename) {
  return HtmlService.createHtmlOutputFromFile(filename).getContent();
}

function doPost(e) {
  try {
    var payload = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    var action = payload.action || '';
    switch (action) {
      case 'login':
        return jsonResponse(authLogin(payload.email, payload.password));
      case 'logout':
        return jsonResponse(authLogout(payload.token));
      case 'ppdb_register':
        return jsonResponse(ppdbSubmitApplication(payload.data));
      case 'ppdb_check_status':
        return jsonResponse(ppdbCheckStatus(payload.registrationNumber, payload.pin));
      case 'admin_update_identity':
        requireRole(payload.token, ['super_admin', 'admin_sekolah']);
        return jsonResponse(cmsUpdateIdentity(payload.data, payload.token));
      case 'admin_save_cms':
        requireRole(payload.token, ['super_admin', 'admin_sekolah', 'editor']);
        return jsonResponse(cmsSaveRecord(payload.sheetName, payload.record, payload.token));
      case 'admin_save_master':
        requireRole(payload.token, ['super_admin', 'admin_sekolah', 'operator']);
        return jsonResponse(schoolDataSaveRecord(payload.sheetName, payload.record, payload.token));
      case 'admin_ppdb_verify':
        requireRole(payload.token, ['super_admin', 'admin_sekolah', 'panitia_ppdb']);
        return jsonResponse(ppdbUpdateStatus(payload.applicantId, payload.status, payload.notes, payload.token));
      case 'admin_backup_export':
        requireRole(payload.token, ['super_admin']);
        return jsonResponse(backupExportAllSheets());
      default:
        return jsonResponse({ ok: false, error: 'Endpoint tidak dikenali.' });
    }
  } catch (err) {
    return jsonResponse({ ok: false, error: String(err.message || err) });
  }
}

function jsonResponse(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
`,
    'Database.gs': `/**
 * Database.gs — Inisialisasi 31 Sheet Google Sheets + LockService + CacheService
 */
var ALL_31_SHEETS = ${JSON.stringify(CANONICAL_31_TABLES)};

var SHEET_HEADERS = {
  schools: ['id','name','level','npsn','accreditation','tagline','primary_color','accent_color','dark_color','address','phone','email','principal_name','principal_greeting','updated_at'],
  roles: ['id','code','name','description'],
  permissions: ['id','code','module','description'],
  role_permissions: ['role_id','permission_id'],
  users: ['id','school_id','role_code','name','email','salt','password_hash','status','last_login_at'],
  login_attempts: ['id','email','attempted_at','success'],
  settings: ['id','school_id','setting_key','setting_value','updated_at'],
  school_profiles: ['id','school_id','overview','history','vision','mission_json','structure_json','academic_program'],
  teachers: ['id','school_id','nip','nuptk','name','gender','subject','education','employment_status','phone'],
  staff: ['id','school_id','nip','nuptk','name','gender','position','unit','employment_status','phone'],
  classes: ['id','school_id','code','name','grade_level','major','homeroom_teacher','capacity','student_count','academic_year'],
  students: ['id','school_id','nisn','nis','name','gender','class_name','grade_level','status','parent_phone'],
  news_categories: ['id','school_id','name','slug'],
  news: ['id','school_id','category_id','title','slug','excerpt','content','thumbnail_url','status','published_at','views'],
  announcements: ['id','school_id','title','category','content','published_at','expires_at','is_pinned'],
  pages: ['id','school_id','slug','title','content','status','updated_at'],
  menus: ['id','school_id','parent_id','label','target_page','sort_order','is_active'],
  sliders: ['id','school_id','title','subtitle','image_url','cta_label','cta_target','sort_order','is_active'],
  agendas: ['id','school_id','title','agenda_type','start_date','end_date','location','description'],
  achievements: ['id','school_id','title','student_or_team','category','level','rank_label','year','organizer'],
  extracurriculars: ['id','school_id','name','coach','schedule','location','member_count','description'],
  facilities: ['id','school_id','code','name','category','quantity','condition','capacity','notes'],
  galleries: ['id','school_id','title','description','cover_url','event_date','media_type','youtube_url'],
  gallery_images: ['id','school_id','gallery_id','title','image_url','thumbnail_url','caption'],
  documents: ['id','school_id','title','category','file_name','drive_file_id','downloads','uploaded_at'],
  ppdb_periods: ['id','school_id','academic_year','title','is_open','start_date','end_date','total_quota','tracks_json'],
  ppdb_applicants: ['id','school_id','period_id','registration_number','pin_hash','full_name','nisn','gender','origin_school','track','average_score','parent_name','phone','status','verification_notes','created_at'],
  ppdb_documents: ['id','school_id','applicant_id','doc_type','drive_file_id','original_name','verified','uploaded_at'],
  ppdb_results: ['id','school_id','period_id','applicant_id','final_score','ranking','decision','published_at'],
  visitor_logs: ['id','school_id','visit_date','page_path','device_type'],
  activity_logs: ['id','school_id','user_name','role_code','action','module','detail','created_at']
};

function getSpreadsheet() {
  var props = PropertiesService.getScriptProperties();
  var ssId = props.getProperty('PORTAL_SPREADSHEET_ID');
  if (ssId) return SpreadsheetApp.openById(ssId);
  var ss = SpreadsheetApp.create('School Portal CMS v1.0 Fix Database');
  props.setProperty('PORTAL_SPREADSHEET_ID', ss.getId());
  return ss;
}

function setupDatabase() {
  var lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    var ss = getSpreadsheet();
    ALL_31_SHEETS.forEach(function (name) {
      var sheet = ss.getSheetByName(name) || ss.insertSheet(name);
      var headers = SHEET_HEADERS[name] || ['id'];
      if (sheet.getLastRow() === 0) {
        sheet.appendRow(headers);
      }
    });
    seedInitialGasData(ss);
    CacheService.getScriptCache().remove('portal_bootstrap_v1');
    return { ok: true, spreadsheetUrl: ss.getUrl(), tables: ALL_31_SHEETS.length };
  } finally {
    lock.releaseLock();
  }
}

function seedInitialGasData(ss) {
  var schoolSheet = ss.getSheetByName('schools');
  if (schoolSheet.getLastRow() <= 1) {
    schoolSheet.appendRow([1, 'SMA Negeri 1 Nusantara', 'SMA', '20219876', 'A (Unggul)', 'Unggul dalam Prestasi & Karakter', '#1d4ed8', '#38bdf8', '#0f172a', 'Jl. Pendidikan Raya No. 45', '(022) 720-4589', 'info@sman1nusantara.sch.id', 'Dr. Hendra Wijaya, M.Pd.', 'Selamat datang di portal resmi sekolah kami.', new Date().toISOString()]);
  }
  var usersSheet = ss.getSheetByName('users');
  if (usersSheet.getLastRow() <= 1) {
    var salt = Utilities.getUuid();
    var hash = hashPasswordWithSalt('AdminSekolah#2026', salt);
    usersSheet.appendRow([1, 1, 'super_admin', 'Super Admin', 'smpntigagangga@gmail.com', salt, hash, 'Aktif', '']);
  }
}

function readSheetObjects(sheetName) {
  var ss = getSpreadsheet();
  var sheet = ss.getSheetByName(sheetName);
  if (!sheet || sheet.getLastRow() <= 1) return [];
  var values = sheet.getDataRange().getValues();
  var headers = values[0];
  return values.slice(1).map(function (row) {
    var obj = {};
    headers.forEach(function (h, i) { obj[h] = row[i]; });
    return obj;
  });
}

function appendSheetObject(sheetName, record) {
  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    var ss = getSpreadsheet();
    var sheet = ss.getSheetByName(sheetName);
    var headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
    record.id = sheet.getLastRow();
    var row = headers.map(function (h) { return record[h] !== undefined ? record[h] : ''; });
    sheet.appendRow(row);
    CacheService.getScriptCache().remove('portal_bootstrap_v1');
    return record;
  } finally {
    lock.releaseLock();
  }
}
`,
    'Auth.gs': `/**
 * Auth.gs — SHA-256 + Salt, Token Sesi Aman, Rate Limiting (5x/15m), 5-Role RBAC
 */
function hashPasswordWithSalt(password, salt) {
  var raw = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, salt + ':' + password);
  return raw.map(function (b) { return ('0' + ((b + 256) % 256).toString(16)).slice(-2); }).join('');
}

function checkGasRateLimit(email) {
  var cache = CacheService.getScriptCache();
  var key = 'rl_' + String(email || '').toLowerCase();
  var count = Number(cache.get(key) || '0');
  if (count >= 5) throw new Error('Terlalu banyak percobaan login gagal (maks. 5x / 15 menit).');
  return { key: key, count: count };
}

function authLogin(email, password) {
  var rl = checkGasRateLimit(email);
  var users = readSheetObjects('users');
  var user = users.filter(function (u) {
    return String(u.email).toLowerCase() === String(email || '').toLowerCase() && u.status === 'Aktif';
  })[0];

  var cache = CacheService.getScriptCache();
  if (!user || hashPasswordWithSalt(password, user.salt) !== user.password_hash) {
    cache.put(rl.key, String(rl.count + 1), 900);
    appendSheetObject('login_attempts', { email: email, attempted_at: new Date().toISOString(), success: false });
    return { ok: false, error: 'Email atau kata sandi tidak valid.' };
  }

  cache.remove(rl.key);
  var token = Utilities.getUuid() + '-' + Utilities.getUuid();
  var sessionObj = { userId: user.id, name: user.name, email: user.email, roleCode: user.role_code };
  cache.put('sess_' + token, JSON.stringify(sessionObj), 7200);
  appendSheetObject('activity_logs', { school_id: 1, user_name: user.name, role_code: user.role_code, action: 'LOGIN', module: 'Auth', detail: 'Login GAS berhasil', created_at: new Date().toISOString() });
  return { ok: true, token: token, user: sessionObj };
}

function authLogout(token) {
  if (token) CacheService.getScriptCache().remove('sess_' + token);
  return { ok: true };
}

function requireRole(token, allowedRoles) {
  if (!token) throw new Error('Sesi tidak ditemukan. Silakan login terlebih dahulu.');
  var raw = CacheService.getScriptCache().get('sess_' + token);
  if (!raw) throw new Error('Sesi telah berakhir. Silakan login kembali.');
  var session = JSON.parse(raw);
  if (allowedRoles.indexOf(session.roleCode) === -1) {
    throw new Error('Akses ditolak: peran ' + session.roleCode + ' tidak berwenang.');
  }
  return session;
}
`,
    'CmsService.gs': `function getPublicBootstrapData() {
  var cache = CacheService.getScriptCache();
  var cached = cache.get('portal_bootstrap_v1');
  if (cached) return JSON.parse(cached);
  var data = {
    school: readSheetObjects('schools')[0] || {},
    menus: readSheetObjects('menus'),
    news: readSheetObjects('news'),
    announcements: readSheetObjects('announcements'),
    agendas: readSheetObjects('agendas'),
    ppdbPeriods: readSheetObjects('ppdb_periods')
  };
  cache.put('portal_bootstrap_v1', JSON.stringify(data), 120);
  return data;
}

function cmsUpdateIdentity(data, token) {
  var session = requireRole(token, ['super_admin', 'admin_sekolah']);
  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    var sheet = getSpreadsheet().getSheetByName('schools');
    var headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
    var row = headers.map(function (h, idx) {
      if (h === 'id') return 1;
      if (h === 'updated_at') return new Date().toISOString();
      return data[h] !== undefined ? data[h] : sheet.getRange(2, idx + 1).getValue();
    });
    sheet.getRange(2, 1, 1, headers.length).setValues([row]);
    CacheService.getScriptCache().remove('portal_bootstrap_v1');
    appendSheetObject('activity_logs', { school_id: 1, user_name: session.name, role_code: session.roleCode, action: 'UBAH', module: 'Identitas', detail: 'Update identitas sekolah', created_at: new Date().toISOString() });
    return { ok: true };
  } finally {
    lock.releaseLock();
  }
}

function cmsSaveRecord(sheetName, record, token) {
  var allowed = ['pages','menus','sliders','news','news_categories','announcements','agendas','galleries','documents'];
  if (allowed.indexOf(sheetName) === -1) throw new Error('Sheet CMS tidak valid.');
  var session = requireRole(token, ['super_admin', 'admin_sekolah', 'editor']);
  var saved = appendSheetObject(sheetName, record);
  appendSheetObject('activity_logs', { school_id: 1, user_name: session.name, role_code: session.roleCode, action: 'TAMBAH', module: sheetName, detail: 'Simpan data CMS', created_at: new Date().toISOString() });
  return { ok: true, data: saved };
}
`,
    'SchoolDataService.gs': `function schoolDataSaveRecord(sheetName, record, token) {
  var allowed = ['teachers','staff','students','classes','achievements','extracurriculars','facilities'];
  if (allowed.indexOf(sheetName) === -1) throw new Error('Sheet data sekolah tidak valid.');
  var session = requireRole(token, ['super_admin', 'admin_sekolah', 'operator']);
  if (sheetName === 'students' && !/^\\d{10}$/.test(String(record.nisn || ''))) {
    throw new Error('NISN wajib 10 digit angka.');
  }
  var saved = appendSheetObject(sheetName, record);
  appendSheetObject('activity_logs', { school_id: 1, user_name: session.name, role_code: session.roleCode, action: 'TAMBAH', module: sheetName, detail: 'Simpan data master sekolah', created_at: new Date().toISOString() });
  return { ok: true, data: saved };
}
`,
    'PpdbService.gs': `function ppdbSubmitApplication(data) {
  if (!data || !data.full_name || !/^\\d{10}$/.test(String(data.nisn || ''))) {
    throw new Error('Nama lengkap dan NISN 10 digit wajib diisi.');
  }
  var existing = readSheetObjects('ppdb_applicants');
  var regNo = 'PPDB-' + new Date().getFullYear() + '-' + ('0000' + (existing.length + 1)).slice(-4);
  var pin = String(Math.floor(100000 + Math.random() * 900000));
  var saved = appendSheetObject('ppdb_applicants', {
    school_id: 1,
    period_id: 1,
    registration_number: regNo,
    pin_hash: hashPasswordWithSalt(pin, regNo),
    full_name: data.full_name,
    nisn: data.nisn,
    gender: data.gender || 'L',
    origin_school: data.origin_school || '',
    track: data.track || 'Zonasi',
    average_score: Number(data.average_score || 0),
    parent_name: data.parent_name || '',
    phone: data.phone || '',
    status: 'Menunggu verifikasi',
    verification_notes: 'Pendaftaran diterima.',
    created_at: new Date().toISOString()
  });
  return { ok: true, registrationNumber: regNo, pin: pin, applicant: saved };
}

function ppdbCheckStatus(regNo, pin) {
  var rows = readSheetObjects('ppdb_applicants');
  var expectedHash = hashPasswordWithSalt(String(pin || ''), String(regNo || ''));
  var found = rows.filter(function (r) {
    return String(r.registration_number) === String(regNo) && String(r.pin_hash) === expectedHash;
  })[0];
  if (!found) return { ok: false, error: 'Nomor Pendaftaran atau PIN tidak cocok.' };
  return { ok: true, data: { registration_number: found.registration_number, full_name: found.full_name, track: found.track, status: found.status, verification_notes: found.verification_notes } };
}

function ppdbUpdateStatus(applicantId, status, notes, token) {
  var validStatuses = ['Menunggu verifikasi','Perlu perbaikan dokumen','Terverifikasi','Lulus seleksi','Tidak lulus','Daftar ulang'];
  if (validStatuses.indexOf(status) === -1) throw new Error('Status PPDB tidak valid.');
  var session = requireRole(token, ['super_admin', 'admin_sekolah', 'panitia_ppdb']);
  var sheet = getSpreadsheet().getSheetByName('ppdb_applicants');
  var values = sheet.getDataRange().getValues();
  var headers = values[0];
  var statusCol = headers.indexOf('status') + 1;
  var notesCol = headers.indexOf('verification_notes') + 1;
  for (var i = 1; i < values.length; i++) {
    if (String(values[i][0]) === String(applicantId)) {
      sheet.getRange(i + 1, statusCol).setValue(status);
      sheet.getRange(i + 1, notesCol).setValue(notes || '');
      appendSheetObject('activity_logs', { school_id: 1, user_name: session.name, role_code: session.roleCode, action: 'VERIFIKASI', module: 'PPDB', detail: 'Update status ID ' + applicantId + ' -> ' + status, created_at: new Date().toISOString() });
      return { ok: true };
    }
  }
  return { ok: false, error: 'Pendaftar tidak ditemukan.' };
}
`,
    'MediaService.gs': `/**
 * MediaService.gs — Google Drive Folder Publik & Folder Privat PPDB Terotorisasi
 */
function ensureDriveFolder(propKey, folderName, isPublic) {
  var props = PropertiesService.getScriptProperties();
  var folderId = props.getProperty(propKey);
  if (folderId) {
    try { return DriveApp.getFolderById(folderId); } catch (e) {}
  }
  var folder = DriveApp.createFolder(folderName);
  if (isPublic) {
    folder.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  } else {
    folder.setSharing(DriveApp.Access.PRIVATE, DriveApp.Permission.NONE);
  }
  props.setProperty(propKey, folder.getId());
  return folder;
}

function uploadPublicDriveFile(base64Data, mimeType, fileName) {
  var folder = ensureDriveFolder('DRIVE_PUBLIC_FOLDER_ID', 'SchoolPortal_Public_Media', true);
  var blob = Utilities.newBlob(Utilities.base64Decode(base64Data), mimeType, fileName);
  var file = folder.createFile(blob);
  return { fileId: file.getId(), url: 'https://drive.google.com/uc?id=' + file.getId() };
}

function uploadPrivatePpdbFile(base64Data, mimeType, fileName) {
  var folder = ensureDriveFolder('DRIVE_PPDB_PRIVATE_FOLDER_ID', 'SchoolPortal_PPDB_Private', false);
  var blob = Utilities.newBlob(Utilities.base64Decode(base64Data), mimeType, fileName);
  var file = folder.createFile(blob);
  return { fileId: file.getId() };
}

function handlePrivatePpdbFileRequest(params) {
  requireRole(params.token, ['super_admin', 'admin_sekolah', 'panitia_ppdb']);
  var file = DriveApp.getFileById(params.fileId);
  return jsonResponse({
    ok: true,
    name: file.getName(),
    mimeType: file.getMimeType(),
    base64: Utilities.base64Encode(file.getBlob().getBytes())
  });
}
`,
    'BackupService.gs': `function backupExportAllSheets() {
  var snapshot = {};
  ALL_31_SHEETS.forEach(function (name) {
    snapshot[name] = readSheetObjects(name);
  });
  return { ok: true, exportedAt: new Date().toISOString(), tablesCount: ALL_31_SHEETS.length, data: snapshot };
}
`,
    'styles.html': `<style>
  :root { --primary:#1d4ed8; --accent:#38bdf8; --dark:#0f172a; --bg:#f8fafc; }
  body { font-family: 'Plus Jakarta Sans', system-ui, sans-serif; background: var(--bg); color: var(--dark); }
  .offcanvas.offcanvas-end { z-index: 1055 !important; }
  .offcanvas-body { overflow-y: auto; -webkit-overflow-scrolling: touch; overscroll-behavior: contain; }
</style>`,
    'scripts.html': `<script>
  document.addEventListener('DOMContentLoaded', function () {
    google.script.run
      .withSuccessHandler(function (data) {
        var s = data.school || { name: 'SMA Negeri 1 Nusantara', level: 'SMA', npsn: '20219876', tagline: 'Portal Sekolah GAS' };
        document.getElementById('gas-school-name').textContent = s.name;
        document.getElementById('gas-school-meta').textContent = 'Jenjang ' + s.level + ' · NPSN ' + s.npsn;
        document.getElementById('gas-tagline').textContent = s.tagline;
      })
      .getPublicBootstrapData();
  });
</script>`,
    'index.html': `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;600;700&display=swap" rel="stylesheet" />
  <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css" rel="stylesheet" />
  <?!= include('styles'); ?>
</head>
<body>
  <header class="bg-white border-bottom py-3">
    <div class="container d-flex justify-content-between align-items-center">
      <div>
        <div class="fw-bold" id="gas-school-name">Memuat Portal Sekolah...</div>
        <div class="small text-muted" id="gas-school-meta">Google Apps Script Edition</div>
      </div>
      <span class="badge text-bg-primary">31 Sheet Terintegrasi</span>
    </div>
  </header>
  <main class="container py-5">
    <div class="p-5 rounded-3 text-white" style="background:#1d4ed8">
      <h1 class="h2 fw-bold">School Portal CMS v1.0 Fix</h1>
      <p class="mb-0" id="gas-tagline">Berjalan penuh di Google Apps Script + Google Sheets + Google Drive.</p>
    </div>
  </main>
  <script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/js/bootstrap.bundle.min.js"></script>
  <?!= include('scripts'); ?>
</body>
</html>`,
    'README_GAS.md': `# School Portal CMS v1.0 Fix — Mode Google Apps Script (GAS)

## Fitur Utama
- **31 Tab Google Sheets Otomatis** lewat fungsi \`setupDatabase()\`, dilindungi \`LockService\` & \`CacheService\`.
- **Keamanan Server-Side GAS**: Password SHA-256 + salt, sesi token \`CacheService\`, rate limiting login (5x/15 menit), dan validasi 5 peran RBAC.
- **Google Drive Terpisah**: Folder publik media & folder privat berkas PPDB yang hanya bisa diunduh lewat endpoint terotorisasi.

## Deploy via Apps Script Editor
1. Buka [script.google.com](https://script.google.com) -> **New Project**.
2. Salin seluruh file \`.gs\`, \`.html\`, dan \`appsscript.json\` dari paket ZIP ini.
3. Jalankan fungsi \`setupDatabase()\` satu kali untuk membuat Spreadsheet 31 sheet & akun Super Admin.
4. Klik **Deploy -> New Deployment -> Web app** (Execute as: *Me*, Who has access: *Anyone*).

## Deploy via \`clasp\`
\`\`\`bash
npm install -g @google/clasp
clasp login
clasp create --type webapp --title "School Portal CMS v1.0 Fix"
clasp push
clasp deploy
\`\`\`
`,
  };
}
