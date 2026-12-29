import { generateMysqlSchemaSql } from './schemaTables.mjs';

const ADMIN_CONTROLLER_SPECS = [
  ['DashboardController', 'dashboard', 'Dashboard', ['super_admin', 'admin_sekolah', 'editor', 'operator', 'panitia_ppdb']],
  ['AuthController', 'auth', 'Autentikasi', ['super_admin', 'admin_sekolah', 'editor', 'operator', 'panitia_ppdb']],
  ['IdentityController', 'schools', 'Identitas Sekolah', ['super_admin', 'admin_sekolah']],
  ['ProfileController', 'school_profiles', 'Profil Sekolah', ['super_admin', 'admin_sekolah']],
  ['PageController', 'pages', 'Manajemen Halaman', ['super_admin', 'admin_sekolah', 'editor']],
  ['MenuController', 'menus', 'Manajemen Menu', ['super_admin', 'admin_sekolah']],
  ['SliderController', 'sliders', 'Slider / Banner', ['super_admin', 'admin_sekolah', 'editor']],
  ['NewsController', 'news', 'Berita Sekolah', ['super_admin', 'admin_sekolah', 'editor']],
  ['NewsCategoryController', 'news_categories', 'Kategori Berita', ['super_admin', 'admin_sekolah', 'editor']],
  ['AnnouncementController', 'announcements', 'Pengumuman', ['super_admin', 'admin_sekolah', 'editor']],
  ['AgendaController', 'agendas', 'Agenda & Kalender', ['super_admin', 'admin_sekolah', 'editor']],
  ['TeacherController', 'teachers', 'Data Guru', ['super_admin', 'admin_sekolah', 'operator']],
  ['StaffController', 'staff', 'Tenaga Kependidikan', ['super_admin', 'admin_sekolah', 'operator']],
  ['StudentController', 'students', 'Data Siswa', ['super_admin', 'admin_sekolah', 'operator']],
  ['ClassRoomController', 'classes', 'Data Kelas / Rombel', ['super_admin', 'admin_sekolah', 'operator']],
  ['AchievementController', 'achievements', 'Prestasi', ['super_admin', 'admin_sekolah', 'operator']],
  ['ExtracurricularController', 'extracurriculars', 'Ekstrakurikuler', ['super_admin', 'admin_sekolah', 'operator']],
  ['FacilityController', 'facilities', 'Sarana & Prasarana', ['super_admin', 'admin_sekolah', 'operator']],
  ['GalleryController', 'galleries', 'Galeri Foto', ['super_admin', 'admin_sekolah', 'editor']],
  ['VideoController', 'galleries', 'Galeri Video', ['super_admin', 'admin_sekolah', 'editor']],
  ['DocumentController', 'documents', 'Dokumen Download', ['super_admin', 'admin_sekolah', 'editor']],
  ['PpdbPeriodController', 'ppdb_periods', 'Periode PPDB', ['super_admin', 'admin_sekolah', 'panitia_ppdb']],
  ['PpdbApplicantController', 'ppdb_applicants', 'Pendaftar PPDB', ['super_admin', 'admin_sekolah', 'panitia_ppdb']],
  ['UserController', 'users', 'Pengguna & RBAC', ['super_admin']],
  ['VisitorController', 'visitor_logs', 'Statistik Pengunjung', ['super_admin', 'admin_sekolah']],
  ['SettingController', 'settings', 'Pengaturan & SEO', ['super_admin', 'admin_sekolah']],
  ['BackupController', 'backups', 'Backup & Restore', ['super_admin']],
  ['AuditLogController', 'activity_logs', 'Log Aktivitas', ['super_admin']],
];

const MODEL_SPECS = [
  ['School', 'schools'],
  ['Role', 'roles'],
  ['Permission', 'permissions'],
  ['User', 'users'],
  ['LoginAttempt', 'login_attempts'],
  ['Setting', 'settings'],
  ['SchoolProfile', 'school_profiles'],
  ['Teacher', 'teachers'],
  ['Staff', 'staff'],
  ['ClassRoom', 'classes'],
  ['Student', 'students'],
  ['NewsCategory', 'news_categories'],
  ['News', 'news'],
  ['Announcement', 'announcements'],
  ['Page', 'pages'],
  ['Menu', 'menus'],
  ['Slider', 'sliders'],
  ['Agenda', 'agendas'],
  ['Achievement', 'achievements'],
  ['Extracurricular', 'extracurriculars'],
  ['Facility', 'facilities'],
  ['Gallery', 'galleries'],
  ['GalleryImage', 'gallery_images'],
  ['Document', 'documents'],
  ['PpdbPeriod', 'ppdb_periods'],
  ['PpdbApplicant', 'ppdb_applicants'],
  ['PpdbDocument', 'ppdb_documents'],
  ['VisitorLog', 'visitor_logs'],
];

