import React from 'react';
import { Download, Globe, Mail, MapPin, Phone } from 'lucide-react';
import { usePortalStore } from '../../core/store';
import { sanitizeUrl } from '../../core/validators';
import { SchoolLogo } from '../shared/SchoolLogo';

interface PublicFooterProps {
  onNavigate: (page: string) => void;
  onOpenDeliverables: () => void;
  onOpenAdmin: () => void;
}

export const PublicFooter: React.FC<PublicFooterProps> = ({
  onNavigate,
  onOpenDeliverables,
  onOpenAdmin,
}) => {
  const { db } = usePortalStore();

  return (
    <footer
      className="no-print text-slate-300 border-t border-slate-800"
      style={{ backgroundColor: 'var(--school-dark)' }}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
        {/* Identitas Sekolah */}
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <SchoolLogo
              logoUrl={db.school.logoUrl}
              schoolName={db.school.name}
              level={db.school.level}
              size="md"
            />
            <div>
              <div className="text-base font-bold text-white">{db.school.name}</div>
              <div className="text-xs text-slate-400">
                Jenjang {db.school.level} · NPSN {db.school.npsn}
              </div>
            </div>
          </div>
          <p className="text-sm text-slate-400 leading-relaxed">{db.school.tagline}</p>
          <div className="flex items-center gap-3 text-xs text-slate-400">
            <a
              href={sanitizeUrl(db.school.facebookUrl)}
              target="_blank"
              rel="noreferrer"
              className="hover:text-sky-400 transition-colors"
            >
              Facebook
            </a>
            <span>·</span>
            <a
              href={sanitizeUrl(db.school.instagramUrl)}
              target="_blank"
              rel="noreferrer"
              className="hover:text-sky-400 transition-colors"
            >
              Instagram
            </a>
            <span>·</span>
            <a
              href={sanitizeUrl(db.school.youtubeUrl)}
              target="_blank"
              rel="noreferrer"
              className="hover:text-sky-400 transition-colors"
            >
              YouTube
            </a>
          </div>
        </div>

        {/* Tautan Profil & Akademik */}
        <div>
          <h3 className="text-sm font-semibold text-white mb-4">Profil & Akademik</h3>
          <ul className="space-y-2.5 text-sm">
            {[
              { label: 'Profil Sekolah', page: 'profil' },
              { label: 'Visi & Misi', page: 'visi-misi' },
              { label: 'Guru & Tenaga Kependidikan', page: 'guru-tendik' },
              { label: 'Statistik Siswa', page: 'statistik-siswa' },
              { label: 'Data Rombongan Belajar', page: 'rombel' },
              { label: 'Kalender Pendidikan', page: 'kalender' },
            ].map((link) => (
              <li key={link.page}>
                <button
                  type="button"
                  onClick={() => onNavigate(link.page)}
                  className="text-slate-400 hover:text-white transition-colors cursor-pointer"
                >
                  {link.label}
                </button>
              </li>
            ))}
          </ul>
        </div>

        {/* Layanan & Informasi */}
        <div>
          <h3 className="text-sm font-semibold text-white mb-4">Layanan & Informasi</h3>
          <ul className="space-y-2.5 text-sm">
            {[
              { label: 'PPDB Online', page: 'ppdb' },
              { label: 'Berita Sekolah', page: 'berita' },
              { label: 'Pengumuman Resmi', page: 'pengumuman' },
              { label: 'Galeri Foto & Video', page: 'galeri-foto' },
              { label: 'Download Dokumen', page: 'download' },
              { label: 'Kontak & Lokasi', page: 'kontak' },
            ].map((link) => (
              <li key={link.page}>
                <button
                  type="button"
                  onClick={() => onNavigate(link.page)}
                  className="text-slate-400 hover:text-white transition-colors cursor-pointer"
                >
                  {link.label}
                </button>
              </li>
            ))}
          </ul>
        </div>

        {/* Kontak & Paket Deploy */}
        <div className="space-y-4">
          <h3 className="text-sm font-semibold text-white">Kontak Resmi</h3>
          <ul className="space-y-3 text-sm text-slate-400">
            <li className="flex items-start gap-2.5">
              <MapPin className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
              <span>{db.school.address}</span>
            </li>
            <li className="flex items-center gap-2.5">
              <Phone className="w-4 h-4 text-sky-400 shrink-0" />
              <span className="tabular-nums">{db.school.phone}</span>
            </li>
            <li className="flex items-center gap-2.5">
              <Mail className="w-4 h-4 text-sky-400 shrink-0" />
              <span>{db.school.email}</span>
            </li>
            <li className="flex items-center gap-2.5">
              <Globe className="w-4 h-4 text-sky-400 shrink-0" />
              <span>{db.school.website}</span>
            </li>
          </ul>
          <div className="pt-2 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={onOpenDeliverables}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-sky-300 transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Unduh 4 Paket Deploy
            </button>
            <button
              type="button"
              onClick={onOpenAdmin}
              className="px-3 py-2 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 transition-colors cursor-pointer"
            >
              Panel Admin
            </button>
          </div>
        </div>
      </div>

      <div className="border-t border-slate-800/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-400">
          <span>
            © {new Date().getFullYear()} {db.settings.footerCopyright}
          </span>
          <span>School Portal CMS v1.0 Fix · Tahun Pelajaran {db.settings.academicYear}</span>
        </div>
      </div>
    </footer>
  );
};
