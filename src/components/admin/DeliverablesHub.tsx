import React, { useEffect, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  Download,
  FileCode2,
  FolderArchive,
  ShieldCheck,
  X,
} from 'lucide-react';

interface PackageEntry {
  id: 'canvas' | 'supabase' | 'gas' | 'cpanel';
  fileName: string;
  title: string;
  stack: string;
  description: string;
  highlights: string[];
  fileCount: number;
  sizeBytes: number;
  auditPassed: boolean;
  sampleFiles: string[];
}

interface PackageManifest {
  generatedAt: string;
  version: string;
  tablesCount: number;
  packages: PackageEntry[];
}

interface PackageSourcesBundle {
  manifest: PackageManifest;
  files: Record<PackageEntry['id'], Record<string, string>>;
}

interface DeliverablesHubProps {
  onClose: () => void;
}

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function triggerBlobDownload(blob: Blob, fileName: string): void {
  const blobUrl = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = blobUrl;
  a.download = fileName;
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  a.remove();
  // Keep URL alive long enough for slow browsers/download managers to finish reading
  window.setTimeout(() => URL.revokeObjectURL(blobUrl), 60000);
}

export const DeliverablesHub: React.FC<DeliverablesHubProps> = ({ onClose }) => {
  const [bundle, setBundle] = useState<PackageSourcesBundle | null>(null);
  const [expandedId, setExpandedId] = useState<PackageEntry['id'] | null>(null);
  const [downloadingId, setDownloadingId] = useState<PackageEntry['id'] | null>(null);
  const [copiedKey, setCopiedKey] = useState<string>('');
  const [statusMsg, setStatusMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    import('../../generated/packageSources.json')
      .then((mod) => {
        const data = (mod.default ?? mod) as PackageSourcesBundle;
        setBundle(data);
      })
      .catch(() => {
        setStatusMsg({
          type: 'err',
          text: 'Gagal memuat data paket unduhan. Silakan muat ulang halaman.',
        });
      });
  }, []);

  const handleDownloadPackage = async (pkg: PackageEntry) => {
    if (!bundle) return;
    setStatusMsg(null);
    setDownloadingId(pkg.id);
    try {
      const pkgFiles = bundle.files[pkg.id];
      if (!pkgFiles || Object.keys(pkgFiles).length === 0) {
        throw new Error('Daftar berkas paket kosong.');
      }

      if (!pkg.fileName.endsWith('.zip')) {
        const htmlContent = Object.values(pkgFiles)[0] ?? '';
        const blob = new Blob([htmlContent], { type: 'text/html;charset=utf-8' });
        triggerBlobDownload(blob, pkg.fileName);
        setStatusMsg({
          type: 'ok',
          text: `Berhasil mengunduh ${pkg.fileName} (${formatSize(blob.size)}).`,
        });
        return;
      }

      // Build pure MS-DOS PKZIP 2.0 archive directly in browser memory
      // so preview proxies/network filters can never corrupt the binary ZIP.
      const JSZipMod = await import('jszip');
      const JSZip = JSZipMod.default ?? JSZipMod;
      const zip = new JSZip();

      for (const [relPath, content] of Object.entries(pkgFiles)) {
        const cleanPath = relPath.replace(/\\/g, '/').replace(/^\/+/, '');
        zip.file(cleanPath, String(content), {
          binary: false,
          compression: 'DEFLATE',
          compressionOptions: { level: 6 },
        });
      }

      const arrayBuf = await zip.generateAsync({
        type: 'arraybuffer',
        platform: 'DOS',
        compression: 'DEFLATE',
        compressionOptions: { level: 6 },
        streamFiles: false,
      });

      const bytes = new Uint8Array(arrayBuf);
      if (bytes.length < 22 || bytes[0] !== 0x50 || bytes[1] !== 0x4b || bytes[2] !== 0x03 || bytes[3] !== 0x04) {
        throw new Error('Header arsip ZIP tidak valid.');
      }

      // Self-verify archive readability before delivering to user
      const verifyZip = await JSZip.loadAsync(arrayBuf);
      const verifiedFileCount = Object.values(verifyZip.files).filter((f) => !f.dir).length;
      if (verifiedFileCount !== Object.keys(pkgFiles).length) {
        throw new Error(`Jumlah berkas terverifikasi tidak cocok (${verifiedFileCount}).`);
      }

      const blob = new Blob([arrayBuf], { type: 'application/zip' });
      triggerBlobDownload(blob, pkg.fileName);
      setStatusMsg({
        type: 'ok',
        text: `Berhasil membuat & memverifikasi ${pkg.fileName} (${verifiedFileCount} file, ${formatSize(bytes.length)}). Jika tetap tidak bisa diekstrak, gunakan tombol "Unduh File Satuan" di bawah.`,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Kesalahan tidak diketahui.';
      setStatusMsg({
        type: 'err',
        text: `Gagal membuat ${pkg.fileName}: ${msg}`,
      });
    } finally {
      setDownloadingId(null);
    }
  };

  const handleDownloadSingleFile = (relPath: string, content: string) => {
    const fileName = relPath.split('/').pop() || relPath;
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    triggerBlobDownload(blob, fileName);
  };

  const handleCopySingleFile = async (key: string, content: string) => {
    try {
      await navigator.clipboard.writeText(content);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey((prev) => (prev === key ? '' : prev)), 2000);
    } catch {
      setStatusMsg({ type: 'err', text: 'Browser menolak akses clipboard.' });
    }
  };

  const manifest = bundle?.manifest ?? null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/65 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Pusat Unduh 4 Paket Deploy School Portal CMS"
    >
      <div className="bg-white border border-slate-200 rounded-2xl max-w-5xl w-full max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center">
              <FolderArchive className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-slate-900">
                4 Paket Keluaran Siap Deploy — School Portal CMS v1.0 Fix
              </h2>
              <p className="text-xs text-slate-500">
                Dibuat langsung di browser (PKZIP 2.0 kompatibel WinRAR/Windows/macOS/cPanel) +
                opsi unduh file satuan & salin kode langsung tanpa ZIP.
              </p>
            </div>
          </div>
          <button
            type="button"
            aria-label="Tutup jendela paket deploy"
            onClick={onClose}
            className="w-9 h-9 rounded-lg hover:bg-slate-100 flex items-center justify-center text-slate-500 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-5 offcanvas-scroll">
          {statusMsg && (
            <div
              className={`p-3 rounded-lg border text-xs ${
                statusMsg.type === 'ok'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : 'bg-red-50 border-red-200 text-red-700'
              }`}
            >
              {statusMsg.text}
            </div>
          )}

          {!manifest || !bundle ? (
            <div className="p-8 text-center text-sm text-slate-500">
              Memuat manifes paket unduhan...
            </div>
          ) : (
            <>
              <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3 text-xs text-emerald-900">
                <div className="flex items-center gap-2 font-semibold">
                  <ShieldCheck className="w-4 h-4 text-emerald-700" />
                  Audit Sintaks & Integritas Otomatis Lulus · {manifest.tablesCount} Tabel
                  Multi-School Ready · Verifikasi PKZIP Aktif
                </div>
                <span className="font-mono-num text-emerald-800">
                  Build: {new Date(manifest.generatedAt).toLocaleString('id-ID')}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {manifest.packages.map((pkg, idx) => {
                  const entries = Object.entries(bundle.files[pkg.id] ?? {});
                  const isExpanded = expandedId === pkg.id;
                  return (
                    <div
                      key={pkg.id}
                      className="border border-slate-200 rounded-xl p-5 flex flex-col justify-between space-y-4 bg-white"
                    >
                      <div className="space-y-3">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-semibold text-blue-700">
                            Output 0{idx + 1} · {pkg.stack}
                          </span>
                          <span className="font-mono-num text-slate-500">
                            {pkg.fileCount} file · {formatSize(pkg.sizeBytes)}
                          </span>
                        </div>

                        <div>
                          <h3 className="text-base font-bold text-slate-900">{pkg.title}</h3>
                          <div className="text-xs font-mono-num text-slate-500 mt-0.5">
                            {pkg.fileName}
                          </div>
                        </div>

                        <p className="text-xs text-slate-600 leading-relaxed">{pkg.description}</p>

                        <ul className="space-y-1.5 text-xs text-slate-700">
                          {pkg.highlights.map((h) => (
                            <li key={h} className="flex items-start gap-2">
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                              <span>{h}</span>
                            </li>
                          ))}
                        </ul>

                        {isExpanded && (
                          <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 space-y-2">
                            <div className="text-[11px] font-semibold text-slate-700">
                              Unduh / Salin File Satuan Tanpa ZIP ({entries.length} file):
                            </div>
                            <div className="font-mono-num text-[11px] text-slate-700 max-h-56 overflow-y-auto divide-y divide-slate-200/70">
                              {entries.map(([relPath, content]) => {
                                const key = `${pkg.id}:${relPath}`;
                                return (
                                  <div
                                    key={key}
                                    className="py-1.5 flex items-center justify-between gap-2"
                                  >
                                    <span className="truncate" title={relPath}>
                                      {relPath}
                                    </span>
                                    <div className="flex items-center gap-1.5 shrink-0">
                                      <button
                                        type="button"
                                        onClick={() => handleCopySingleFile(key, content)}
                                        className="px-2 py-0.5 rounded border border-slate-300 bg-white hover:bg-slate-100 text-[10px] font-sans font-semibold text-slate-700 inline-flex items-center gap-1 cursor-pointer"
                                      >
                                        {copiedKey === key ? (
                                          <>
                                            <Check className="w-3 h-3 text-emerald-600" />
                                            Disalin
                                          </>
                                        ) : (
                                          <>
                                            <Copy className="w-3 h-3" />
                                            Salin
                                          </>
                                        )}
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => handleDownloadSingleFile(relPath, content)}
                                        className="px-2 py-0.5 rounded border border-blue-200 bg-blue-50 hover:bg-blue-100 text-[10px] font-sans font-semibold text-blue-700 inline-flex items-center gap-1 cursor-pointer"
                                      >
                                        <Download className="w-3 h-3" />
                                        Unduh
                                      </button>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        )}
                      </div>

                      <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => setExpandedId(isExpanded ? null : pkg.id)}
                          className="text-xs font-semibold text-slate-600 hover:text-slate-900 inline-flex items-center gap-1 cursor-pointer"
                        >
                          <FileCode2 className="w-3.5 h-3.5" />
                          {isExpanded ? 'Tutup Daftar File' : 'Unduh File Satuan'}
                        </button>
                        <button
                          type="button"
                          disabled={downloadingId === pkg.id}
                          onClick={() => handleDownloadPackage(pkg)}
                          className="h-9 px-4 rounded-lg text-xs font-semibold text-white inline-flex items-center gap-1.5 hover:opacity-95 disabled:opacity-60 cursor-pointer"
                          style={{ backgroundColor: 'var(--school-primary)' }}
                        >
                          <Download className="w-3.5 h-3.5" />
                          {downloadingId === pkg.id
                            ? 'Membuat ZIP...'
                            : `Unduh ${pkg.fileName.endsWith('.zip') ? 'ZIP' : 'HTML'}`}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
