import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Calendar,
  ChevronLeft,
  ChevronRight,
  MapPin,
  Megaphone,
  Trophy,
} from 'lucide-react';
import { usePortalStore } from '../../core/store';
import { formatIndonesianDate, sanitizeUrl } from '../../core/validators';

interface PublicHomeProps {
  onNavigate: (page: string, param?: string) => void;
}

export const PublicHome: React.FC<PublicHomeProps> = ({ onNavigate }) => {
  const { db } = usePortalStore();
  const activeSliders = db.sliders
    .filter((s) => s.isActive)
    .sort((a, b) => a.sortOrder - b.sortOrder);
  const [slideIdx, setSlideIdx] = useState(0);

  useEffect(() => {
    if (activeSliders.length <= 1) return;
    const timer = window.setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % activeSliders.length);
    }, 6500);
    return () => window.clearInterval(timer);
  }, [activeSliders.length]);

  const currentSlide = activeSliders[slideIdx % Math.max(1, activeSliders.length)];

  const totalStudents = db.classes.reduce((sum, c) => sum + c.studentCount, 0) || db.students.length;
  const totalTeachersStaff = db.teachers.length + db.staff.length;
  const publishedNews = db.news
    .filter((n) => n.status === 'Published')
    .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
  const leadNews = publishedNews[0];
  const secondaryNews = publishedNews.slice(1, 4);

  const getCategoryName = (catId: number) =>
    db.newsCategories.find((c) => c.id === catId)?.name ?? 'Umum';

  return (
    <div className="space-y-0">
      {/* 1. Hero Slider */}
      <section className="relative bg-slate-900 overflow-hidden">
        {currentSlide && (
          <div className="relative min-h-[460px] lg:min-h-[540px] flex items-end">
            <img
              src={sanitizeUrl(currentSlide.imageUrl)}
              alt={currentSlide.title}
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-900/55 to-slate-900/25" />
            <div className="absolute inset-0 bg-gradient-to-r from-slate-950/75 via-slate-950/35 to-transparent" />

            <div className="relative z-10 max-w-7xl mx-auto w-full px-4 sm:px-6 py-12 lg:py-16">
              <div className="max-w-3xl space-y-4">
                <p className="text-xs sm:text-sm font-semibold text-sky-300 tracking-wide">
                  {db.school.name} · Jenjang {db.school.level} · Akreditasi {db.school.accreditation}
                </p>
                <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-white leading-tight tracking-tight">
                  {currentSlide.title}
                </h1>
                <p className="text-sm sm:text-base text-slate-200 leading-relaxed max-w-2xl">
                  {currentSlide.subtitle}
                </p>
                <div className="pt-2 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => onNavigate(currentSlide.ctaTarget || 'ppdb')}
                    className="h-11 px-5 rounded-lg text-sm font-semibold text-white inline-flex items-center gap-2 transition-opacity hover:opacity-95 cursor-pointer"
                    style={{ backgroundColor: 'var(--school-primary)' }}
                  >
                    {currentSlide.ctaLabel || 'Selengkapnya'}
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('profil')}
                    className="h-11 px-5 rounded-lg text-sm font-semibold text-white bg-white/15 hover:bg-white/25 backdrop-blur-xs transition-colors cursor-pointer"
                  >
                    Profil Sekolah
                  </button>
                </div>
              </div>

              {activeSliders.length > 1 && (
                <div className="mt-8 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    {activeSliders.map((s, idx) => (
                      <button
                        key={s.id}
                        type="button"
                        aria-label={`Tampilkan slide ${idx + 1}`}
                        onClick={() => setSlideIdx(idx)}
                        className={`h-1.5 rounded-full transition-all cursor-pointer ${
                          idx === slideIdx ? 'w-8 bg-sky-400' : 'w-2.5 bg-white/40 hover:bg-white/70'
                        }`}
                      />
                    ))}
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      aria-label="Slide sebelumnya"
                      onClick={() =>
                        setSlideIdx((prev) => (prev - 1 + activeSliders.length) % activeSliders.length)
                      }
                      className="w-9 h-9 rounded-lg bg-white/15 hover:bg-white/25 text-white flex items-center justify-center cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      aria-label="Slide berikutnya"
                      onClick={() => setSlideIdx((prev) => (prev + 1) % activeSliders.length)}
                      className="w-9 h-9 rounded-lg bg-white/15 hover:bg-white/25 text-white flex items-center justify-center cursor-pointer"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </section>

      {/* 2. Full-Width Counter Statistik Strip */}
      <section className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 grid grid-cols-2 lg:grid-cols-4 gap-6 lg:divide-x lg:divide-slate-200">
          {[
            { label: 'Peserta Didik Aktif', value: `${totalStudents}+`, sub: `TA ${db.settings.academicYear}` },
            { label: 'Guru & Tenaga Kependidikan', value: `${totalTeachersStaff}`, sub: 'Pendidik Tersertifikasi' },
            { label: 'Rombongan Belajar', value: `${db.classes.length}`, sub: 'Kelas Digital Aktif' },
            { label: 'Prestasi Tercatat', value: `${db.achievements.length}+`, sub: 'Tingkat Provinsi & Nasional' },
          ].map((stat, idx) => (
            <div key={stat.label} className={idx > 0 ? 'lg:pl-6' : ''}>
              <div
                className="text-3xl lg:text-4xl font-extrabold tabular-nums tracking-tight"
                style={{ color: 'var(--school-primary)' }}
              >
                {stat.value}
              </div>
              <div className="text-sm font-semibold text-slate-900 mt-1">{stat.label}</div>
              <div className="text-xs text-slate-500 mt-0.5">{stat.sub}</div>
            </div>
          ))}
        </div>
      </section>

      {/* 3. Sambutan Kepala Sekolah & Profil Singkat */}
      <section className="py-14 lg:py-18 bg-[#f8fafc]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-4">
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
              <img
                src={sanitizeUrl(db.school.principalPhotoUrl)}
                alt={db.school.principalName}
                referrerPolicy="no-referrer"
                className="w-full aspect-square object-cover"
              />
              <div className="p-4 border-t border-slate-100">
                <div className="text-base font-bold text-slate-900">{db.school.principalName}</div>
                <div className="text-xs text-slate-500 mt-0.5">
                  Kepala {db.school.name} · NIP {db.school.principalNip}
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-8 space-y-5">
            <div className="text-xs font-semibold tracking-wider uppercase text-blue-700">
              Sambutan Kepala Sekolah
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 leading-snug">
              Mewujudkan Ekosistem Belajar Inklusif, Unggul, dan Transparan
            </h2>
            <p className="text-base text-slate-600 leading-relaxed">{db.school.principalGreeting}</p>
            <p className="text-sm text-slate-500 leading-relaxed border-t border-slate-200 pt-4">
              {db.profile.overview}
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <button
                type="button"
                onClick={() => onNavigate('kepala-sekolah')}
                className="h-10 px-4 rounded-lg text-sm font-semibold text-white cursor-pointer"
                style={{ backgroundColor: 'var(--school-primary)' }}
              >
                Profil Kepala Sekolah
              </button>
              <button
                type="button"
                onClick={() => onNavigate('visi-misi')}
                className="h-10 px-4 rounded-lg text-sm font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 cursor-pointer"
              >
                Visi & Misi Sekolah
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Berita Terbaru (3-Tier Editorial Salience) */}
      <section className="py-14 lg:py-18 bg-white border-y border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <div className="text-xs font-semibold tracking-wider uppercase text-blue-700">
                Warta Sekolah
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-1">
                Berita & Publikasi Terbaru
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('berita')}
              className="text-sm font-semibold text-blue-700 hover:text-blue-900 inline-flex items-center gap-1.5 cursor-pointer self-start sm:self-auto"
            >
              Lihat Semua Berita
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            {leadNews && (
              <article className="lg:col-span-7 flex flex-col border border-slate-200 rounded-xl overflow-hidden bg-white">
                <div className="aspect-[16/10] bg-slate-100 overflow-hidden">
                  <img
                    src={sanitizeUrl(leadNews.thumbnailUrl)}
                    alt={leadNews.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover hover:scale-[1.02] transition-transform duration-300"
                  />
                </div>
                <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
                  <div className="space-y-2.5">
                    <div className="text-xs text-slate-500 flex items-center gap-2">
                      <span className="font-semibold text-blue-700">
                        {getCategoryName(leadNews.categoryId)}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{formatIndonesianDate(leadNews.publishedAt)}</span>
                      <span aria-hidden="true">·</span>
                      <span>{leadNews.authorName}</span>
                    </div>
                    <h3 className="text-xl sm:text-2xl font-bold text-slate-900 leading-snug">
                      <button
                        type="button"
                        onClick={() => onNavigate('berita-detail', String(leadNews.id))}
                        className="text-left hover:text-blue-700 transition-colors cursor-pointer"
                      >
                        {leadNews.title}
                      </button>
                    </h3>
                    <p className="text-sm text-slate-600 leading-relaxed">{leadNews.excerpt}</p>
                  </div>
                  <div>
                    <button
                      type="button"
                      onClick={() => onNavigate('berita-detail', String(leadNews.id))}
                      className="text-sm font-semibold text-blue-700 hover:underline inline-flex items-center gap-1 cursor-pointer"
                    >
                      Baca Selengkapnya
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </article>
            )}

            <div className="lg:col-span-5 flex flex-col divide-y divide-slate-200 border border-slate-200 rounded-xl bg-white">
              {secondaryNews.map((item) => (
                <article key={item.id} className="p-5 flex gap-4 items-start">
                  <img
                    src={sanitizeUrl(item.thumbnailUrl)}
                    alt={item.title}
                    referrerPolicy="no-referrer"
                    className="w-24 h-20 rounded-lg object-cover shrink-0 bg-slate-100"
                  />
                  <div className="min-w-0 space-y-1.5">
                    <div className="text-xs text-slate-500">
                      <span className="font-medium text-blue-700">
                        {getCategoryName(item.categoryId)}
                      </span>{' '}
                      · {formatIndonesianDate(item.publishedAt)}
                    </div>
                    <h3 className="text-sm font-bold text-slate-900 leading-snug line-clamp-2">
                      <button
                        type="button"
                        onClick={() => onNavigate('berita-detail', String(item.id))}
                        className="text-left hover:text-blue-700 transition-colors cursor-pointer"
                      >
                        {item.title}
                      </button>
                    </h3>
                    <p className="text-xs text-slate-600 line-clamp-2">{item.excerpt}</p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 5. Pengumuman & Agenda Kegiatan */}
      <section className="py-14 lg:py-18 bg-[#f8fafc]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-2 gap-10">
          {/* Pengumuman */}
          <div className="space-y-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Megaphone className="w-5 h-5 text-blue-700" />
                <h2 className="text-xl font-bold text-slate-900">Pengumuman Resmi</h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('pengumuman')}
                className="text-sm font-semibold text-blue-700 hover:underline cursor-pointer"
              >
                Semua Pengumuman
              </button>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-200">
              {db.announcements.slice(0, 3).map((ann) => (
                <div key={ann.id} className="p-5 space-y-1.5">
                  <div className="text-xs text-slate-500">
                    <span className="font-semibold text-slate-700">{ann.category}</span> ·{' '}
                    {formatIndonesianDate(ann.publishedAt)}
                    {ann.isPinned ? ' · Penting' : ''}
                  </div>
                  <h3 className="text-base font-bold text-slate-900">{ann.title}</h3>
                  <p className="text-sm text-slate-600 leading-relaxed">{ann.content}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Agenda */}
          <div className="space-y-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Calendar className="w-5 h-5 text-blue-700" />
                <h2 className="text-xl font-bold text-slate-900">Agenda & Kalender</h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('agenda')}
                className="text-sm font-semibold text-blue-700 hover:underline cursor-pointer"
              >
                Semua Agenda
              </button>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-200">
              {db.agendas.slice(0, 4).map((ag) => (
                <div key={ag.id} className="p-5 flex items-start gap-4">
                  <div className="w-14 shrink-0 text-center border border-slate-200 rounded-lg py-1.5 bg-slate-50">
                    <div className="text-lg font-extrabold text-blue-700 tabular-nums leading-none">
                      {ag.startDate.slice(8, 10)}
                    </div>
                    <div className="text-[11px] font-medium text-slate-500 mt-1">
                      {ag.startDate.slice(0, 7)}
                    </div>
                  </div>
                  <div className="min-w-0 space-y-1">
                    <div className="text-xs text-slate-500">{ag.type}</div>
                    <h3 className="text-sm font-bold text-slate-900">{ag.title}</h3>
                    <div className="text-xs text-slate-500 flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{ag.location}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 6. Prestasi & Galeri Foto Preview */}
      <section className="py-14 lg:py-18 bg-white border-t border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-12">
          {/* Prestasi */}
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
              <div>
                <div className="text-xs font-semibold tracking-wider uppercase text-blue-700">
                  Apresiasi Siswa
                </div>
                <h2 className="text-2xl font-bold text-slate-900 mt-1">Prestasi Terbaru</h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('prestasi')}
                className="text-sm font-semibold text-blue-700 hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                Lihat Semua Prestasi
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
              {db.achievements.slice(0, 4).map((ach) => (
                <div
                  key={ach.id}
                  className="border border-slate-200 rounded-xl p-5 bg-white flex flex-col justify-between space-y-3"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs text-slate-500">
                      <span className="font-semibold text-blue-700">{ach.level}</span>
                      <span className="tabular-nums">{ach.year}</span>
                    </div>
                    <h3 className="text-sm font-bold text-slate-900 leading-snug">{ach.title}</h3>
                    <p className="text-xs text-slate-600">{ach.studentOrTeam}</p>
                  </div>
                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1 font-semibold text-slate-800">
                      <Trophy className="w-3.5 h-3.5 text-amber-600" />
                      {ach.rank}
                    </span>
                    <span>{ach.category}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Galeri Foto Preview */}
          <div className="space-y-6">
            <div className="flex items-end justify-between">
              <div>
                <div className="text-xs font-semibold tracking-wider uppercase text-blue-700">
                  Dokumentasi
                </div>
                <h2 className="text-2xl font-bold text-slate-900 mt-1">Galeri Kegiatan Sekolah</h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('galeri-foto')}
                className="text-sm font-semibold text-blue-700 hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                Buka Galeri Foto
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {db.galleries
                .flatMap((g) => g.photos)
                .slice(0, 4)
                .map((photo) => (
                  <button
                    key={photo.id}
                    type="button"
                    onClick={() => onNavigate('galeri-foto')}
                    className="group relative aspect-[4/3] rounded-xl overflow-hidden bg-slate-100 text-left cursor-pointer"
                  >
                    <img
                      src={sanitizeUrl(photo.imageUrl)}
                      alt={photo.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/85 via-slate-950/30 to-transparent p-3">
                      <div className="text-xs font-semibold text-white line-clamp-1">
                        {photo.title}
                      </div>
                    </div>
                  </button>
                ))}
            </div>
          </div>
        </div>
      </section>

      {/* 7. Banner PPDB Online & Peta Lokasi */}
      <section className="py-14 bg-[#f8fafc] border-t border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          <div
            className="lg:col-span-7 rounded-2xl p-8 lg:p-10 text-white flex flex-col justify-between space-y-6"
            style={{ backgroundColor: 'var(--school-primary)' }}
          >
            <div className="space-y-3">
              <div className="text-xs font-semibold uppercase tracking-wider text-sky-200">
                Penerimaan Peserta Didik Baru · TA {db.ppdbPeriod.academicYear}
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold leading-snug">
                {db.ppdbPeriod.title}
              </h2>
              <p className="text-sm sm:text-base text-blue-100 leading-relaxed">
                Status Pendaftaran:{' '}
                <strong className="text-white">
                  {db.ppdbPeriod.isOpen ? 'Sedang Dibuka' : 'Ditutup'}
                </strong>{' '}
                · Total Daya Tampung:{' '}
                <strong className="text-white tabular-nums">{db.ppdbPeriod.totalQuota} Siswa</strong>{' '}
                melalui jalur {db.ppdbPeriod.tracks.map((t) => t.name).join(', ')}.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => onNavigate('ppdb')}
                className="h-11 px-5 rounded-lg bg-white text-blue-800 text-sm font-bold hover:bg-blue-50 transition-colors cursor-pointer"
              >
                Daftar Sekarang / Cek Status
              </button>
              <button
                type="button"
                onClick={() => onNavigate('download')}
                className="h-11 px-5 rounded-lg bg-white/15 hover:bg-white/25 text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                Unduh Brosur PPDB
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col">
            <iframe
              title={`Peta Lokasi ${db.school.name}`}
              src={sanitizeUrl(db.school.mapEmbedUrl)}
              className="w-full h-56 lg:flex-1 border-0 bg-slate-100"
              loading="lazy"
            />
            <div className="p-5 border-t border-slate-200 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="text-sm font-bold text-slate-900">Lokasi Kampus</div>
                <div className="text-xs text-slate-500 truncate">{db.school.address}</div>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('kontak')}
                className="text-xs font-semibold text-blue-700 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
              >
                Hubungi Kami
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
