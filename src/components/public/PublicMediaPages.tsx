import React, { useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  Download,
  Eye,
  FileText,
  MapPin,
  Search,
  X,
} from 'lucide-react';
import { usePortalStore } from '../../core/store';
import type { GalleryPhoto } from '../../core/types';
import { formatIndonesianDate, sanitizeHtml, sanitizeUrl } from '../../core/validators';

interface PublicMediaPagesProps {
  page: string;
  param?: string;
  onNavigate: (page: string, param?: string) => void;
}

export const PublicMediaPages: React.FC<PublicMediaPagesProps> = ({
  page,
  param,
  onNavigate,
}) => {
  const { db, updateDb, showToast } = usePortalStore();
  const [selectedCat, setSelectedCat] = useState<number | 'ALL'>('ALL');
  const [newsSearch, setNewsSearch] = useState('');
  const [lightboxPhoto, setLightboxPhoto] = useState<GalleryPhoto | null>(null);
  const [selectedAlbumId, setSelectedAlbumId] = useState<number | 'ALL'>('ALL');

  const getCatName = (id: number) => db.newsCategories.find((c) => c.id === id)?.name ?? 'Umum';

  if (page === 'berita') {
    const published = db.news
      .filter((n) => n.status === 'Published')
      .filter((n) => selectedCat === 'ALL' || n.categoryId === selectedCat)
      .filter((n) => {
        const q = newsSearch.toLowerCase();
        return !q || n.title.toLowerCase().includes(q) || n.excerpt.toLowerCase().includes(q);
      })
      .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));

    return (
      <div>
        <div className="bg-white border-b border-slate-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
            <div className="text-xs font-semibold uppercase tracking-wider text-blue-700">
              Warta & Publikasi
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-1">Berita Sekolah</h1>
            <p className="text-sm sm:text-base text-slate-600 mt-2">
              Kabar terbaru kegiatan akademik, prestasi, dan informasi resmi {db.school.name}.
            </p>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setSelectedCat('ALL')}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold cursor-pointer ${
                  selectedCat === 'ALL'
                    ? 'bg-blue-700 text-white'
                    : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                Semua Kategori
              </button>
              {db.newsCategories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCat(cat.id)}
                  className={`px-3.5 py-2 rounded-lg text-xs font-semibold cursor-pointer ${
                    selectedCat === cat.id
                      ? 'bg-blue-700 text-white'
                      : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {cat.name}
                </button>
              ))}
            </div>

            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={newsSearch}
                onChange={(e) => setNewsSearch(e.target.value)}
                placeholder="Cari judul berita..."
                className="h-10 pl-9 pr-3 text-sm bg-white border border-slate-200 rounded-lg w-64 focus:outline-none focus:border-blue-600"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {published.map((item) => (
              <article
                key={item.id}
                className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col"
              >
                <div className="aspect-[16/10] bg-slate-100 overflow-hidden">
                  <img
                    src={sanitizeUrl(item.thumbnailUrl)}
                    alt={item.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                  <div className="space-y-2">
                    <div className="text-xs text-slate-500 flex items-center gap-2">
                      <span className="font-semibold text-blue-700">
                        {getCatName(item.categoryId)}
                      </span>
                      <span>·</span>
                      <span>{formatIndonesianDate(item.publishedAt)}</span>
                    </div>
                    <h2 className="text-base font-bold text-slate-900 leading-snug">
                      <button
                        type="button"
                        onClick={() => onNavigate('berita-detail', String(item.id))}
                        className="text-left hover:text-blue-700 cursor-pointer"
                      >
                        {item.title}
                      </button>
                    </h2>
                    <p className="text-sm text-slate-600 line-clamp-3">{item.excerpt}</p>
                  </div>
                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                    <span>{item.authorName}</span>
                    <span className="inline-flex items-center gap-1 tabular-nums">
                      <Eye className="w-3.5 h-3.5" />
                      {item.views}
                    </span>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (page === 'berita-detail') {
    const article = db.news.find((n) => String(n.id) === param || n.slug === param) ?? db.news[0];
    const related = db.news
      .filter((n) => n.id !== article?.id && n.status === 'Published')
      .slice(0, 3);

    if (!article) return null;

    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 grid grid-cols-1 lg:grid-cols-12 gap-10">
        <article className="lg:col-span-8 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="p-6 sm:p-8 space-y-4">
            <button
              type="button"
              onClick={() => onNavigate('berita')}
              className="text-xs font-semibold text-blue-700 inline-flex items-center gap-1 hover:underline cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Kembali ke Daftar Berita
            </button>
            <div className="text-xs text-slate-500 flex flex-wrap items-center gap-2">
              <span className="font-semibold text-blue-700">{getCatName(article.categoryId)}</span>
              <span>·</span>
              <span>{formatIndonesianDate(article.publishedAt)}</span>
              <span>·</span>
              <span>Oleh {article.authorName}</span>
              <span>·</span>
              <span className="tabular-nums">{article.views} kali dibaca</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 leading-tight">
              {article.title}
            </h1>
          </div>

          <img
            src={sanitizeUrl(article.thumbnailUrl)}
            alt={article.title}
            referrerPolicy="no-referrer"
            className="w-full max-h-[460px] object-cover bg-slate-100"
          />

          <div
            className="p-6 sm:p-8 school-prose text-base text-slate-700 leading-relaxed space-y-4"
            dangerouslySetInnerHTML={{ __html: sanitizeHtml(article.content) }}
          />
        </article>

        <aside className="lg:col-span-4 space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <h2 className="text-base font-bold text-slate-900 border-b border-slate-100 pb-3">
              Berita Terkait
            </h2>
            <div className="space-y-4">
              {related.map((rel) => (
                <button
                  key={rel.id}
                  type="button"
                  onClick={() => onNavigate('berita-detail', String(rel.id))}
                  className="w-full text-left flex gap-3 items-start group cursor-pointer"
                >
                  <img
                    src={sanitizeUrl(rel.thumbnailUrl)}
                    alt={rel.title}
                    referrerPolicy="no-referrer"
                    className="w-20 h-16 rounded-lg object-cover shrink-0 bg-slate-100"
                  />
                  <div className="min-w-0">
                    <div className="text-xs text-slate-500">{formatIndonesianDate(rel.publishedAt)}</div>
                    <div className="text-sm font-semibold text-slate-900 group-hover:text-blue-700 line-clamp-2">
                      {rel.title}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-xl p-5 space-y-2 text-xs text-slate-600">
            <div className="font-bold text-slate-900">Metadata SEO & Open Graph</div>
            <div>
              <strong>og:title:</strong> {article.seoTitle || article.title}
            </div>
            <div>
              <strong>og:description:</strong> {article.seoDescription || article.excerpt}
            </div>
            <div className="font-mono-num text-[11px] text-slate-500">/berita/{article.slug}</div>
          </div>
        </aside>
      </div>
    );
  }

  if (page === 'pengumuman') {
    return (
      <div>
        <div className="bg-white border-b border-slate-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
            <div className="text-xs font-semibold uppercase tracking-wider text-blue-700">
              Informasi Resmi
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-1">
              Pengumuman Sekolah
            </h1>
          </div>
        </div>
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 space-y-4">
          {db.announcements.map((ann) => (
            <div key={ann.id} className="bg-white border border-slate-200 rounded-xl p-6 space-y-2">
              <div className="text-xs text-slate-500 flex items-center gap-2">
                <span className="font-semibold text-blue-700">{ann.category}</span>
                <span>·</span>
                <span>Diterbitkan {formatIndonesianDate(ann.publishedAt)}</span>
                <span>·</span>
                <span>Berlaku s.d. {formatIndonesianDate(ann.expiresAt)}</span>
              </div>
              <h2 className="text-lg font-bold text-slate-900">{ann.title}</h2>
              <p className="text-sm text-slate-600 leading-relaxed">{ann.content}</p>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (page === 'agenda') {
    return (
      <div>
        <div className="bg-white border-b border-slate-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
            <div className="text-xs font-semibold uppercase tracking-wider text-blue-700">
              Jadwal Sekolah
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-1">Agenda Kegiatan</h1>
          </div>
        </div>
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 space-y-4">
          {db.agendas.map((ag) => (
            <div key={ag.id} className="bg-white border border-slate-200 rounded-xl p-6 space-y-2">
              <div className="text-xs text-slate-500 flex flex-wrap items-center gap-3">
                <span className="font-semibold text-blue-700">{ag.type}</span>
                <span className="inline-flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5" />
                  {formatIndonesianDate(ag.startDate)}
                  {ag.endDate !== ag.startDate ? ` — ${formatIndonesianDate(ag.endDate)}` : ''}
                </span>
                <span className="inline-flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5" />
                  {ag.location}
                </span>
              </div>
              <h2 className="text-lg font-bold text-slate-900">{ag.title}</h2>
              <p className="text-sm text-slate-600">{ag.description}</p>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (page === 'galeri-foto') {
    const visibleAlbums =
      selectedAlbumId === 'ALL'
        ? db.galleries
        : db.galleries.filter((g) => g.id === selectedAlbumId);

    return (
      <div>
        <div className="bg-white border-b border-slate-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
            <div className="text-xs font-semibold uppercase tracking-wider text-blue-700">
              Dokumentasi Visual
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-1">Galeri Foto</h1>
            <p className="text-sm sm:text-base text-slate-600 mt-2">
              Klik foto untuk membuka tampilan penuh (Lightbox).
            </p>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setSelectedAlbumId('ALL')}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold cursor-pointer ${
                selectedAlbumId === 'ALL'
                  ? 'bg-blue-700 text-white'
                  : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              Semua Album ({db.galleries.length})
            </button>
            {db.galleries.map((album) => (
              <button
                key={album.id}
                type="button"
                onClick={() => setSelectedAlbumId(album.id)}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold cursor-pointer ${
                  selectedAlbumId === album.id
                    ? 'bg-blue-700 text-white'
                    : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                {album.title}
              </button>
            ))}
          </div>

          {visibleAlbums.map((album) => (
            <section key={album.id} className="space-y-4">
              <div>
                <h2 className="text-xl font-bold text-slate-900">{album.title}</h2>
                <p className="text-sm text-slate-500">
                  {album.description} · {formatIndonesianDate(album.eventDate)}
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {album.photos.map((photo) => (
                  <button
                    key={photo.id}
                    type="button"
                    onClick={() => setLightboxPhoto(photo)}
                    className="group bg-white border border-slate-200 rounded-xl overflow-hidden text-left cursor-pointer"
                  >
                    <div className="aspect-[4/3] bg-slate-100 overflow-hidden">
                      <img
                        src={sanitizeUrl(photo.imageUrl)}
                        alt={photo.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    </div>
                    <div className="p-4">
                      <div className="text-sm font-bold text-slate-900">{photo.title}</div>
                      <div className="text-xs text-slate-500 mt-0.5">{photo.caption}</div>
                    </div>
                  </button>
                ))}
              </div>
            </section>
          ))}
        </div>

        {/* Lightbox Modal */}
        {lightboxPhoto && (
          <div
            className="fixed inset-0 z-50 bg-slate-950/85 flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-label={lightboxPhoto.title}
          >
            <div className="relative max-w-4xl w-full bg-white rounded-xl overflow-hidden shadow-2xl">
              <button
                type="button"
                aria-label="Tutup lightbox"
                onClick={() => setLightboxPhoto(null)}
                className="absolute top-3 right-3 w-10 h-10 rounded-lg bg-slate-900/75 text-white flex items-center justify-center hover:bg-slate-900 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
              <img
                src={sanitizeUrl(lightboxPhoto.imageUrl)}
                alt={lightboxPhoto.title}
                referrerPolicy="no-referrer"
                className="w-full max-h-[72vh] object-contain bg-slate-900"
              />
              <div className="p-5">
                <div className="text-base font-bold text-slate-900">{lightboxPhoto.title}</div>
                <div className="text-sm text-slate-600 mt-1">{lightboxPhoto.caption}</div>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  if (page === 'galeri-video') {
    return (
      <div>
        <div className="bg-white border-b border-slate-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
            <div className="text-xs font-semibold uppercase tracking-wider text-blue-700">
              Dokumentasi Video
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-1">
              Galeri Video YouTube
            </h1>
          </div>
        </div>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 grid grid-cols-1 lg:grid-cols-2 gap-6">
          {db.videos.map((v) => (
            <div key={v.id} className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="aspect-video bg-slate-900">
                <iframe
                  title={v.title}
                  src={`https://www.youtube.com/embed/${v.youtubeId}`}
                  className="w-full h-full border-0"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              </div>
              <div className="p-5 space-y-2">
                <div className="text-xs text-slate-500">
                  <span className="font-semibold text-blue-700">{v.category}</span> ·{' '}
                  {formatIndonesianDate(v.publishedAt)}
                </div>
                <h2 className="text-base font-bold text-slate-900">{v.title}</h2>
                <p className="text-sm text-slate-600">{v.description}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (page === 'download') {
    const handleDownloadDoc = (docId: number, fileName: string, title: string) => {
      updateDb(
        (prev) => ({
          ...prev,
          documents: prev.documents.map((d) =>
            d.id === docId ? { ...d, downloads: d.downloads + 1 } : d,
          ),
        }),
        { action: 'UNDUH', module: 'Dokumen', detail: `Pengunjung mengunduh dokumen ${fileName}.` },
      );

      // Generate real downloadable text/PDF summary file for instant browser verification
      const blob = new Blob(
        [
          `${db.school.name} (NPSN ${db.school.npsn})\nDokumen Resmi: ${title}\nBerkas: ${fileName}\nTahun Pelajaran: ${db.settings.academicYear}\nAlamat: ${db.school.address}\n`,
        ],
        { type: 'text/plain;charset=utf-8' },
      );
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName.replace(/\.pdf$/i, '.txt');
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      showToast('success', `Dokumen "${title}" berhasil diunduh.`);
    };

    return (
      <div>
        <div className="bg-white border-b border-slate-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
            <div className="text-xs font-semibold uppercase tracking-wider text-blue-700">
              Pusat Berkas
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-1">
              Download Dokumen Publik
            </h1>
          </div>
        </div>
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 space-y-4">
          {db.documents.map((doc) => (
            <div
              key={doc.id}
              className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="flex items-start gap-4">
                <div className="w-11 h-11 rounded-lg bg-blue-50 text-blue-700 flex items-center justify-center shrink-0">
                  <FileText className="w-5 h-5" />
                </div>
                <div className="space-y-1">
                  <div className="text-xs text-slate-500">
                    <span className="font-semibold text-blue-700">{doc.category}</span> ·{' '}
                    {doc.fileSize} · Diunduh <span className="tabular-nums font-semibold">{doc.downloads}</span>x
                  </div>
                  <h2 className="text-base font-bold text-slate-900">{doc.title}</h2>
                  <p className="text-sm text-slate-600">{doc.description}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => handleDownloadDoc(doc.id, doc.fileName, doc.title)}
                className="h-10 px-4 rounded-lg text-sm font-semibold text-white inline-flex items-center justify-center gap-2 shrink-0 cursor-pointer"
                style={{ backgroundColor: 'var(--school-primary)' }}
              >
                <Download className="w-4 h-4" />
                Unduh
              </button>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return null;
};
