import React, { useEffect, useState } from 'react';
import { Save } from 'lucide-react';
import { compressImageFile } from '../../core/imageCompress';
import { usePortalStore } from '../../core/store';
import type { SchoolLevel } from '../../core/types';

interface AdminIdentityAndProfileProps {
  mode: 'identitas' | 'profil' | 'pengaturan';
}

const LEVELS: SchoolLevel[] = ['SD', 'SMP', 'SMA', 'SMK', 'MTs', 'MA'];

export const AdminIdentityAndProfile: React.FC<AdminIdentityAndProfileProps> = ({ mode }) => {
  const { db, updateDb, showToast } = usePortalStore();

  const [schoolForm, setSchoolForm] = useState(db.school);
  const [profileForm, setProfileForm] = useState({
    ...db.profile,
    missionText: db.profile.mission.join('\n'),
    principalProfile: {
      education: db.profile.principalProfile?.education ?? '',
      careerSummary: db.profile.principalProfile?.careerSummary ?? '',
      motto: db.profile.principalProfile?.motto ?? '',
    },
  });
  const [settingsForm, setSettingsForm] = useState(db.settings);

  useEffect(() => {
    setSchoolForm(db.school);
  }, [db.school, mode]);

  useEffect(() => {
    setProfileForm({
      ...db.profile,
      missionText: db.profile.mission.join('\n'),
      principalProfile: {
        education: db.profile.principalProfile?.education ?? '',
        careerSummary: db.profile.principalProfile?.careerSummary ?? '',
        motto: db.profile.principalProfile?.motto ?? '',
      },
    });
  }, [db.profile, mode]);

  useEffect(() => {
    setSettingsForm(db.settings);
  }, [db.settings, mode]);

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5_000_000) {
      showToast('error', 'Ukuran logo maksimal 5 MB.');
      return;
    }
    try {
      const compressed = await compressImageFile(file, { maxDimension: 512, quality: 0.85 });
      setSchoolForm((prev) => ({ ...prev, logoUrl: compressed }));
      showToast('info', 'Logo berhasil dikompresi. Klik "Simpan Identitas" untuk menerapkan.');
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Gagal memproses logo.');
    }
  };

  const handlePrincipalPhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5_000_000) {
      showToast('error', 'Ukuran foto kepala sekolah maksimal 5 MB.');
      return;
    }
    try {
      const compressed = await compressImageFile(file, { maxDimension: 640, quality: 0.78 });
      setSchoolForm((prev) => ({ ...prev, principalPhotoUrl: compressed }));
      showToast('info', 'Foto berhasil dikompresi. Klik "Simpan Identitas" untuk menerapkan.');
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Gagal memproses foto.');
    }
  };

  if (mode === 'identitas') {
    const handleSaveIdentity = (e: React.FormEvent) => {
      e.preventDefault();
      if (!schoolForm.name.trim() || !schoolForm.npsn.trim()) {
        showToast('error', 'Nama sekolah dan NPSN wajib diisi.');
        return;
      }
      updateDb(
        (prev) => ({
          ...prev,
          school: { ...schoolForm, updatedAt: new Date().toISOString() },
        }),
        {
          action: 'UBAH',
          module: 'Identitas Sekolah',
          detail: `Memperbarui identitas sekolah menjadi ${schoolForm.name} (${schoolForm.level}, NPSN ${schoolForm.npsn}).`,
        },
      );
      showToast('success', 'Identitas sekolah & warna tema langsung diterapkan ke Website Publik.');
    };

    return (
      <form
        onSubmit={handleSaveIdentity}
        className="bg-white border border-slate-200 rounded-xl p-6 space-y-6"
      >
        <div className="border-b border-slate-200 pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Identitas Sekolah Universal (SD / SMP / SMA / SMK / MTs / MA)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Seluruh perubahan langsung tercermin real-time di header, beranda, profil, dan bukti
              cetak PPDB tanpa menyentuh kode.
            </p>
          </div>
          <button
            type="submit"
            className="h-10 px-5 rounded-lg text-sm font-semibold text-white inline-flex items-center gap-2 self-start cursor-pointer"
            style={{ backgroundColor: 'var(--school-primary)' }}
          >
            <Save className="w-4 h-4" />
            Simpan Identitas
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2">
            <label htmlFor="id-school-name" className="block text-xs font-semibold text-slate-700 mb-1">
              Nama Sekolah *
            </label>
            <input
              id="id-school-name"
              type="text"
              required
              value={schoolForm.name}
              onChange={(e) => setSchoolForm({ ...schoolForm, name: e.target.value })}
              className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600"
            />
          </div>
          <div>
            <label htmlFor="id-level" className="block text-xs font-semibold text-slate-700 mb-1">
              Jenjang Pendidikan *
            </label>
            <select
              id="id-level"
              value={schoolForm.level}
              onChange={(e) => setSchoolForm({ ...schoolForm, level: e.target.value as SchoolLevel })}
              className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600"
            >
              {LEVELS.map((lvl) => (
                <option key={lvl} value={lvl}>
                  {lvl}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="id-npsn" className="block text-xs font-semibold text-slate-700 mb-1">
              NPSN *
            </label>
            <input
              id="id-npsn"
              type="text"
              required
              value={schoolForm.npsn}
              onChange={(e) => setSchoolForm({ ...schoolForm, npsn: e.target.value })}
              className="w-full h-10 px-3 text-sm font-mono-num border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600"
            />
          </div>
          <div>
            <label htmlFor="id-acc" className="block text-xs font-semibold text-slate-700 mb-1">
              Akreditasi
            </label>
            <input
              id="id-acc"
              type="text"
              value={schoolForm.accreditation}
              onChange={(e) => setSchoolForm({ ...schoolForm, accreditation: e.target.value })}
              className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600"
            />
          </div>
          <div>
            <label htmlFor="id-logo-file" className="block text-xs font-semibold text-slate-700 mb-1">
              Unggah Logo Sekolah (PNG/JPG/SVG)
            </label>
            <input
              id="id-logo-file"
              type="file"
              accept="image/*"
              onChange={handleLogoUpload}
              className="w-full text-xs text-slate-600 border border-slate-300 rounded-lg p-2"
            />
          </div>

          <div className="lg:col-span-3">
            <label htmlFor="id-tagline" className="block text-xs font-semibold text-slate-700 mb-1">
              Slogan / Tagline Sekolah
            </label>
            <input
              id="id-tagline"
              type="text"
              value={schoolForm.tagline}
              onChange={(e) => setSchoolForm({ ...schoolForm, tagline: e.target.value })}
              className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600"
            />
          </div>

          {/* Palet Warna Tema */}
          <div>
            <label htmlFor="id-primary" className="block text-xs font-semibold text-slate-700 mb-1">
              Warna Primer (Primary)
            </label>
            <div className="flex items-center gap-2">
              <input
                id="id-primary"
                type="color"
                value={schoolForm.primaryColor}
                onChange={(e) => setSchoolForm({ ...schoolForm, primaryColor: e.target.value })}
                className="w-11 h-10 rounded border border-slate-300 cursor-pointer"
              />
              <input
                type="text"
                value={schoolForm.primaryColor}
                onChange={(e) => setSchoolForm({ ...schoolForm, primaryColor: e.target.value })}
                className="flex-1 h-10 px-3 text-xs font-mono-num border border-slate-300 rounded-lg"
              />
            </div>
          </div>
          <div>
            <label htmlFor="id-accent" className="block text-xs font-semibold text-slate-700 mb-1">
              Warna Aksen (Accent)
            </label>
            <div className="flex items-center gap-2">
              <input
                id="id-accent"
                type="color"
                value={schoolForm.accentColor}
                onChange={(e) => setSchoolForm({ ...schoolForm, accentColor: e.target.value })}
                className="w-11 h-10 rounded border border-slate-300 cursor-pointer"
              />
              <input
                type="text"
                value={schoolForm.accentColor}
                onChange={(e) => setSchoolForm({ ...schoolForm, accentColor: e.target.value })}
                className="flex-1 h-10 px-3 text-xs font-mono-num border border-slate-300 rounded-lg"
              />
            </div>
          </div>
          <div>
            <label htmlFor="id-dark" className="block text-xs font-semibold text-slate-700 mb-1">
              Warna Gelap (Topbar & Footer)
            </label>
            <div className="flex items-center gap-2">
              <input
                id="id-dark"
                type="color"
                value={schoolForm.darkColor}
                onChange={(e) => setSchoolForm({ ...schoolForm, darkColor: e.target.value })}
                className="w-11 h-10 rounded border border-slate-300 cursor-pointer"
              />
              <input
                type="text"
                value={schoolForm.darkColor}
                onChange={(e) => setSchoolForm({ ...schoolForm, darkColor: e.target.value })}
                className="flex-1 h-10 px-3 text-xs font-mono-num border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          <div>
            <label htmlFor="id-email" className="block text-xs font-semibold text-slate-700 mb-1">
              Email Resmi
            </label>
            <input
              id="id-email"
              type="email"
              value={schoolForm.email}
              onChange={(e) => setSchoolForm({ ...schoolForm, email: e.target.value })}
              className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label htmlFor="id-phone" className="block text-xs font-semibold text-slate-700 mb-1">
              Nomor Telepon
            </label>
            <input
              id="id-phone"
              type="text"
              value={schoolForm.phone}
              onChange={(e) => setSchoolForm({ ...schoolForm, phone: e.target.value })}
              className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label htmlFor="id-principal" className="block text-xs font-semibold text-slate-700 mb-1">
              Nama Kepala Sekolah
            </label>
            <input
              id="id-principal"
              type="text"
              value={schoolForm.principalName}
              onChange={(e) => setSchoolForm({ ...schoolForm, principalName: e.target.value })}
              className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label htmlFor="id-principal-nip" className="block text-xs font-semibold text-slate-700 mb-1">
              NIP Kepala Sekolah
            </label>
            <input
              id="id-principal-nip"
              type="text"
              value={schoolForm.principalNip}
              onChange={(e) => setSchoolForm({ ...schoolForm, principalNip: e.target.value })}
              className="w-full h-10 px-3 text-sm font-mono-num border border-slate-300 rounded-lg"
            />
          </div>
          <div className="md:col-span-2">
            <label htmlFor="id-principal-photo" className="block text-xs font-semibold text-slate-700 mb-1">
              Foto Kepala Sekolah (Unggah Gambar maks. 1.5 MB)
            </label>
            <input
              id="id-principal-photo"
              type="file"
              accept="image/*"
              onChange={handlePrincipalPhotoUpload}
              className="w-full text-xs text-slate-600 border border-slate-300 rounded-lg p-2"
            />
          </div>

          <div className="lg:col-span-3">
            <label htmlFor="id-address" className="block text-xs font-semibold text-slate-700 mb-1">
              Alamat Lengkap Sekolah
            </label>
            <input
              id="id-address"
              type="text"
              value={schoolForm.address}
              onChange={(e) => setSchoolForm({ ...schoolForm, address: e.target.value })}
              className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg"
            />
          </div>

          <div className="lg:col-span-3">
            <label htmlFor="id-greeting" className="block text-xs font-semibold text-slate-700 mb-1">
              Sambutan Kepala Sekolah
            </label>
            <textarea
              id="id-greeting"
              rows={4}
              value={schoolForm.principalGreeting}
              onChange={(e) => setSchoolForm({ ...schoolForm, principalGreeting: e.target.value })}
              className="w-full p-3 text-sm border border-slate-300 rounded-lg"
            />
          </div>
        </div>
      </form>
    );
  }

  if (mode === 'profil') {
    const handleSaveProfile = (e: React.FormEvent) => {
      e.preventDefault();
      updateDb(
        (prev) => ({
          ...prev,
          profile: {
            ...profileForm,
            mission: profileForm.missionText
              .split('\n')
              .map((m) => m.trim())
              .filter(Boolean),
          },
        }),
        {
          action: 'UBAH',
          module: 'Profil Sekolah',
          detail: 'Memperbarui konten profil, sejarah, visi, misi, dan program akademik sekolah.',
        },
      );
      showToast('success', 'Profil, Sejarah, Visi & Misi berhasil disimpan.');
    };

    return (
      <form
        onSubmit={handleSaveProfile}
        className="bg-white border border-slate-200 rounded-xl p-6 space-y-5"
      >
        <div className="border-b border-slate-200 pb-4 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900">Kelola Profil, Sejarah & Visi Misi</h2>
            <p className="text-xs text-slate-500">
              Terhubung langsung ke halaman Profil, Sejarah, Visi Misi, dan Akademik.
            </p>
          </div>
          <button
            type="submit"
            className="h-10 px-5 rounded-lg text-sm font-semibold text-white inline-flex items-center gap-2 cursor-pointer"
            style={{ backgroundColor: 'var(--school-primary)' }}
          >
            <Save className="w-4 h-4" />
            Simpan Profil
          </button>
        </div>

        <div className="space-y-4">
          <div>
            <label htmlFor="prof-overview" className="block text-xs font-semibold text-slate-700 mb-1">
              Profil Singkat Sekolah
            </label>
            <textarea
              id="prof-overview"
              rows={3}
              value={profileForm.overview}
              onChange={(e) => setProfileForm({ ...profileForm, overview: e.target.value })}
              className="w-full p-3 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label htmlFor="prof-history" className="block text-xs font-semibold text-slate-700 mb-1">
              Sejarah Sekolah
            </label>
            <textarea
              id="prof-history"
              rows={4}
              value={profileForm.history}
              onChange={(e) => setProfileForm({ ...profileForm, history: e.target.value })}
              className="w-full p-3 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label htmlFor="prof-vision" className="block text-xs font-semibold text-slate-700 mb-1">
              Visi Sekolah
            </label>
            <textarea
              id="prof-vision"
              rows={2}
              value={profileForm.vision}
              onChange={(e) => setProfileForm({ ...profileForm, vision: e.target.value })}
              className="w-full p-3 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label htmlFor="prof-mission" className="block text-xs font-semibold text-slate-700 mb-1">
              Misi Sekolah (satu poin per baris)
            </label>
            <textarea
              id="prof-mission"
              rows={5}
              value={profileForm.missionText}
              onChange={(e) => setProfileForm({ ...profileForm, missionText: e.target.value })}
              className="w-full p-3 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label htmlFor="prof-acad" className="block text-xs font-semibold text-slate-700 mb-1">
              Ringkasan Program Akademik
            </label>
            <textarea
              id="prof-acad"
              rows={3}
              value={profileForm.academicProgram}
              onChange={(e) => setProfileForm({ ...profileForm, academicProgram: e.target.value })}
              className="w-full p-3 text-sm border border-slate-300 rounded-lg"
            />
          </div>

          <div className="border-t border-slate-200 pt-5 space-y-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Profil Kepala Sekolah</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Tampil di halaman publik <strong>Profil → Kepala Sekolah</strong>.
              </p>
            </div>
            <div>
              <label htmlFor="prof-head-edu" className="block text-xs font-semibold text-slate-700 mb-1">
                Riwayat Pendidikan Kepala Sekolah
              </label>
              <textarea
                id="prof-head-edu"
                rows={2}
                value={profileForm.principalProfile.education}
                onChange={(e) =>
                  setProfileForm({
                    ...profileForm,
                    principalProfile: {
                      ...profileForm.principalProfile,
                      education: e.target.value,
                    },
                  })
                }
                className="w-full p-3 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label htmlFor="prof-head-exp" className="block text-xs font-semibold text-slate-700 mb-1">
                Pengalaman / Ringkasan Karier Kepala Sekolah
              </label>
              <textarea
                id="prof-head-exp"
                rows={3}
                value={profileForm.principalProfile.careerSummary}
                onChange={(e) =>
                  setProfileForm({
                    ...profileForm,
                    principalProfile: {
                      ...profileForm.principalProfile,
                      careerSummary: e.target.value,
                    },
                  })
                }
                className="w-full p-3 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label htmlFor="prof-head-motto" className="block text-xs font-semibold text-slate-700 mb-1">
                Motto Kepemimpinan
              </label>
              <textarea
                id="prof-head-motto"
                rows={2}
                value={profileForm.principalProfile.motto}
                onChange={(e) =>
                  setProfileForm({
                    ...profileForm,
                    principalProfile: {
                      ...profileForm.principalProfile,
                      motto: e.target.value,
                    },
                  })
                }
                className="w-full p-3 text-sm border border-slate-300 rounded-lg"
              />
            </div>
          </div>
        </div>
      </form>
    );
  }

  // Pengaturan Website & SEO
  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    updateDb(
      (prev) => ({ ...prev, settings: settingsForm }),
      { action: 'UBAH', module: 'Pengaturan & SEO', detail: 'Memperbarui pengaturan SEO, tahun ajaran, dan metadata situs.' },
    );
    showToast('success', 'Pengaturan website & SEO berhasil disimpan.');
  };

  return (
    <form
      onSubmit={handleSaveSettings}
      className="bg-white border border-slate-200 rounded-xl p-6 space-y-5"
    >
      <div className="border-b border-slate-200 pb-4 flex items-center justify-between">
        <div>
          <h2 className="text-base font-bold text-slate-900">Pengaturan Website, SEO & Open Graph</h2>
          <p className="text-xs text-slate-500">
            Konfigurasi meta tag SEO, tahun pelajaran aktif, dan informasi footer.
          </p>
        </div>
        <button
          type="submit"
          className="h-10 px-5 rounded-lg text-sm font-semibold text-white inline-flex items-center gap-2 cursor-pointer"
          style={{ backgroundColor: 'var(--school-primary)' }}
        >
          <Save className="w-4 h-4" />
          Simpan Pengaturan
        </button>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label htmlFor="seo-title" className="block text-xs font-semibold text-slate-700 mb-1">
            SEO Title Default
          </label>
          <input
            id="seo-title"
            type="text"
            value={settingsForm.seoTitle}
            onChange={(e) => setSettingsForm({ ...settingsForm, seoTitle: e.target.value })}
            className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg"
          />
        </div>
        <div>
          <label htmlFor="seo-year" className="block text-xs font-semibold text-slate-700 mb-1">
            Tahun Pelajaran Aktif
          </label>
          <input
            id="seo-year"
            type="text"
            value={settingsForm.academicYear}
            onChange={(e) => setSettingsForm({ ...settingsForm, academicYear: e.target.value })}
            className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg"
          />
        </div>
        <div className="md:col-span-2">
          <label htmlFor="seo-desc" className="block text-xs font-semibold text-slate-700 mb-1">
            Meta Description
          </label>
          <textarea
            id="seo-desc"
            rows={2}
            value={settingsForm.seoDescription}
            onChange={(e) => setSettingsForm({ ...settingsForm, seoDescription: e.target.value })}
            className="w-full p-3 text-sm border border-slate-300 rounded-lg"
          />
        </div>
        <div>
          <label htmlFor="seo-kw" className="block text-xs font-semibold text-slate-700 mb-1">
            Meta Keywords
          </label>
          <input
            id="seo-kw"
            type="text"
            value={settingsForm.seoKeywords}
            onChange={(e) => setSettingsForm({ ...settingsForm, seoKeywords: e.target.value })}
            className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg"
          />
        </div>
        <div>
          <label htmlFor="seo-footer" className="block text-xs font-semibold text-slate-700 mb-1">
            Teks Hak Cipta Footer
          </label>
          <input
            id="seo-footer"
            type="text"
            value={settingsForm.footerCopyright}
            onChange={(e) => setSettingsForm({ ...settingsForm, footerCopyright: e.target.value })}
            className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg"
          />
        </div>
      </div>
    </form>
  );
};
