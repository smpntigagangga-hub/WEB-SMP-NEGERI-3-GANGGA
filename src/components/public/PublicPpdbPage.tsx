import React, { useState } from 'react';
import {
  CheckCircle2,
  ClipboardCheck,
  FileUp,
  Printer,
  Search,
  ShieldAlert,
} from 'lucide-react';
import { usePortalStore } from '../../core/store';
import type { PpdbApplicant, PpdbStatus } from '../../core/types';
import {
  formatIndonesianDate,
  generatePpdbCredentials,
  hasDuplicateValue,
  validateNisn,
} from '../../core/validators';

function statusStyle(status: PpdbStatus): string {
  switch (status) {
    case 'Lulus seleksi':
    case 'Daftar ulang':
      return 'text-emerald-700 bg-emerald-50 border-emerald-200';
    case 'Terverifikasi':
      return 'text-blue-700 bg-blue-50 border-blue-200';
    case 'Perlu perbaikan dokumen':
      return 'text-amber-800 bg-amber-50 border-amber-200';
    case 'Tidak lulus':
      return 'text-red-700 bg-red-50 border-red-200';
    default:
      return 'text-slate-700 bg-slate-100 border-slate-200';
  }
}

export const PublicPpdbPage: React.FC = () => {
  const { db, updateDb, showToast } = usePortalStore();
  const [activeTab, setActiveTab] = useState<'info' | 'daftar' | 'cek' | 'pengumuman'>('info');

  // Registration Form State
  const [form, setForm] = useState({
    fullName: '',
    nisn: '',
    gender: 'L' as 'L' | 'P',
    birthPlace: '',
    birthDate: '',
    originSchool: '',
    track: db.ppdbPeriod.tracks[0]?.name ?? 'Zonasi',
    averageScore: '88.5',
    parentName: '',
    phone: '',
    address: '',
    kkFile: 'KK_Calon_Siswa.pdf',
    raporFile: 'Rapor_SKL.pdf',
    fotoFile: 'Pas_Foto_3x4.jpg',
  });
  const [formError, setFormError] = useState('');
  const [createdApplicant, setCreatedApplicant] = useState<PpdbApplicant | null>(null);

  // Status Check State (with rate limit)
  const [lookupReg, setLookupReg] = useState('');
  const [lookupPin, setLookupPin] = useState('');
  const [lookupAttempts, setLookupAttempts] = useState<number[]>([]);
  const [lookupError, setLookupError] = useState('');
  const [foundApplicantId, setFoundApplicantId] = useState<number | null>(null);
  const [revisionFileName, setRevisionFileName] = useState('');
  const [resultSearch, setResultSearch] = useState('');

  const foundApplicant =
    db.ppdbApplicants.find((a) => a.id === foundApplicantId) ?? null;

  const handleRegisterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (!db.ppdbPeriod.isOpen) {
      setFormError('Maaf, pendaftaran PPDB saat ini sedang ditutup oleh panitia.');
      return;
    }

    if (!form.fullName.trim() || !form.originSchool.trim() || !form.parentName.trim() || !form.phone.trim()) {
      setFormError('Mohon lengkapi seluruh kolom wajib bertanda bintang.');
      return;
    }

    const nisnCheck = validateNisn(form.nisn);
    if (!nisnCheck.valid) {
      setFormError(nisnCheck.message ?? 'Format NISN tidak valid.');
      return;
    }

    if (hasDuplicateValue(db.ppdbApplicants, (a) => a.nisn, form.nisn)) {
      setFormError('NISN ini sudah terdaftar pada periode PPDB aktif. Silakan gunakan menu Cek Status.');
      return;
    }

    const scoreNum = Number(form.averageScore);
    if (Number.isNaN(scoreNum) || scoreNum < 0 || scoreNum > 100) {
      setFormError('Rata-rata nilai rapor harus berada antara 0 sampai 100.');
      return;
    }

    const { registrationNumber, pin } = generatePpdbCredentials(
      db.ppdbApplicants.map((a) => a.registrationNumber),
      2026,
    );
    const nextId = Math.max(0, ...db.ppdbApplicants.map((a) => a.id)) + 1;
    const today = new Date().toISOString().slice(0, 10);

    const newApplicant: PpdbApplicant = {
      id: nextId,
      schoolId: db.school.id,
      periodId: db.ppdbPeriod.id,
      registrationNumber,
      pin,
      fullName: form.fullName.trim(),
      nisn: form.nisn.trim(),
      gender: form.gender,
      birthPlace: form.birthPlace.trim() || 'Indonesia',
      birthDate: form.birthDate || '2011-01-01',
      originSchool: form.originSchool.trim(),
      track: form.track,
      averageScore: scoreNum,
      parentName: form.parentName.trim(),
      phone: form.phone.trim(),
      address: form.address.trim() || '-',
      status: 'Menunggu verifikasi',
      verificationNotes: 'Pendaftaran berhasil diterima. Menunggu pemeriksaan berkas oleh Panitia PPDB.',
      reregisteredAt: null,
      createdAt: new Date().toISOString(),
      documents: [
        { id: Date.now() + 1, applicantId: nextId, docType: 'Kartu Keluarga', fileName: form.kkFile || 'KK.pdf', uploadedAt: today, verified: false },
        { id: Date.now() + 2, applicantId: nextId, docType: 'Rapor / SKL', fileName: form.raporFile || 'Rapor.pdf', uploadedAt: today, verified: false },
        { id: Date.now() + 3, applicantId: nextId, docType: 'Pas Foto', fileName: form.fotoFile || 'Foto.jpg', uploadedAt: today, verified: false },
      ],
    };

    updateDb(
      (prev) => ({
        ...prev,
        ppdbApplicants: [newApplicant, ...prev.ppdbApplicants],
      }),
      {
        action: 'DAFTAR_PPDB',
        module: 'PPDB Online',
        detail: `Pendaftar baru ${newApplicant.fullName} (${newApplicant.registrationNumber}) jalur ${newApplicant.track}.`,
      },
    );

    setCreatedApplicant(newApplicant);
    setLookupReg(newApplicant.registrationNumber);
    setLookupPin(newApplicant.pin);
    showToast('success', `Pendaftaran berhasil! Nomor Anda: ${newApplicant.registrationNumber}`);
  };

  const handleLookup = (e: React.FormEvent) => {
    e.preventDefault();
    setLookupError('');
    const now = Date.now();
    const recent = lookupAttempts.filter((t) => now - t < 15 * 60 * 1000);
    if (recent.length >= 5) {
      setLookupError('Terlalu banyak percobaan gagal (maks. 5x / 15 menit). Mohon tunggu beberapa saat.');
      return;
    }

    const match = db.ppdbApplicants.find(
      (a) =>
        a.registrationNumber.toUpperCase() === lookupReg.trim().toUpperCase() &&
        a.pin === lookupPin.trim(),
    );

    if (!match) {
      setLookupAttempts([...recent, now]);
      setFoundApplicantId(null);
      setLookupError('Nomor Pendaftaran atau PIN 6-digit tidak cocok. Periksa kembali bukti pendaftaran Anda.');
      return;
    }

    setFoundApplicantId(match.id);
  };

  const handleUploadRevision = (applicant: PpdbApplicant) => {
    const fileLabel = revisionFileName.trim() || `Perbaikan_Berkas_${applicant.registrationNumber}.pdf`;
    updateDb(
      (prev) => ({
        ...prev,
        ppdbApplicants: prev.ppdbApplicants.map((a) =>
          a.id === applicant.id
            ? {
                ...a,
                status: 'Menunggu verifikasi',
                verificationNotes: `Dokumen perbaikan (${fileLabel}) telah diunggah oleh pendaftar dan menunggu verifikasi ulang.`,
                documents: [
                  ...a.documents,
                  {
                    id: Date.now(),
                    applicantId: a.id,
                    docType: 'Kartu Keluarga',
                    fileName: fileLabel,
                    uploadedAt: new Date().toISOString().slice(0, 10),
                    verified: false,
                  },
                ],
              }
            : a,
        ),
      }),
      {
        action: 'PERBAIKAN_BERKAS',
        module: 'PPDB Online',
        detail: `${applicant.registrationNumber} mengunggah perbaikan berkas (${fileLabel}).`,
      },
    );
    setRevisionFileName('');
    showToast('success', 'Dokumen perbaikan berhasil diunggah. Status kembali ke Menunggu verifikasi.');
  };

  const handleConfirmReregistration = (applicant: PpdbApplicant) => {
    updateDb(
      (prev) => ({
        ...prev,
        ppdbApplicants: prev.ppdbApplicants.map((a) =>
          a.id === applicant.id
            ? {
                ...a,
                status: 'Daftar ulang',
                reregisteredAt: new Date().toISOString(),
                verificationNotes: 'Konfirmasi daftar ulang daring telah tercatat oleh sistem.',
              }
            : a,
        ),
      }),
      {
        action: 'DAFTAR_ULANG',
        module: 'PPDB Online',
        detail: `${applicant.fullName} (${applicant.registrationNumber}) mengonfirmasi Daftar Ulang.`,
      },
    );
    showToast('success', 'Selamat! Konfirmasi Daftar Ulang Anda telah berhasil dicatat.');
  };

  const printableApplicant = createdApplicant ?? foundApplicant;

  return (
    <div>
      {/* Header Banner */}
      <div className="no-print bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-5">
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-blue-700">
              Penerimaan Peserta Didik Baru · TA {db.ppdbPeriod.academicYear}
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-1">
              {db.ppdbPeriod.title}
            </h1>
            <p className="text-sm sm:text-base text-slate-600 mt-2">
              Status:{' '}
              <strong className={db.ppdbPeriod.isOpen ? 'text-emerald-700' : 'text-red-700'}>
                {db.ppdbPeriod.isOpen ? 'Pendaftaran Dibuka' : 'Pendaftaran Ditutup'}
              </strong>{' '}
              · Periode {formatIndonesianDate(db.ppdbPeriod.startDate)} s.d.{' '}
              {formatIndonesianDate(db.ppdbPeriod.endDate)} · Kuota{' '}
              <strong className="tabular-nums">{db.ppdbPeriod.totalQuota}</strong> siswa
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5 bg-slate-100 p-1 rounded-lg w-fit">
            {[
              { id: 'info', label: 'Info & Kuota' },
              { id: 'daftar', label: 'Formulir Pendaftaran' },
              { id: 'cek', label: 'Cek Status & Perbaikan' },
              { id: 'pengumuman', label: 'Pengumuman Seleksi' },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id as typeof activeTab)}
                className={`px-4 py-2 rounded-md text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  activeTab === t.id
                    ? 'bg-white text-blue-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="no-print max-w-7xl mx-auto px-4 sm:px-6 py-10">
        {/* TAB 1: INFO, KUOTA, SYARAT & JADWAL */}
        {activeTab === 'info' && (
          <div className="space-y-8">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {db.ppdbPeriod.tracks.map((tr) => {
                const count = db.ppdbApplicants.filter((a) => a.track === tr.name).length;
                return (
                  <div key={tr.name} className="bg-white border border-slate-200 rounded-xl p-5 space-y-2">
                    <div className="text-xs font-semibold text-blue-700">Jalur {tr.name}</div>
                    <div className="text-2xl font-extrabold text-slate-900 tabular-nums">
                      {tr.quota} <span className="text-xs font-normal text-slate-500">kursi</span>
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed">{tr.description}</p>
                    <div className="pt-2 border-t border-slate-100 text-xs text-slate-500 tabular-nums">
                      Pendaftar tercatat: <strong className="text-slate-800">{count}</strong>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                <h2 className="text-lg font-bold text-slate-900">Persyaratan Pendaftaran</h2>
                <ul className="space-y-3">
                  {db.ppdbPeriod.requirements.map((req, idx) => (
                    <li key={idx} className="flex items-start gap-2.5 text-sm text-slate-700">
                      <CheckCircle2 className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" />
                      <span>{req}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                <h2 className="text-lg font-bold text-slate-900">Linimasa Tahapan PPDB</h2>
                <div className="space-y-4">
                  {db.ppdbPeriod.scheduleSteps.map((st, idx) => (
                    <div key={idx} className="border-b border-slate-100 last:border-0 pb-3 last:pb-0">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-bold text-slate-900">{st.phase}</span>
                        <span className="text-xs font-semibold text-blue-700">{st.dateRange}</span>
                      </div>
                      <p className="text-xs text-slate-600 mt-1">{st.detail}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => setActiveTab('daftar')}
                className="h-11 px-6 rounded-lg text-sm font-semibold text-white cursor-pointer"
                style={{ backgroundColor: 'var(--school-primary)' }}
              >
                Mulai Isi Formulir Pendaftaran
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('cek')}
                className="h-11 px-6 rounded-lg text-sm font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 cursor-pointer"
              >
                Cek Status Pendaftaran
              </button>
            </div>
          </div>
        )}

        {/* TAB 2: FORMULIR PENDAFTARAN ONLINE */}
        {activeTab === 'daftar' && (
          <div className="max-w-4xl mx-auto space-y-6">
            {createdApplicant ? (
              <div className="bg-white border border-emerald-200 rounded-xl p-6 sm:p-8 space-y-6">
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
                    <ClipboardCheck className="w-6 h-6" />
                  </div>
                  <div>
                    <h2 className="text-xl font-bold text-slate-900">
                      Pendaftaran Berhasil Diterima!
                    </h2>
                    <p className="text-sm text-slate-600 mt-1">
                      Simpan Nomor Pendaftaran dan PIN 6-digit di bawah ini untuk memantau status
                      verifikasi dan pengumuman hasil seleksi.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-slate-50 border border-slate-200 rounded-xl p-5">
                  <div>
                    <div className="text-xs text-slate-500">Nomor Pendaftaran</div>
                    <div className="text-2xl font-extrabold font-mono-num text-blue-700 mt-1">
                      {createdApplicant.registrationNumber}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-500">PIN Rahasia (6-Digit)</div>
                    <div className="text-2xl font-extrabold font-mono-num text-slate-900 mt-1">
                      {createdApplicant.pin}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="h-11 px-5 rounded-lg text-sm font-semibold text-white inline-flex items-center gap-2 cursor-pointer"
                    style={{ backgroundColor: 'var(--school-primary)' }}
                  >
                    <Printer className="w-4 h-4" />
                    Cetak Bukti Pendaftaran (PDF)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setFoundApplicantId(createdApplicant.id);
                      setActiveTab('cek');
                    }}
                    className="h-11 px-5 rounded-lg text-sm font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 cursor-pointer"
                  >
                    Lihat Status Pendaftaran
                  </button>
                  <button
                    type="button"
                    onClick={() => setCreatedApplicant(null)}
                    className="h-11 px-5 rounded-lg text-sm font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
                  >
                    Daftar Calon Siswa Lain
                  </button>
                </div>
              </div>
            ) : (
              <form
                onSubmit={handleRegisterSubmit}
                className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6"
              >
                <div>
                  <h2 className="text-xl font-bold text-slate-900">
                    Formulir Pendaftaran Calon Peserta Didik Baru
                  </h2>
                  <p className="text-sm text-slate-500 mt-1">
                    Pastikan NISN (10 digit) dan data berkas sesuai dengan dokumen resmi.
                  </p>
                </div>

                {formError && (
                  <div className="p-4 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700 flex items-center gap-2">
                    <ShieldAlert className="w-4 h-4 shrink-0" />
                    <span>{formError}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="ppdb-name" className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Nama Lengkap Sesuai Akta *
                    </label>
                    <input
                      id="ppdb-name"
                      type="text"
                      required
                      value={form.fullName}
                      onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                      placeholder="Contoh: Raditya Pratama"
                      className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600"
                    />
                  </div>
                  <div>
                    <label htmlFor="ppdb-nisn" className="block text-xs font-semibold text-slate-700 mb-1.5">
                      NISN (10 Digit Angka) *
                    </label>
                    <input
                      id="ppdb-nisn"
                      type="text"
                      required
                      maxLength={10}
                      value={form.nisn}
                      onChange={(e) => setForm({ ...form, nisn: e.target.value.replace(/\D/g, '') })}
                      placeholder="0124589999"
                      className="w-full h-10 px-3 text-sm font-mono-num border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600"
                    />
                  </div>
                  <div>
                    <label htmlFor="ppdb-gender" className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Jenis Kelamin *
                    </label>
                    <select
                      id="ppdb-gender"
                      value={form.gender}
                      onChange={(e) => setForm({ ...form, gender: e.target.value as 'L' | 'P' })}
                      className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600"
                    >
                      <option value="L">Laki-laki</option>
                      <option value="P">Perempuan</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="ppdb-track" className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Jalur Pendaftaran *
                    </label>
                    <select
                      id="ppdb-track"
                      value={form.track}
                      onChange={(e) => setForm({ ...form, track: e.target.value })}
                      className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600"
                    >
                      {db.ppdbPeriod.tracks.map((t) => (
                        <option key={t.name} value={t.name}>
                          {t.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="ppdb-origin" className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Asal Sekolah *
                    </label>
                    <input
                      id="ppdb-origin"
                      type="text"
                      required
                      value={form.originSchool}
                      onChange={(e) => setForm({ ...form, originSchool: e.target.value })}
                      placeholder="SMP Negeri / MTs asal"
                      className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600"
                    />
                  </div>
                  <div>
                    <label htmlFor="ppdb-score" className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Rata-Rata Nilai Rapor (0–100) *
                    </label>
                    <input
                      id="ppdb-score"
                      type="number"
                      step="0.1"
                      min="0"
                      max="100"
                      required
                      value={form.averageScore}
                      onChange={(e) => setForm({ ...form, averageScore: e.target.value })}
                      className="w-full h-10 px-3 text-sm font-mono-num border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600"
                    />
                  </div>
                  <div>
                    <label htmlFor="ppdb-birthplace" className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Tempat Lahir
                    </label>
                    <input
                      id="ppdb-birthplace"
                      type="text"
                      value={form.birthPlace}
                      onChange={(e) => setForm({ ...form, birthPlace: e.target.value })}
                      placeholder="Kota kelahiran"
                      className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600"
                    />
                  </div>
                  <div>
                    <label htmlFor="ppdb-birthdate" className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Tanggal Lahir
                    </label>
                    <input
                      id="ppdb-birthdate"
                      type="date"
                      value={form.birthDate}
                      onChange={(e) => setForm({ ...form, birthDate: e.target.value })}
                      className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600"
                    />
                  </div>
                  <div>
                    <label htmlFor="ppdb-parent" className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Nama Orang Tua / Wali *
                    </label>
                    <input
                      id="ppdb-parent"
                      type="text"
                      required
                      value={form.parentName}
                      onChange={(e) => setForm({ ...form, parentName: e.target.value })}
                      placeholder="Nama lengkap wali"
                      className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600"
                    />
                  </div>
                  <div>
                    <label htmlFor="ppdb-phone" className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Nomor WhatsApp Aktif *
                    </label>
                    <input
                      id="ppdb-phone"
                      type="tel"
                      required
                      value={form.phone}
                      onChange={(e) => setForm({ ...form, phone: e.target.value })}
                      placeholder="0812-xxxx-xxxx"
                      className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label htmlFor="ppdb-address" className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Alamat Domisili Lengkap
                    </label>
                    <textarea
                      id="ppdb-address"
                      rows={2}
                      value={form.address}
                      onChange={(e) => setForm({ ...form, address: e.target.value })}
                      placeholder="Jalan, RT/RW, Kelurahan, Kecamatan"
                      className="w-full p-3 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600"
                    />
                  </div>
                </div>

                {/* Unggah Berkas Persyaratan */}
                <div className="border-t border-slate-200 pt-5 space-y-3">
                  <div className="text-sm font-bold text-slate-900 flex items-center gap-2">
                    <FileUp className="w-4 h-4 text-blue-700" />
                    Lampiran Berkas Persyaratan (PDF / JPG / PNG)
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    {[
                      { label: 'Scan Kartu Keluarga', key: 'kkFile' as const },
                      { label: 'Scan Rapor / SKL', key: 'raporFile' as const },
                      { label: 'Pas Foto 3x4', key: 'fotoFile' as const },
                    ].map((f) => (
                      <div key={f.key} className="border border-slate-200 rounded-lg p-3 bg-slate-50">
                        <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                          {f.label}
                        </label>
                        <input
                          type="file"
                          accept=".pdf,.jpg,.jpeg,.png"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) setForm({ ...form, [f.key]: file.name });
                          }}
                          className="w-full text-xs text-slate-600"
                        />
                        <div className="text-[11px] text-slate-500 mt-1 truncate">
                          Berkas: {form[f.key]}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex justify-end">
                  <button
                    type="submit"
                    className="h-11 px-6 rounded-lg text-sm font-semibold text-white cursor-pointer"
                    style={{ backgroundColor: 'var(--school-primary)' }}
                  >
                    Kirim Pendaftaran PPDB
                  </button>
                </div>
              </form>
            )}
          </div>
        )}

        {/* TAB 3: CEK STATUS & PERBAIKAN DOKUMEN */}
        {activeTab === 'cek' && (
          <div className="max-w-3xl mx-auto space-y-6">
            <form
              onSubmit={handleLookup}
              className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
            >
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Cek Status Verifikasi & Perbaikan Dokumen
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  Contoh uji coba: <span className="font-mono-num">PPDB-2026-0001</span> (PIN{' '}
                  <span className="font-mono-num">482910</span> · Lulus seleksi) atau{' '}
                  <span className="font-mono-num">PPDB-2026-0002</span> (PIN{' '}
                  <span className="font-mono-num">739204</span> · Perlu perbaikan dokumen).
                </p>
              </div>

              {lookupError && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
                  {lookupError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                <div className="sm:col-span-6">
                  <label htmlFor="cek-reg" className="block text-xs font-semibold text-slate-700 mb-1">
                    Nomor Pendaftaran
                  </label>
                  <input
                    id="cek-reg"
                    type="text"
                    required
                    value={lookupReg}
                    onChange={(e) => setLookupReg(e.target.value)}
                    placeholder="PPDB-2026-0001"
                    className="w-full h-10 px-3 text-sm font-mono-num border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600"
                  />
                </div>
                <div className="sm:col-span-3">
                  <label htmlFor="cek-pin" className="block text-xs font-semibold text-slate-700 mb-1">
                    PIN 6-Digit
                  </label>
                  <input
                    id="cek-pin"
                    type="text"
                    required
                    maxLength={6}
                    value={lookupPin}
                    onChange={(e) => setLookupPin(e.target.value.replace(/\D/g, ''))}
                    placeholder="482910"
                    className="w-full h-10 px-3 text-sm font-mono-num border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600"
                  />
                </div>
                <div className="sm:col-span-3 flex items-end">
                  <button
                    type="submit"
                    className="w-full h-10 rounded-lg text-sm font-semibold text-white cursor-pointer"
                    style={{ backgroundColor: 'var(--school-primary)' }}
                  >
                    Cek Status
                  </button>
                </div>
              </div>
            </form>

            {foundApplicant && (
              <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
                  <div>
                    <div className="text-xs font-mono-num text-slate-500">
                      {foundApplicant.registrationNumber} · NISN {foundApplicant.nisn}
                    </div>
                    <h3 className="text-xl font-bold text-slate-900 mt-0.5">
                      {foundApplicant.fullName}
                    </h3>
                    <div className="text-xs text-slate-600 mt-0.5">
                      {foundApplicant.originSchool} · Jalur {foundApplicant.track} · Nilai{' '}
                      <span className="tabular-nums font-semibold">{foundApplicant.averageScore}</span>
                    </div>
                  </div>
                  <div
                    className={`px-3.5 py-1.5 rounded-lg border text-xs font-bold self-start ${statusStyle(
                      foundApplicant.status,
                    )}`}
                  >
                    {foundApplicant.status}
                  </div>
                </div>

                <div className="text-sm text-slate-700 bg-slate-50 border border-slate-200 rounded-lg p-4">
                  <div className="text-xs font-semibold text-slate-500 mb-1">Catatan Panitia</div>
                  {foundApplicant.verificationNotes}
                </div>

                {/* Aksi Perbaikan Dokumen jika diminta */}
                {foundApplicant.status === 'Perlu perbaikan dokumen' && (
                  <div className="border border-amber-200 bg-amber-50/70 rounded-xl p-4 space-y-3">
                    <div className="text-sm font-bold text-amber-900">
                      Unggah Perbaikan Dokumen
                    </div>
                    <div className="flex flex-col sm:flex-row gap-3">
                      <input
                        type="file"
                        accept=".pdf,.jpg,.jpeg,.png"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) setRevisionFileName(file.name);
                        }}
                        className="text-xs text-slate-700 flex-1 bg-white border border-amber-200 rounded-lg p-2"
                      />
                      <button
                        type="button"
                        onClick={() => handleUploadRevision(foundApplicant)}
                        className="h-10 px-4 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold whitespace-nowrap cursor-pointer"
                      >
                        Kirim Perbaikan Dokumen
                      </button>
                    </div>
                  </div>
                )}

                {/* Konfirmasi Daftar Ulang jika Lulus Seleksi */}
                {foundApplicant.status === 'Lulus seleksi' && (
                  <div className="border border-emerald-200 bg-emerald-50/70 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="text-sm text-emerald-900">
                      <strong>Selamat, Anda dinyatakan Lulus Seleksi!</strong> Silakan lakukan
                      konfirmasi Daftar Ulang sebelum batas waktu berakhir.
                    </div>
                    <button
                      type="button"
                      onClick={() => handleConfirmReregistration(foundApplicant)}
                      className="h-10 px-4 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold whitespace-nowrap cursor-pointer"
                    >
                      Konfirmasi Daftar Ulang
                    </button>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                  <div className="text-xs text-slate-500">
                    Berkas tersimpan ({foundApplicant.documents.length}):{' '}
                    {foundApplicant.documents.map((d) => d.fileName).join(', ')}
                  </div>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="h-10 px-4 rounded-lg text-xs font-semibold text-white inline-flex items-center gap-1.5 cursor-pointer"
                    style={{ backgroundColor: 'var(--school-primary)' }}
                  >
                    <Printer className="w-4 h-4" />
                    Cetak Bukti Pendaftaran (PDF)
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 4: PENGUMUMAN SELEKSI */}
        {activeTab === 'pengumuman' && (
          <div className="space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Pengumuman Hasil Seleksi PPDB {db.ppdbPeriod.academicYear}
                </h2>
                <p className="text-xs text-slate-500">
                  Menampilkan calon peserta didik berstatus Lulus seleksi & Daftar ulang.
                </p>
              </div>
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={resultSearch}
                  onChange={(e) => setResultSearch(e.target.value)}
                  placeholder="Cari nama / nomor pendaftaran..."
                  className="h-10 pl-9 pr-3 text-sm bg-white border border-slate-200 rounded-lg w-64 focus:outline-none focus:border-blue-600"
                />
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                    <th className="py-3.5 px-4">No. Pendaftaran</th>
                    <th className="py-3.5 px-4">Nama Peserta Didik</th>
                    <th className="py-3.5 px-4">Asal Sekolah</th>
                    <th className="py-3.5 px-4">Jalur</th>
                    <th className="py-3.5 px-4 text-right">Nilai</th>
                    <th className="py-3.5 px-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {db.ppdbApplicants
                    .filter((a) => a.status === 'Lulus seleksi' || a.status === 'Daftar ulang')
                    .filter((a) => {
                      const q = resultSearch.toLowerCase();
                      return (
                        !q ||
                        a.fullName.toLowerCase().includes(q) ||
                        a.registrationNumber.toLowerCase().includes(q)
                      );
                    })
                    .map((a) => (
                      <tr key={a.id}>
                        <td className="py-3.5 px-4 font-mono-num text-xs font-semibold text-blue-700">
                          {a.registrationNumber}
                        </td>
                        <td className="py-3.5 px-4 font-semibold text-slate-900">{a.fullName}</td>
                        <td className="py-3.5 px-4 text-slate-600">{a.originSchool}</td>
                        <td className="py-3.5 px-4 text-slate-700">{a.track}</td>
                        <td className="py-3.5 px-4 text-right font-mono-num">{a.averageScore}</td>
                        <td className="py-3.5 px-4 font-semibold text-emerald-700">{a.status}</td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Print-to-PDF Proof Sheet (Hanya tampil saat window.print()) */}
      {printableApplicant && (
        <div className="hidden print-only p-8 max-w-2xl mx-auto text-black">
          <div className="border-b-2 border-black pb-4 mb-6 text-center">
            <div className="text-lg font-bold uppercase">{db.school.name}</div>
            <div className="text-xs">
              NPSN: {db.school.npsn} · Akreditasi {db.school.accreditation} · {db.school.address}
            </div>
            <div className="text-base font-bold mt-3">
              BUKTI PENDAFTARAN PPDB ONLINE TA {db.ppdbPeriod.academicYear}
            </div>
          </div>
          <table className="w-full text-sm border-collapse">
            <tbody>
              {[
                ['Nomor Pendaftaran', printableApplicant.registrationNumber],
                ['PIN Akses (6-Digit)', printableApplicant.pin],
                ['Nama Lengkap', printableApplicant.fullName],
                ['NISN', printableApplicant.nisn],
                ['Asal Sekolah', printableApplicant.originSchool],
                ['Jalur Pendaftaran', printableApplicant.track],
                ['Rata-Rata Rapor', String(printableApplicant.averageScore)],
                ['Orang Tua / Wali', printableApplicant.parentName],
                ['Status Terkini', printableApplicant.status],
              ].map(([k, v]) => (
                <tr key={k} className="border-b border-slate-300">
                  <td className="py-2 font-semibold w-48">{k}</td>
                  <td className="py-2">: {v}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="mt-8 text-xs text-slate-600">
            Dicetak melalui sistem resmi School Portal CMS v1.0 Fix pada{' '}
            {new Date().toLocaleString('id-ID')}.
          </div>
        </div>
      )}
    </div>
  );
};