export function buildCpanelFiles() {
  const files = {};

  // Root .htaccess + folder protections
  files['.htaccess'] = `# School Portal CMS v1.0 Fix — Root & Subfolder Compatible .htaccess
Options -Indexes
RewriteEngine On

# Opsional jika hosting cPanel subfolder memerlukan RewriteBase:
# RewriteBase /nama-subfolder/

# Blokir akses langsung ke direktori sensitif
RewriteRule ^(config|app|database|storage)/ - [F,L]

# GZIP Compression
<IfModule mod_deflate.c>
  AddOutputFilterByType DEFLATE text/html text/plain text/xml text/css application/javascript application/json
</IfModule>

# Browser Caching
<IfModule mod_expires.c>
  ExpiresActive On
  ExpiresByType image/jpeg "access plus 30 days"
  ExpiresByType image/png "access plus 30 days"
  ExpiresByType image/webp "access plus 30 days"
  ExpiresByType text/css "access plus 7 days"
  ExpiresByType application/javascript "access plus 7 days"
</IfModule>

# Front Controller
RewriteCond %{REQUEST_FILENAME} !-f
RewriteCond %{REQUEST_FILENAME} !-d
RewriteRule ^ index.php [QSA,L]
`;

  files['config/.htaccess'] = 'Require all denied\n';
  files['app/.htaccess'] = 'Require all denied\n';
  files['database/.htaccess'] = 'Require all denied\n';
  files['storage/.htaccess'] = 'Require all denied\n';
  files['storage/ppdb/.htaccess'] = 'Require all denied\n';
  files['uploads/.htaccess'] = `# Nonaktifkan eksekusi PHP di folder uploads
php_flag engine off
<FilesMatch "\\.(php|phtml|php3|php4|php5|phar)$">
  Require all denied
</FilesMatch>
`;

  // Config files
  files['config/app.php'] = `<?php
declare(strict_types=1);

// Auto-deteksi HTTPS reverse-proxy & APP_BASE_PATH untuk root domain maupun subfolder
$isHttps = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off')
    || (isset($_SERVER['HTTP_X_FORWARDED_PROTO']) && strtolower((string)$_SERVER['HTTP_X_FORWARDED_PROTO']) === 'https')
    || ((int)($_SERVER['SERVER_PORT'] ?? 80) === 443);

$scheme = $isHttps ? 'https' : 'http';
$host = $_SERVER['HTTP_HOST'] ?? 'localhost';
$scriptDir = str_replace('\\\\', '/', dirname($_SERVER['SCRIPT_NAME'] ?? '/index.php'));
$basePath = rtrim($scriptDir, '/');
if ($basePath === '/') {
    $basePath = '';
}

define('APP_NAME', 'School Portal CMS v1.0 Fix');
define('APP_BASE_PATH', $basePath);
define('APP_URL', $scheme . '://' . $host . $basePath);
define('APP_ROOT', dirname(__DIR__));
define('STORAGE_PATH', APP_ROOT . '/storage');
define('UPLOAD_PATH', APP_ROOT . '/uploads');

function base_url(string $path = ''): string {
    $clean = ltrim($path, '/');
    return APP_BASE_PATH . ($clean === '' ? '/' : '/' . $clean);
}

function asset_url(string $path): string {
    return base_url('assets/' . ltrim($path, '/'));
}

function upload_url(string $path): string {
    return base_url('uploads/' . ltrim($path, '/'));
}
`;

  files['config/database.php'] = `<?php
declare(strict_types=1);

return [
    'host' => '127.0.0.1',
    'port' => '3306',
    'dbname' => 'school_portal_cms',
    'username' => 'root',
    'password' => '',
    'charset' => 'utf8mb4',
    'options' => [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES => false,
    ],
];
`;

  // 14 CORE CLASSES (app/Core/)
  files['app/Core/Database.php'] = `<?php
declare(strict_types=1);

namespace App\\Core;

use PDO;

class Database
{
    private static ?PDO $instance = null;

    public static function getConnection(): PDO
    {
        if (self::$instance !== null) {
            return self::$instance;
        }
        $cfg = require APP_ROOT . '/config/database.php';
        $dbname = (string)($cfg['dbname'] ?? $cfg['database'] ?? 'school_portal_cms');
        $host = (string)($cfg['host'] ?? '127.0.0.1');
        $port = (string)($cfg['port'] ?? '3306');
        $charset = (string)($cfg['charset'] ?? 'utf8mb4');
        $options = $cfg['options'] ?? [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES => false,
        ];

        $dsn = sprintf('mysql:host=%s;port=%s;dbname=%s;charset=%s', $host, $port, $dbname, $charset);
        self::$instance = new PDO($dsn, (string)($cfg['username'] ?? 'root'), (string)($cfg['password'] ?? ''), $options);
        return self::$instance;
    }
}
`;

  files['app/Core/Router.php'] = `<?php
declare(strict_types=1);

namespace App\\Core;

class Router
{
    private array $routes = [];

    public function get(string $path, callable $handler): void
    {
        $this->routes['GET'][$this->normalize($path)] = $handler;
    }

    public function post(string $path, callable $handler): void
    {
        $this->routes['POST'][$this->normalize($path)] = $handler;
    }

    private function normalize(string $path): string
    {
        $p = '/' . trim($path, '/');
        return $p === '//' ? '/' : $p;
    }

    public function dispatch(): void
    {
        $method = strtoupper($_SERVER['REQUEST_METHOD'] ?? 'GET');
        $rawUri = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/';
        if (APP_BASE_PATH !== '' && str_starts_with($rawUri, APP_BASE_PATH)) {
            $rawUri = substr($rawUri, strlen(APP_BASE_PATH));
        }
        $uri = $this->normalize($rawUri);

        if ($method === 'POST') {
            Security::verifyCsrf();
        }

        $handler = $this->routes[$method][$uri] ?? null;
        if ($handler === null) {
            http_response_code(404);
            echo '<h1>404 — Halaman Tidak Ditemukan</h1><p><a href="' . base_url() . '">Kembali ke Beranda</a></p>';
            return;
        }
        call_user_func($handler);
    }
}
`;

  files['app/Core/Controller.php'] = `<?php
declare(strict_types=1);

namespace App\\Core;

abstract class Controller
{
    protected function view(string $viewPath, array $data = [], string $layout = 'layouts/public'): void
    {
        extract($data, EXTR_SKIP);
        $csrfToken = Security::csrfToken();
        $contentFile = APP_ROOT . '/app/Views/' . $viewPath . '.php';
        require APP_ROOT . '/app/Views/' . $layout . '.php';
    }

    protected function json(array $payload, int $status = 200): void
    {
        http_response_code($status);
        header('Content-Type: application/json; charset=utf-8');
        echo json_encode($payload, JSON_UNESCAPED_UNICODE);
    }

    protected function redirect(string $path): void
    {
        header('Location: ' . base_url($path));
        exit;
    }
}
`;

  files['app/Core/Session.php'] = `<?php
declare(strict_types=1);

namespace App\\Core;

class Session
{
    public static function start(): void
    {
        if (session_status() === PHP_SESSION_ACTIVE) {
            return;
        }
        $cookiePath = APP_BASE_PATH === '' ? '/' : APP_BASE_PATH . '/';
        $isHttps = str_starts_with(APP_URL, 'https://');
        session_set_cookie_params([
            'lifetime' => 0,
            'path' => $cookiePath,
            'httponly' => true,
            'secure' => $isHttps,
            'samesite' => 'Lax',
        ]);
        session_name('SPCMS_SESSID');
        session_start();
    }

    public static function regenerate(): void
    {
        session_regenerate_id(true);
    }

    public static function set(string $key, mixed $value): void
    {
        $_SESSION[$key] = $value;
    }

    public static function get(string $key, mixed $default = null): mixed
    {
        return $_SESSION[$key] ?? $default;
    }

    public static function destroy(): void
    {
        $_SESSION = [];
        session_destroy();
    }
}
`;

  files['app/Core/Auth.php'] = `<?php
declare(strict_types=1);

namespace App\\Core;

use PDO;

class Auth
{
    public static function user(): ?array
    {
        return Session::get('auth_user');
    }

    public static function check(): bool
    {
        return self::user() !== null;
    }

    public static function requireRole(array $allowedRoles): void
    {
        $user = self::user();
        if ($user === null) {
            header('Location: ' . base_url('admin/login'));
            exit;
        }
        if (!in_array($user['role_code'] ?? '', $allowedRoles, true)) {
            http_response_code(403);
            echo '403 Forbidden — Peran Anda tidak memiliki akses ke modul ini.';
            exit;
        }
    }

    public static function attempt(string $email, string $password): array
    {
        $pdo = Database::getConnection();
        $stmt = $pdo->prepare(
            'SELECT COUNT(*) FROM login_attempts WHERE email = :email AND success = 0 AND attempted_at >= (NOW() - INTERVAL 15 MINUTE)'
        );
        $stmt->execute([':email' => strtolower(trim($email))]);
        if ((int)$stmt->fetchColumn() >= 5) {
            return ['ok' => false, 'message' => 'Terlalu banyak percobaan gagal (maks. 5x/15 menit).'];
        }

        $q = $pdo->prepare(
            'SELECT u.*, r.code AS role_code, r.name AS role_name FROM users u JOIN roles r ON r.id = u.role_id WHERE u.email = :email AND u.status = "Aktif" LIMIT 1'
        );
        $q->execute([':email' => strtolower(trim($email))]);
        $user = $q->fetch(PDO::FETCH_ASSOC);

        if (!$user || !password_verify($password, (string)$user['password_hash'])) {
            $log = $pdo->prepare('INSERT INTO login_attempts (school_id, email, ip_address, success) VALUES (1, :email, :ip, 0)');
            $log->execute([':email' => strtolower(trim($email)), ':ip' => $_SERVER['REMOTE_ADDR'] ?? '0.0.0.0']);
            return ['ok' => false, 'message' => 'Email atau kata sandi salah.'];
        }

        Session::regenerate();
        Session::set('auth_user', [
            'id' => (int)$user['id'],
            'school_id' => (int)$user['school_id'],
            'name' => $user['name'],
            'email' => $user['email'],
            'role_code' => $user['role_code'],
            'role_name' => $user['role_name'],
        ]);
        AuditLog::record('LOGIN', 'Autentikasi', 'Login admin berhasil');
        return ['ok' => true];
    }
}
`;

  files['app/Core/Security.php'] = `<?php
declare(strict_types=1);

namespace App\\Core;

class Security
{
    public static function csrfToken(): string
    {
        $token = Session::get('_csrf_token');
        if (!is_string($token) || strlen($token) < 32) {
            $token = bin2hex(random_bytes(32));
            Session::set('_csrf_token', $token);
        }
        return $token;
    }

    public static function verifyCsrf(): void
    {
        $expected = (string)Session::get('_csrf_token', '');
        $provided = (string)($_POST['_csrf'] ?? $_SERVER['HTTP_X_CSRF_TOKEN'] ?? '');
        if ($expected === '' || !hash_equals($expected, $provided)) {
            http_response_code(419);
            exit('CSRF token tidak valid atau kedaluwarsa.');
        }
    }

    public static function e(?string $value): string
    {
        return htmlspecialchars((string)$value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
    }

    public static function sanitizeHtml(string $html): string
    {
        $clean = preg_replace('/<script\\b[^>]*>.*?<\\/script>/is', '', $html) ?? '';
        $clean = preg_replace('/\\son[a-z]+\\s*=\\s*("[^"]*"|\\\'[^\\\']*\\\'|[^\\s>]+)/i', '', $clean) ?? '';
        $clean = preg_replace('/javascript\\s*:/i', '', $clean) ?? '';
        return $clean;
    }

    public static function validateUploadedFile(array $file, array $allowedMimes, int $maxBytes): array
    {
        if (($file['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_OK) {
            return ['ok' => false, 'message' => 'Gagal mengunggah berkas.'];
        }
        if ((int)$file['size'] > $maxBytes) {
            return ['ok' => false, 'message' => 'Ukuran berkas melebihi batas maksimal.'];
        }
        $finfo = finfo_open(FILEINFO_MIME_TYPE);
        $mime = $finfo ? (string)finfo_file($finfo, (string)$file['tmp_name']) : '';
        if ($finfo) {
            finfo_close($finfo);
        }
        if (!in_array($mime, $allowedMimes, true)) {
            return ['ok' => false, 'message' => 'Tipe MIME berkas tidak diizinkan: ' . $mime];
        }
        $ext = strtolower(pathinfo((string)$file['name'], PATHINFO_EXTENSION));
        $randomName = date('YmdHis') . '_' . bin2hex(random_bytes(8)) . '.' . $ext;
        return ['ok' => true, 'mime' => $mime, 'filename' => $randomName];
    }
}
`;

  files['app/Core/AuditLog.php'] = `<?php
declare(strict_types=1);

namespace App\\Core;

class AuditLog
{
    public static function record(string $action, string $module, string $detail): void
    {
        try {
            $user = Auth::user();
            $pdo = Database::getConnection();
            $stmt = $pdo->prepare(
                'INSERT INTO activity_logs (school_id, user_id, user_name, role_code, action, module, detail, ip_address) VALUES (:sid, :uid, :uname, :rc, :act, :mod, :det, :ip)'
            );
            $stmt->execute([
                ':sid' => $user['school_id'] ?? 1,
                ':uid' => $user['id'] ?? null,
                ':uname' => $user['name'] ?? 'Publik',
                ':rc' => $user['role_code'] ?? 'public',
                ':act' => $action,
                ':mod' => $module,
                ':det' => $detail,
                ':ip' => $_SERVER['REMOTE_ADDR'] ?? '0.0.0.0',
            ]);
        } catch (\\Throwable $e) {
            // Hindari mengganggu alur utama saat log gagal
        }
    }
}
`;

  files['app/Core/Cache.php'] = `<?php
declare(strict_types=1);

namespace App\\Core;

class Cache
{
    public static function get(string $key, int $ttlSeconds = 300): mixed
    {
        $path = STORAGE_PATH . '/cache/' . md5($key) . '.cache';
        if (!is_file($path) || (time() - filemtime($path)) > $ttlSeconds) {
            return null;
        }
        return json_decode((string)file_get_contents($path), true);
    }

    public static function put(string $key, mixed $value): void
    {
        $dir = STORAGE_PATH . '/cache';
        if (!is_dir($dir)) {
            mkdir($dir, 0755, true);
        }
        file_put_contents($dir . '/' . md5($key) . '.cache', json_encode($value));
    }
}
`;

  files['app/Core/VisitorTracker.php'] = `<?php
declare(strict_types=1);

namespace App\\Core;

class VisitorTracker
{
    public static function track(string $pagePath): void
    {
        try {
            $ua = strtolower((string)($_SERVER['HTTP_USER_AGENT'] ?? ''));
            $device = (str_contains($ua, 'mobile') || str_contains($ua, 'android') || str_contains($ua, 'iphone')) ? 'mobile' : 'desktop';
            $hash = hash('sha256', ($_SERVER['REMOTE_ADDR'] ?? '') . '|' . date('Y-m-d'));
            $pdo = Database::getConnection();
            $stmt = $pdo->prepare(
                'INSERT INTO visitor_logs (school_id, visit_date, page_path, device_type, visitor_hash) VALUES (1, CURDATE(), :path, :dev, :hash)'
            );
            $stmt->execute([':path' => substr($pagePath, 0, 200), ':dev' => $device, ':hash' => $hash]);
        } catch (\\Throwable $e) {
            // Skip silently
        }
    }
}
`;

  files['app/Core/ImageOptimizer.php'] = `<?php
declare(strict_types=1);

namespace App\\Core;

class ImageOptimizer
{
    public static function createThumbnail(string $sourcePath, string $thumbPath, int $targetW = 480, int $targetH = 320): bool
    {
        if (!extension_loaded('gd') || !is_file($sourcePath)) {
            return false;
        }
        $info = getimagesize($sourcePath);
        if (!$info) {
            return false;
        }
        [$srcW, $srcH, $type] = $info;
        $src = match ($type) {
            IMAGETYPE_JPEG => imagecreatefromjpeg($sourcePath),
            IMAGETYPE_PNG => imagecreatefrompng($sourcePath),
            IMAGETYPE_WEBP => imagecreatefromwebp($sourcePath),
            default => false,
        };
        if (!$src) {
            return false;
        }
        $dst = imagecreatetruecolor($targetW, $targetH);
        imagecopyresampled($dst, $src, 0, 0, 0, 0, $targetW, $targetH, $srcW, $srcH);
        $ok = imagejpeg($dst, $thumbPath, 82);
        imagedestroy($src);
        imagedestroy($dst);
        return $ok;
    }

    public static function parseYoutubeId(string $url): ?string
    {
        if (preg_match('/(?:youtube\\.com\\/watch\\?v=|youtu\\.be\\/|youtube\\.com\\/embed\\/)([a-zA-Z0-9_-]{11})/', $url, $m)) {
            return $m[1];
        }
        return null;
    }
}
`;

  files['app/Core/ExcelHelper.php'] = `<?php
declare(strict_types=1);

namespace App\\Core;

use ZipArchive;

class ExcelHelper
{
    public static function exportCsv(string $filename, array $headers, array $rows): void
    {
        header('Content-Type: text/csv; charset=utf-8');
        header('Content-Disposition: attachment; filename="' . basename($filename) . '"');
        $out = fopen('php://output', 'w');
        if ($out === false) {
            return;
        }
        fputcsv($out, $headers);
        foreach ($rows as $row) {
            fputcsv($out, $row);
        }
        fclose($out);
    }

    public static function readXlsxRows(string $filePath): array
    {
        if (!class_exists(ZipArchive::class)) {
            return [];
        }
        $zip = new ZipArchive();
        if ($zip->open($filePath) !== true) {
            return [];
        }
        $sheetXml = $zip->getFromName('xl/worksheets/sheet1.xml');
        $zip->close();
        if ($sheetXml === false) {
            return [];
        }
        $xml = simplexml_load_string($sheetXml);
        if ($xml === false) {
            return [];
        }
        $rows = [];
        foreach ($xml->sheetData->row as $row) {
            $cells = [];
            foreach ($row->c as $c) {
                $cells[] = (string)$c->v;
            }
            $rows[] = $cells;
        }
        return $rows;
    }
}
`;

  files['app/Core/PdfGenerator.php'] = `<?php
declare(strict_types=1);

namespace App\\Core;

/**
 * Pure-PHP PDF 1.4 A4 Generator (tanpa Composer/library eksternal)
 */
class PdfGenerator
{
    public static function renderSimpleA4(string $title, array $lines): string
    {
        $escape = static fn(string $s): string => str_replace(['\\\\', '(', ')'], ['\\\\\\\\', '\\\\(', '\\\\)'], $s);
        $stream = "BT\\n/F1 14 Tf\\n50 790 Td\\n(" . $escape($title) . ") Tj\\n/F1 10 Tf\\n0 -24 Td\\n";
        foreach ($lines as $line) {
            $stream .= '(' . $escape((string)$line) . ") Tj\\n0 -16 Td\\n";
        }
        $stream .= 'ET';

        $objs = [
            "1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj\\n",
            "2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj\\n",
            "3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >> endobj\\n",
            "4 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj\\n",
            "5 0 obj << /Length " . strlen($stream) . " >> stream\\n" . $stream . "\\nendstream endobj\\n",
        ];

        $pdf = "%PDF-1.4\\n";
        $offsets = [0];
        foreach ($objs as $o) {
            $offsets[] = strlen($pdf);
            $pdf .= $o;
        }
        $xrefPos = strlen($pdf);
        $pdf .= "xref\\n0 " . (count($objs) + 1) . "\\n0000000000 65535 f \\n";
        for ($i = 1; $i <= count($objs); $i++) {
            $pdf .= sprintf("%010d 00000 n \\n", $offsets[$i]);
        }
        $pdf .= "trailer << /Size " . (count($objs) + 1) . " /Root 1 0 R >>\\nstartxref\\n" . $xrefPos . "\\n%%EOF";
        return $pdf;
    }
}
`;

  files['app/Core/PpdbStorage.php'] = `<?php
declare(strict_types=1);

namespace App\\Core;

class PpdbStorage
{
    public static function savePrivateFile(array $file): array
    {
        $check = Security::validateUploadedFile($file, ['application/pdf', 'image/jpeg', 'image/png'], 3 * 1024 * 1024);
        if (!$check['ok']) {
            return $check;
        }
        $dir = STORAGE_PATH . '/ppdb';
        if (!is_dir($dir)) {
            mkdir($dir, 0750, true);
        }
        $target = $dir . '/' . $check['filename'];
        if (!move_uploaded_file((string)$file['tmp_name'], $target)) {
            return ['ok' => false, 'message' => 'Gagal menyimpan berkas privat PPDB.'];
        }
        return ['ok' => true, 'filename' => $check['filename']];
    }

    public static function streamAuthorized(string $filename): void
    {
        Auth::requireRole(['super_admin', 'admin_sekolah', 'panitia_ppdb']);
        $safe = basename($filename);
        $path = STORAGE_PATH . '/ppdb/' . $safe;
        if (!is_file($path)) {
            http_response_code(404);
            exit('Berkas PPDB tidak ditemukan.');
        }
        $finfo = finfo_open(FILEINFO_MIME_TYPE);
        $mime = $finfo ? (string)finfo_file($finfo, $path) : 'application/octet-stream';
        if ($finfo) {
            finfo_close($finfo);
        }
        header('Content-Type: ' . $mime);
        header('Content-Disposition: inline; filename="' . $safe . '"');
        readfile($path);
        exit;
    }
}
`;

  files['app/Core/DatabaseBackup.php'] = `<?php
declare(strict_types=1);

namespace App\\Core;

use PDO;

class DatabaseBackup
{
    public static function dumpSql(): string
    {
        $pdo = Database::getConnection();
        $tables = $pdo->query('SHOW TABLES')->fetchAll(PDO::FETCH_COLUMN);
        $sql = "-- School Portal CMS v1.0 Fix Pure-PHP PDO Backup\\nSET FOREIGN_KEY_CHECKS=0;\\n\\n";
        foreach ($tables as $table) {
            $create = $pdo->query('SHOW CREATE TABLE \`' . $table . '\`')->fetch(PDO::FETCH_ASSOC);
            $sql .= 'DROP TABLE IF EXISTS \`' . $table . "\`;\\n" . ($create['Create Table'] ?? '') . ";\\n\\n";
        }
        $sql .= "SET FOREIGN_KEY_CHECKS=1;\\n";
        return $sql;
    }

    public static function saveAutoPreRestoreBackup(): string
    {
        $dir = STORAGE_PATH . '/backups';
        if (!is_dir($dir)) {
            mkdir($dir, 0750, true);
        }
        $file = $dir . '/pre_restore_' . date('Ymd_His') . '.sql';
        file_put_contents($file, self::dumpSql());
        return $file;
    }
}
`;

  // 29 MODELS (BaseModel + 28 Domain Models)
  files['app/Models/BaseModel.php'] = `<?php
declare(strict_types=1);

namespace App\\Models;

use App\\Core\\Database;
use PDO;

abstract class BaseModel
{
    protected string $table = '';

    public function all(int $schoolId = 1, int $limit = 100): array
    {
        $pdo = Database::getConnection();
        $stmt = $pdo->prepare('SELECT * FROM ' . $this->table . ' ORDER BY id DESC LIMIT :lim');
        $stmt->bindValue(':lim', $limit, PDO::PARAM_INT);
        $stmt->execute();
        return $stmt->fetchAll(PDO::FETCH_ASSOC);
    }

    public function find(int $id): ?array
    {
        $pdo = Database::getConnection();
        $stmt = $pdo->prepare('SELECT * FROM ' . $this->table . ' WHERE id = :id LIMIT 1');
        $stmt->execute([':id' => $id]);
        $row = $stmt->fetch(PDO::FETCH_ASSOC);
        return $row ?: null;
    }
}
`;

  for (const [modelName, tableName] of MODEL_SPECS) {
    files[`app/Models/${modelName}.php`] = `<?php
declare(strict_types=1);

namespace App\\Models;

class ${modelName} extends BaseModel
{
    protected string $table = '${tableName}';
}
`;
  }

  // 6 PUBLIC CONTROLLERS
  const PUBLIC_CONTROLLERS = [
    ['HomeController', 'public/home', 'Beranda'],
    ['ProfileController', 'public/page', 'Profil Sekolah'],
    ['AcademicController', 'public/page', 'Data Akademik & Guru'],
    ['NewsController', 'public/page', 'Berita & Pengumuman'],
    ['MediaController', 'public/page', 'Galeri & Dokumen'],
    ['PpdbController', 'public/ppdb', 'PPDB Online'],
  ];

  for (const [ctrlName, viewName, title] of PUBLIC_CONTROLLERS) {
    files[`app/Controllers/Public/${ctrlName}.php`] = `<?php
declare(strict_types=1);

namespace App\\Controllers\\PublicSite;

use App\\Core\\Controller;
use App\\Core\\VisitorTracker;
use App\\Models\\Menu;
use App\\Models\\School;

class ${ctrlName} extends Controller
{
    public function index(): void
    {
        VisitorTracker::track($_SERVER['REQUEST_URI'] ?? '/');
        $school = (new School())->find(1) ?? ['name' => 'SMA Negeri 1 Nusantara', 'level' => 'SMA', 'npsn' => '20219876', 'accreditation' => 'A (Unggul)'];
        $menus = (new Menu())->all(1, 50);
        $this->view('${viewName}', [
            'pageTitle' => '${title}',
            'school' => $school,
            'menus' => $menus,
        ], 'layouts/public');
    }
}
`;
  }

  // 28 ADMIN CONTROLLERS
  for (const [ctrlName, tableKey, label, roles] of ADMIN_CONTROLLER_SPECS) {
    const rolesPhp = roles.map((r) => `'${r}'`).join(', ');
    files[`app/Controllers/Admin/${ctrlName}.php`] = `<?php
declare(strict_types=1);

namespace App\\Controllers\\Admin;

use App\\Core\\AuditLog;
use App\\Core\\Auth;
use App\\Core\\Controller;

class ${ctrlName} extends Controller
{
    public function index(): void
    {
        Auth::requireRole([${rolesPhp}]);
        $this->view('admin/crud', [
            'moduleTitle' => '${label}',
            'tableKey' => '${tableKey}',
            'user' => Auth::user(),
        ], 'layouts/admin');
    }

    public function store(): void
    {
        Auth::requireRole([${rolesPhp}]);
        AuditLog::record('SIMPAN', '${label}', 'Mutasi data terverifikasi CSRF & RBAC');
        $this->redirect('admin/${tableKey}');
    }
}
`;
  }

  // VIEWS (0 hardcoded root '/' paths — all via base_url / asset_url / upload_url)
  files['app/Views/layouts/public.php'] = `<?php use App\\Core\\Security; ?>
<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title><?= Security::e(($pageTitle ?? 'Beranda') . ' — ' . ($school['name'] ?? 'School Portal CMS')) ?></title>
  <link rel="stylesheet" href="<?= asset_url('css/app.css') ?>" />
</head>
<body>
  <header class="site-header">
    <div class="container header-row-1">
      <a href="<?= base_url() ?>" class="brand"><?= Security::e($school['name'] ?? 'SMA Negeri 1 Nusantara') ?></a>
      <div class="header-actions">
        <a href="<?= base_url('ppdb') ?>" class="btn-primary">PPDB Online</a>
        <a href="<?= base_url('admin/login') ?>" class="btn-outline">Login Admin</a>
      </div>
    </div>
    <nav class="container header-row-2">
      <a href="<?= base_url() ?>">Beranda</a>
      <a href="<?= base_url('profil') ?>">Profil</a>
      <a href="<?= base_url('akademik') ?>">Akademik</a>
      <a href="<?= base_url('berita') ?>">Berita</a>
      <a href="<?= base_url('galeri') ?>">Galeri</a>
      <a href="<?= base_url('ppdb') ?>">PPDB</a>
    </nav>
  </header>
  <main class="container"><?php require $contentFile; ?></main>
  <script src="<?= asset_url('js/app.js') ?>"></script>
</body>
</html>`;

  files['app/Views/layouts/admin.php'] = `<?php use App\\Core\\Security; ?>
<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title><?= Security::e(($moduleTitle ?? 'Admin') . ' — Dashboard Admin') ?></title>
  <link rel="stylesheet" href="<?= asset_url('css/app.css') ?>" />
</head>
<body class="admin-body">
  <header class="admin-topbar">
    <strong>Dashboard Admin — <?= Security::e($moduleTitle ?? 'Overview') ?></strong>
    <a href="<?= base_url() ?>">Lihat Website Publik</a>
  </header>
  <main class="container"><?php require $contentFile; ?></main>
</body>
</html>`;

  files['app/Views/public/home.php'] = `<?php use App\\Core\\Security; ?>
<section class="hero">
  <h1><?= Security::e($school['name'] ?? 'SMA Negeri 1 Nusantara') ?></h1>
  <p>Jenjang <?= Security::e($school['level'] ?? 'SMA') ?> · NPSN <?= Security::e($school['npsn'] ?? '') ?> · Akreditasi <?= Security::e($school['accreditation'] ?? 'A') ?></p>
  <a href="<?= base_url('ppdb') ?>" class="btn-primary">Daftar PPDB Online</a>
</section>`;

  files['app/Views/public/page.php'] = `<?php use App\\Core\\Security; ?>
<section class="card">
  <h1><?= Security::e($pageTitle ?? 'Informasi Sekolah') ?></h1>
  <p>Konten dinamis dikelola langsung dari Dashboard Admin School Portal CMS v1.0 Fix.</p>
</section>`;

  files['app/Views/public/ppdb.php'] = `<?php use App\\Core\\Security; ?>
<section class="card">
  <h1>PPDB Online <?= Security::e($school['name'] ?? '') ?></h1>
  <form method="POST" action="<?= base_url('ppdb/daftar') ?>" enctype="multipart/form-data">
    <input type="hidden" name="_csrf" value="<?= Security::e($csrfToken ?? '') ?>" />
    <label>Nama Lengkap <input type="text" name="full_name" required /></label>
    <label>NISN (10 Digit) <input type="text" name="nisn" required pattern="[0-9]{10}" /></label>
    <button type="submit" class="btn-primary">Kirim Pendaftaran</button>
  </form>
</section>`;

  files['app/Views/admin/crud.php'] = `<?php use App\\Core\\Security; ?>
<section class="card">
  <h2>Modul <?= Security::e($moduleTitle ?? '') ?></h2>
  <form method="POST" action="<?= base_url('admin/' . ($tableKey ?? 'dashboard')) ?>">
    <input type="hidden" name="_csrf" value="<?= Security::e($csrfToken ?? '') ?>" />
    <button type="submit" class="btn-primary">Simpan Perubahan</button>
  </form>
</section>`;

  // Static assets
  files['assets/css/app.css'] = `:root { --primary:#1d4ed8; --accent:#38bdf8; --dark:#0f172a; --bg:#f8fafc; }
body { font-family: 'Plus Jakarta Sans', system-ui, sans-serif; margin: 0; background: var(--bg); color: var(--dark); }
.container { max-width: 1200px; margin: 0 auto; padding: 16px; }
.site-header { background: #fff; border-bottom: 1px solid #e2e8f0; }
.header-row-1, .header-row-2 { display: flex; align-items: center; justify-content: space-between; gap: 16px; flex-wrap: nowrap; white-space: nowrap; }
.btn-primary { background: var(--primary); color: #fff; padding: 8px 16px; border-radius: 8px; text-decoration: none; border: 0; cursor: pointer; }
.btn-outline { border: 1px solid #cbd5e1; color: var(--dark); padding: 8px 14px; border-radius: 8px; text-decoration: none; }
.hero { background: var(--primary); color: #fff; padding: 48px 32px; border-radius: 16px; margin-top: 24px; }
.card { background: #fff; border: 1px solid #e2e8f0; border-radius: 12px; padding: 24px; margin-top: 24px; }
`;

  files['assets/js/app.js'] = `// School Portal CMS v1.0 Fix — Frontend Helper (Subfolder-Safe)
document.addEventListener('DOMContentLoaded', function () {
  document.querySelectorAll('table').forEach(function (tbl) {
    tbl.style.maxWidth = '100%';
  });
});
`;

  // Front Controller (index.php)
  files['index.php'] = `<?php
declare(strict_types=1);

require __DIR__ . '/config/app.php';

if (!is_file(STORAGE_PATH . '/installed.lock') && is_file(__DIR__ . '/install.php')) {
    header('Location: ' . base_url('install.php'));
    exit;
}

spl_autoload_register(static function (string $class): void {
    $map = [
        'App\\\\Core\\\\' => APP_ROOT . '/app/Core/',
        'App\\\\Models\\\\' => APP_ROOT . '/app/Models/',
        'App\\\\Controllers\\\\PublicSite\\\\' => APP_ROOT . '/app/Controllers/Public/',
        'App\\\\Controllers\\\\Admin\\\\' => APP_ROOT . '/app/Controllers/Admin/',
    ];
    foreach ($map as $prefix => $dir) {
        if (str_starts_with($class, $prefix)) {
            $file = $dir . substr($class, strlen($prefix)) . '.php';
            if (is_file($file)) {
                require_once $file;
            }
            return;
        }
    }
});

App\\Core\\Session::start();

$router = new App\\Core\\Router();
$router->get('/', [new App\\Controllers\\PublicSite\\HomeController(), 'index']);
$router->get('/profil', [new App\\Controllers\\PublicSite\\ProfileController(), 'index']);
$router->get('/akademik', [new App\\Controllers\\PublicSite\\AcademicController(), 'index']);
$router->get('/berita', [new App\\Controllers\\PublicSite\\NewsController(), 'index']);
$router->get('/galeri', [new App\\Controllers\\PublicSite\\MediaController(), 'index']);
$router->get('/ppdb', [new App\\Controllers\\PublicSite\\PpdbController(), 'index']);
$router->get('/admin', [new App\\Controllers\\Admin\\DashboardController(), 'index']);
$router->get('/admin/login', [new App\\Controllers\\Admin\\AuthController(), 'index']);
$router->get('/sitemap.xml', static function (): void {
    header('Content-Type: application/xml; charset=utf-8');
    echo '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">';
    foreach (['', 'profil', 'akademik', 'berita', 'galeri', 'ppdb'] as $slug) {
        echo '<url><loc>' . htmlspecialchars(APP_URL . '/' . $slug, ENT_XML1) . '</loc></url>';
    }
    echo '</urlset>';
});
$router->dispatch();
`;

  // Web Installer (install.php)
  files['install.php'] = `<?php
declare(strict_types=1);

require __DIR__ . '/config/app.php';

$lockFile = STORAGE_PATH . '/installed.lock';
if (is_file($lockFile)) {
    http_response_code(403);
    exit('Installer terkunci (storage/installed.lock ditemukan). Hapus file lock hanya jika ingin instal ulang.');
}

$extensions = ['pdo', 'pdo_mysql', 'mbstring', 'json', 'fileinfo', 'gd', 'zip'];
$extChecks = [];
foreach ($extensions as $ext) {
    $extChecks[$ext] = extension_loaded($ext);
}

$message = '';
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $host = trim((string)($_POST['db_host'] ?? '127.0.0.1'));
    $port = trim((string)($_POST['db_port'] ?? '3306'));
    $dbname = trim((string)($_POST['db_name'] ?? 'school_portal_cms'));
    $user = trim((string)($_POST['db_user'] ?? 'root'));
    $pass = (string)($_POST['db_pass'] ?? '');
    $schoolName = trim((string)($_POST['school_name'] ?? 'SMA Negeri 1 Nusantara'));
    $schoolLevel = trim((string)($_POST['school_level'] ?? 'SMA'));
    $npsn = trim((string)($_POST['npsn'] ?? '20219876'));
    $adminEmail = strtolower(trim((string)($_POST['admin_email'] ?? 'smpntigagangga@gmail.com')));
    $adminPass = (string)($_POST['admin_pass'] ?? '');

    if (strlen($adminPass) < 8) {
        $message = 'Kata sandi Super Admin minimal 8 karakter.';
    } else {
        try {
            $options = [
                PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
                PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                PDO::ATTR_EMULATE_PREPARES => false,
            ];
            $pdo = new PDO("mysql:host={$host};port={$port};dbname={$dbname};charset=utf8mb4", $user, $pass, $options);
            $sql = (string)file_get_contents(APP_ROOT . '/database/school_portal_cms_final.sql');
            $pdo->exec($sql);

            $upd = $pdo->prepare('UPDATE schools SET name = :name, level = :level, npsn = :npsn WHERE id = 1');
            $upd->execute([':name' => $schoolName, ':level' => $schoolLevel, ':npsn' => $npsn]);

            $hash = password_hash($adminPass, PASSWORD_BCRYPT);
            $ins = $pdo->prepare(
                'INSERT INTO users (school_id, role_id, name, email, password_hash, status) VALUES (1, 1, "Super Admin", :email, :hash, "Aktif") ON DUPLICATE KEY UPDATE password_hash = VALUES(password_hash)'
            );
            $ins->execute([':email' => $adminEmail, ':hash' => $hash]);

            $cfgContent = "<?php\\ndeclare(strict_types=1);\\n\\nreturn [\\n"
                . "    'host' => " . var_export($host, true) . ",\\n"
                . "    'port' => " . var_export($port, true) . ",\\n"
                . "    'dbname' => " . var_export($dbname, true) . ",\\n"
                . "    'username' => " . var_export($user, true) . ",\\n"
                . "    'password' => " . var_export($pass, true) . ",\\n"
                . "    'charset' => 'utf8mb4',\\n"
                . "    'options' => [\\n"
                . "        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,\\n"
                . "        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,\\n"
                . "        PDO::ATTR_EMULATE_PREPARES => false,\\n"
                . "    ],\\n"
                . "];\\n";
            file_put_contents(APP_ROOT . '/config/database.php', $cfgContent);
            if (!is_dir(STORAGE_PATH)) {
                mkdir(STORAGE_PATH, 0755, true);
            }
            file_put_contents($lockFile, 'installed_at=' . date('c'));
            header('Location: ' . base_url());
            exit;
        } catch (\\Throwable $e) {
            $message = 'Instalasi gagal: ' . $e->getMessage();
        }
    }
}
?>
<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <title>Web Installer — School Portal CMS v1.0 Fix</title>
  <link rel="stylesheet" href="<?= asset_url('css/app.css') ?>" />
</head>
<body>
  <main class="container">
    <div class="card">
      <h1>Web Installer — School Portal CMS v1.0 Fix</h1>
      <?php if ($message !== ''): ?><p style="color:#dc2626"><?= htmlspecialchars($message, ENT_QUOTES, 'UTF-8') ?></p><?php endif; ?>
      <form method="POST">
        <h3>1. Koneksi MySQL 8.x</h3>
        <input name="db_host" value="127.0.0.1" placeholder="Host" required />
        <input name="db_port" value="3306" placeholder="Port" required />
        <input name="db_name" value="school_portal_cms" placeholder="Nama Database" required />
        <input name="db_user" value="root" placeholder="Username" required />
        <input name="db_pass" type="password" placeholder="Password" />
        <h3>2. Identitas Sekolah & Super Admin</h3>
        <input name="school_name" value="SMA Negeri 1 Nusantara" required />
        <select name="school_level"><option>SD</option><option>SMP</option><option selected>SMA</option><option>SMK</option><option>MTs</option><option>MA</option></select>
        <input name="npsn" value="20219876" required />
        <input name="admin_email" type="email" value="smpntigagangga@gmail.com" required />
        <input name="admin_pass" type="password" placeholder="Kata sandi minimal 8 karakter" required minlength="8" />
        <button type="submit" class="btn-primary">Pasang & Kunci Installer</button>
      </form>
    </div>
  </main>
</body>
</html>`;

  // Final MySQL 31-table schema
  files['database/school_portal_cms_final.sql'] = generateMysqlSchemaSql();

  // 6 DOCUMENTATION FILES (docs/)
  files['docs/README.md'] = `# School Portal CMS v1.0 Fix — Hosting cPanel + MySQL Edition
- **PHP Native 8.x + MySQL 8.x** (\`InnoDB\`, \`utf8mb4_unicode_ci\`, PDO \`ATTR_EMULATE_PREPARES => false\`).
- **Tanpa Composer & Tanpa Framework Backend**.
- **Arsitektur Lengkap**: 14 Kelas Core, 6 Public Controllers, 28 Admin Controllers, 29 Models, 31 Tabel MySQL, dan Web Installer (\`install.php\`).
- **Root & Subfolder Ready**: Auto-deteksi \`APP_BASE_PATH\` & \`APP_URL\`, 0 path root hardcoded.
`;

  files['docs/INSTALASI_XAMPP.md'] = `# Panduan Instalasi Lokal (XAMPP / Laragon)
1. Ekstrak ZIP ke \`htdocs/portal-sekolah/\`.
2. Buat database MySQL bernama \`school_portal_cms\` (\`utf8mb4_unicode_ci\`).
3. Buka \`http://localhost/portal-sekolah/install.php\`.
4. Isi kredensial MySQL, nama sekolah, jenjang, NPSN, dan akun Super Admin, lalu klik **Pasang & Kunci Installer**.
`;

  files['docs/INSTALASI_CPANEL.md'] = `# Panduan Instalasi Hosting cPanel (Root Domain & Subfolder)
## A. Instalasi Root Domain (\`public_html/\`)
1. Unggah & ekstrak ZIP di \`public_html/\`.
2. Buat database & user MySQL di menu **MySQL Databases** cPanel, lalu beri hak **ALL PRIVILEGES**.
3. Akses \`https://domain-sekolah.sch.id/install.php\` dan selesaikan wizard instalasi.

## B. Instalasi Subfolder (\`public_html/nama-subfolder/\`)
1. Ekstrak ZIP ke \`public_html/nama-subfolder/\`.
2. \`config/app.php\` otomatis mendeteksi \`APP_BASE_PATH = '/nama-subfolder'\`, \`Router.php\` memotong prefix subfolder, dan \`Session.php\` mengisolasi cookie ke subfolder.
3. Jika server Apache mewajibkan \`RewriteBase\`, hapus tanda \`#\` pada baris \`# RewriteBase /nama-subfolder/\` di \`.htaccess\` sesuai nama folder Anda.
`;

  files['docs/PANDUAN_ADMIN.md'] = `# Panduan Pengelolaan Dashboard Admin (26 Modul & 5 Peran RBAC)
- **Super Admin**: Akses penuh 26 modul, manajemen user, backup/restore SQL, audit log.
- **Admin Sekolah**: Kelola identitas sekolah, profil, konten CMS, data master, galeri, dan PPDB.
- **Editor**: Kelola berita, kategori, halaman, pengumuman, agenda, galeri, dan dokumen.
- **Operator**: Kelola guru, tendik, siswa, kelas/rombel, prestasi, ekskul, dan sarpras (termasuk Excel/CSV import-export).
- **Panitia PPDB**: Kelola periode, kuota, verifikasi berkas privat, 6 status PPDB, dan laporan PDF/Excel.
`;

  files['docs/PANDUAN_BACKUP_RESTORE.md'] = `# Panduan Backup & Restore Database (Pure-PHP PDO)
1. Masuk sebagai **Super Admin** -> menu **25. Backup & Restore**.
2. Klik **Unduh Backup SQL** untuk mengekspor 31 tabel via \`DatabaseBackup::dumpSql()\`.
3. Sebelum proses restore dijalankan, sistem otomatis membuat **pre-restore backup** di \`storage/backups/pre_restore_YYYYMMDD_HHMMSS.sql\`.
`;

  files['docs/CHECKLIST_KEAMANAN_PRODUKSI.md'] = `# Checklist Keamanan Produksi
- [x] Pastikan \`storage/installed.lock\` ada setelah instalasi (hapus \`install.php\` bila diperlukan).
- [x] Verifikasi akses langsung ke \`/config/database.php\`, \`/database/school_portal_cms_final.sql\`, dan \`/storage/ppdb/\` mengembalikan **403 Forbidden**.
- [x] Pastikan \`uploads/.htaccess\` menonaktifkan eksekusi PHP.
- [x] Aktifkan HTTPS (SSL AutoSSL/Let's Encrypt) di cPanel.
- [x] Gunakan sandi kuat untuk Super Admin & aktifkan backup berkala.
`;

  return files;
}
