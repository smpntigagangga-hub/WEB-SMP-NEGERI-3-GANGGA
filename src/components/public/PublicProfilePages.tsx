import React from 'react';
import { Calendar, CheckCircle2, MapPin } from 'lucide-react';
import { usePortalStore } from '../../core/store';
import { formatIndonesianDate, sanitizeHtml, sanitizeUrl } from '../../core/validators';

interface PublicProfilePagesProps {
  page: string;
  param?: string;
}

const PageBanner: React.FC<{ kicker: string; title: string; subtitle: string }> = ({
  kicker,
  title,
  subtitle,
}) => (
  <div className="bg-white border-b border-slate-200">
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
      <div className="text-xs font-semibold uppercase tracking-wider text-blue-700">{kicker}</div>
      <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-1">{title}</h1>
      <p className="text-sm sm:text-base text-slate-600 mt-2 max-w-3xl">{subtitle}</p>
    </div>
  </div>
);

export const PublicProfilePages: React.FC<PublicProfilePagesProps> = ({ page, param }) => {
  const { db } = usePortalStore();

  if (page === 'profil') {
    return (
      <div>
        <PageBanner
          kicker="Profil Satuan Pendidikan"
          title={`Profil ${db.school.name}`}
          subtitle={db.school.tagline}
        />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
            <h2 className="text-xl font-bold text-slate-900">Gambaran Umum</h2>
            <p className="text-base text-slate-600 leading-relaxed">{db.profile.overview}</p>
            <h3 className="text-lg font-bold text-slate-900 pt-2">Kurikulum & Program Unggulan</h3>
            <p className="text-base text-slate-600 leading-relaxed">{db.profile.academicProgram}</p>
          </div>
          <aside className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-6 space-y-4 h-fit">
            <h3 className="text-base font-bold text-slate-900 border-b border-slate-100 pb-3">
              Identitas Resmi Sekolah
            </h3>
            <dl className="divide-y divide-slate-100 text-sm">
              {[
                ['Nama Sekolah', db.school.name],
                ['Jenjang', db.school.level],
                ['NPSN', db.school.npsn],
                ['Akreditasi', db.school.accreditation],
                ['Kepala Sekolah', db.school.principalName],
                ['Tahun Pelajaran', db.settings.academicYear],
                ['Telepon', db.school.phone],
                ['Email', db.school.email],
              ].map(([k, v]) => (
                <div key={k} className="py-2.5 flex justify-between gap-4">
                  <dt className="text-slate-500">{k}</dt>
                  <dd className="font-semibold text-slate-900 text-right tabular-nums">{v}</dd>
                </div>
              ))}
            </dl>
          </aside>
        </div>
      </div>
    );
  }

  if (page === 'sejarah') {
    return (
      <div>
        <PageBanner
          kicker="Profil Sekolah"
          title="Sejarah Singkat Sekolah"
          subtitle={`Perjalanan dedikasi ${db.school.name} dalam mencerdaskan kehidupan bangsa.`}
        />
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10">
          <article className="bg-white border border-slate-200 rounded-xl p-6 sm:p-10 space-y-6">
            <p className="text-base text-slate-700 leading-loose">{db.profile.history}</p>
            <div className="border-t border-slate-200 pt-6 grid grid-cols-1 sm:grid-cols-3 gap-6">
              <div>
                <div className="text-xs font-semibold text-slate-500">Status Akreditasi</div>
                <div className="text-xl font-bold text-slate-900 mt-1">{db.school.accreditation}</div>
              </div>
              <div>
                <div className="text-xs font-semibold text-slate-500">Jenjang Pendidikan</div>
                <div className="text-xl font-bold text-slate-900 mt-1">{db.school.level}</div>
              </div>
              <div>
                <div className="text-xs font-semibold text-slate-500">NPSN Nasional</div>
                <div className="text-xl font-bold text-slate-900 mt-1 tabular-nums">{db.school.npsn}</div>
              </div>
            </div>
          </article>
        </div>
      </div>
    );
  }

  if (page === 'visi-misi') {
    return (
      <div>
        <PageBanner
          kicker="Arah & Tujuan Pendidikan"
          title="Visi dan Misi Sekolah"
          subtitle={`Landasan strategis pengembangan mutu pembelajaran di ${db.school.name}.`}
        />
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 space-y-8">
          <div className="bg-white border border-slate-200 rounded-xl p-8 text-center space-y-3">
            <div className="text-xs font-semibold uppercase tracking-wider text-blue-700">Visi Sekolah</div>
            <blockquote className="text-xl sm:text-2xl font-bold text-slate-900 leading-relaxed max-w-3xl mx-auto">
              “{db.profile.vision}”
            </blockquote>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-5">
            <h2 className="text-lg font-bold text-slate-900">Misi Sekolah</h2>
            <ol className="space-y-4">
              {db.profile.mission.map((item, idx) => (
                <li key={idx} className="flex items-start gap-3 text-base text-slate-700 leading-relaxed">
                  <CheckCircle2 className="w-5 h-5 text-blue-700 shrink-0 mt-0.5" />
                  <span>{item}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    );
  }

  if (page === 'struktur') {
    return (
      <div>
        <PageBanner
          kicker="Tata Kelola"
          title="Struktur Organisasi Sekolah"
          subtitle={`Susunan pimpinan dan unit kerja fungsional ${db.school.name}.`}
        />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {db.profile.organizationStructure.map((org, idx) => (
              <div key={idx} className="bg-white border border-slate-200 rounded-xl p-6 space-y-2">
                <div className="text-xs font-semibold text-blue-700">{org.department}</div>
                <h2 className="text-base font-bold text-slate-900">{org.position}</h2>
                <p className="text-sm text-slate-600">{org.name}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (page === 'kepala-sekolah') {
    return (
      <div>
        <PageBanner
          kicker="Pimpinan Sekolah"
          title="Profil Kepala Sekolah"
          subtitle={`Sambutan, riwayat pendidikan, dan visi kepemimpinan ${db.school.principalName}.`}
        />
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10">
          <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
            <div className="md:col-span-4 space-y-3">
              <img
                src={sanitizeUrl(db.school.principalPhotoUrl)}
                alt={db.school.principalName}
                referrerPolicy="no-referrer"
                className="w-full aspect-square object-cover rounded-xl border border-slate-200"
              />
              <div>
                <div className="text-base font-bold text-slate-900">{db.school.principalName}</div>
                <div className="text-xs text-slate-500 tabular-nums">NIP {db.school.principalNip}</div>
              </div>
            </div>
            <div className="md:col-span-8 space-y-5">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Sambutan Resmi</h2>
                <p className="text-base text-slate-600 leading-relaxed mt-2">
                  {db.school.principalGreeting}
                </p>
              </div>
              <div className="border-t border-slate-200 pt-4 space-y-3 text-sm text-slate-600">
                <div>
                  <span className="font-semibold text-slate-900">Riwayat Pendidikan: </span>
                  {db.profile.principalProfile.education}
                </div>
                <div>
                  <span className="font-semibold text-slate-900">Pengalaman: </span>
                  {db.profile.principalProfile.careerSummary}
                </div>
                <div>
                  <span className="font-semibold text-slate-900">Motto Kepemimpinan: </span>“
                  {db.profile.principalProfile.motto}”
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (page === 'akademik') {
    return (
      <div>
        <PageBanner
          kicker="Kurikulum & Pembelajaran"
          title="Program Akademik"
          subtitle={`Implementasi kurikulum dan layanan pembelajaran ${db.school.name} TA ${db.settings.academicYear}.`}
        />
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-4">
            <h2 className="text-xl font-bold text-slate-900">Struktur Kurikulum</h2>
            <p className="text-base text-slate-600 leading-relaxed">{db.profile.curriculumSummary}</p>
            <h3 className="text-lg font-bold text-slate-900 pt-2">Program Penguatan & Riset</h3>
            <p className="text-base text-slate-600 leading-relaxed">{db.profile.academicProgram}</p>
          </div>

          {db.pages.filter((p) => p.status === 'Published').length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {db.pages
                .filter((p) => p.status === 'Published')
                .map((cmsPage) => (
                  <div
                    key={cmsPage.id}
                    className="bg-white border border-slate-200 rounded-xl p-6 space-y-3"
                  >
                    <h3 className="text-lg font-bold text-slate-900">{cmsPage.title}</h3>
                    <div
                      className="school-prose text-sm text-slate-600 leading-relaxed space-y-2"
                      dangerouslySetInnerHTML={{ __html: sanitizeHtml(cmsPage.content) }}
                    />
                  </div>
                ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  if (page === 'kalender') {
    const calendarItems = db.agendas.filter((a) => a.type === 'Kalender Pendidikan');
    return (
      <div>
        <PageBanner
          kicker="Akademik"
          title="Kalender Pendidikan"
          subtitle={`Jadwal kegiatan akademik resmi Tahun Pelajaran ${db.settings.academicYear}.`}
        />
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10">
          <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-200">
            {calendarItems.map((item) => (
              <div key={item.id} className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="text-xs font-semibold text-blue-700 inline-flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5" />
                    {formatIndonesianDate(item.startDate)}
                    {item.endDate !== item.startDate ? ` — ${formatIndonesianDate(item.endDate)}` : ''}
                  </div>
                  <h2 className="text-base font-bold text-slate-900">{item.title}</h2>
                  <p className="text-sm text-slate-600">{item.description}</p>
                </div>
                <div className="text-xs text-slate-500 inline-flex items-center gap-1 shrink-0">
                  <MapPin className="w-3.5 h-3.5" />
                  {item.location}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // Custom CMS Page fallback
  const customPage = db.pages.find((p) => p.slug === param || p.slug === page);
  if (customPage) {
    return (
      <div>
        <PageBanner
          kicker="Informasi Sekolah"
          title={customPage.title}
          subtitle={customPage.seoDescription}
        />
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10">
          <article
            className="bg-white border border-slate-200 rounded-xl p-8 school-prose text-slate-700 leading-relaxed space-y-4"
            dangerouslySetInnerHTML={{ __html: sanitizeHtml(customPage.content) }}
          />
        </div>
      </div>
    );
  }

  return null;
};
