import React, { useMemo, useState } from 'react';
import { Bar, Doughnut } from 'react-chartjs-2';
import { Search, Trophy, Users } from 'lucide-react';
import { usePortalStore } from '../../core/store';
import '../shared/ChartSetup';

interface PublicAcademicPagesProps {
  page: string;
}

export const PublicAcademicPages: React.FC<PublicAcademicPagesProps> = ({ page }) => {
  const { db } = usePortalStore();
  const [search, setSearch] = useState('');
  const [filterVal, setFilterVal] = useState('ALL');
  const [tab, setTab] = useState<'guru' | 'tendik'>('guru');

  const subjects = useMemo(
    () => Array.from(new Set(db.teachers.map((t) => t.subject))),
    [db.teachers],
  );

  if (page === 'guru-tendik') {
    const filteredTeachers = db.teachers.filter((t) => {
      const q = search.toLowerCase();
      const matchQ =
        !q ||
        t.name.toLowerCase().includes(q) ||
        t.subject.toLowerCase().includes(q) ||
        t.nip.includes(q);
      const matchSub = filterVal === 'ALL' || t.subject === filterVal;
      return matchQ && matchSub;
    });

    const filteredStaff = db.staff.filter((s) => {
      const q = search.toLowerCase();
      return (
        !q ||
        s.name.toLowerCase().includes(q) ||
        s.position.toLowerCase().includes(q) ||
        s.unit.toLowerCase().includes(q)
      );
    });

    return (
      <div>
        <div className="bg-white border-b border-slate-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
            <div className="text-xs font-semibold uppercase tracking-wider text-blue-700">
              Sumber Daya Manusia
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-1">
              Guru & Tenaga Kependidikan
            </h1>
            <p className="text-sm sm:text-base text-slate-600 mt-2">
              Daftar pendidik dan tenaga kependidikan aktif di {db.school.name}.
            </p>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="inline-flex p-1 bg-slate-200/70 rounded-lg self-start">
              <button
                type="button"
                onClick={() => {
                  setTab('guru');
                  setFilterVal('ALL');
                }}
                className={`px-4 py-2 text-sm font-semibold rounded-md transition-colors cursor-pointer ${
                  tab === 'guru' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Data Guru ({db.teachers.length})
              </button>
              <button
                type="button"
                onClick={() => setTab('tendik')}
                className={`px-4 py-2 text-sm font-semibold rounded-md transition-colors cursor-pointer ${
                  tab === 'tendik' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Tenaga Kependidikan ({db.staff.length})
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Cari nama, NIP, mapel..."
                  className="h-10 pl-9 pr-3 text-sm bg-white border border-slate-200 rounded-lg w-60 focus:outline-none focus:border-blue-600"
                />
              </div>
              {tab === 'guru' && (
                <select
                  aria-label="Filter mata pelajaran"
                  value={filterVal}
                  onChange={(e) => setFilterVal(e.target.value)}
                  className="h-10 px-3 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600"
                >
                  <option value="ALL">Semua Mata Pelajaran</option>
                  {subjects.map((sub) => (
                    <option key={sub} value={sub}>
                      {sub}
                    </option>
                  ))}
                </select>
              )}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
            {tab === 'guru' ? (
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                    <th className="py-3.5 px-4">Nama Lengkap</th>
                    <th className="py-3.5 px-4">NIP / NUPTK</th>
                    <th className="py-3.5 px-4">Mata Pelajaran</th>
                    <th className="py-3.5 px-4">Pendidikan</th>
                    <th className="py-3.5 px-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredTeachers.map((t) => (
                    <tr key={t.id} className="hover:bg-slate-50/70">
                      <td className="py-3.5 px-4 font-semibold text-slate-900">{t.name}</td>
                      <td className="py-3.5 px-4 font-mono-num text-xs text-slate-600">
                        <div>{t.nip || '-'}</div>
                        <div className="text-slate-400">NUPTK: {t.nuptk || '-'}</div>
                      </td>
                      <td className="py-3.5 px-4 text-slate-700">{t.subject}</td>
                      <td className="py-3.5 px-4 text-slate-600">{t.education}</td>
                      <td className="py-3.5 px-4 text-slate-700 font-medium">{t.employmentStatus}</td>
                    </tr>
                  ))}
                  {filteredTeachers.length === 0 && (
                    <tr>
                      <td colSpan={5} className="py-10 text-center text-slate-500">
                        Tidak ada data guru yang sesuai dengan filter pencarian.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            ) : (
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                    <th className="py-3.5 px-4">Nama Lengkap</th>
                    <th className="py-3.5 px-4">Jabatan</th>
                    <th className="py-3.5 px-4">Unit Kerja</th>
                    <th className="py-3.5 px-4">NIP / NUPTK</th>
                    <th className="py-3.5 px-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredStaff.map((s) => (
                    <tr key={s.id} className="hover:bg-slate-50/70">
                      <td className="py-3.5 px-4 font-semibold text-slate-900">{s.name}</td>
                      <td className="py-3.5 px-4 text-slate-700">{s.position}</td>
                      <td className="py-3.5 px-4 text-slate-600">{s.unit}</td>
                      <td className="py-3.5 px-4 font-mono-num text-xs text-slate-600">
                        {s.nip || s.nuptk || '-'}
                      </td>
                      <td className="py-3.5 px-4 text-slate-700 font-medium">{s.employmentStatus}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (page === 'statistik-siswa') {
    const gradeMap: Record<string, number> = {};
    db.classes.forEach((c) => {
      gradeMap[c.gradeLevel] = (gradeMap[c.gradeLevel] || 0) + c.studentCount;
    });
    const maleCount = db.students.filter((s) => s.gender === 'L').length;
    const femaleCount = db.students.filter((s) => s.gender === 'P').length;
    const totalClassStudents = db.classes.reduce((sum, c) => sum + c.studentCount, 0);

    return (
      <div>
        <div className="bg-white border-b border-slate-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
            <div className="text-xs font-semibold uppercase tracking-wider text-blue-700">
              Data Akademik
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-1">
              Data Statistik Siswa
            </h1>
            <p className="text-sm sm:text-base text-slate-600 mt-2">
              Visualisasi persebaran peserta didik berdasarkan tingkat kelas dan komposisi gender TA{' '}
              {db.settings.academicYear}.
            </p>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
            <div className="bg-white border border-slate-200 rounded-xl p-6">
              <div className="text-xs text-slate-500">Total Peserta Didik (Rombel)</div>
              <div className="text-3xl font-extrabold text-slate-900 tabular-nums mt-1">
                {totalClassStudents}
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-6">
              <div className="text-xs text-slate-500">Jumlah Rombongan Belajar</div>
              <div className="text-3xl font-extrabold text-blue-700 tabular-nums mt-1">
                {db.classes.length}
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-6">
              <div className="text-xs text-slate-500">Rata-rata Siswa / Rombel</div>
              <div className="text-3xl font-extrabold text-slate-900 tabular-nums mt-1">
                {db.classes.length ? Math.round(totalClassStudents / db.classes.length) : 0}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6">
              <h2 className="text-base font-bold text-slate-900 mb-4">
                Jumlah Siswa per Tingkat Kelas
              </h2>
              <div className="h-72">
                <Bar
                  data={{
                    labels: Object.keys(gradeMap).map((g) => `Tingkat ${g}`),
                    datasets: [
                      {
                        label: 'Jumlah Siswa',
                        data: Object.values(gradeMap),
                        backgroundColor: '#1d4ed8',
                        borderRadius: 6,
                      },
                    ],
                  }}
                  options={{
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: { legend: { display: false } },
                    scales: { y: { beginAtZero: true } },
                  }}
                />
              </div>
            </div>

            <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6">
              <h2 className="text-base font-bold text-slate-900 mb-4">
                Komposisi Gender (Sampel Data Induk)
              </h2>
              <div className="h-72 flex items-center justify-center">
                <Doughnut
                  data={{
                    labels: ['Laki-laki', 'Perempuan'],
                    datasets: [
                      {
                        data: [maleCount, femaleCount],
                        backgroundColor: ['#1d4ed8', '#38bdf8'],
                        borderWidth: 0,
                      },
                    ],
                  }}
                  options={{
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: { legend: { position: 'bottom' } },
                  }}
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (page === 'rombel') {
    return (
      <div>
        <div className="bg-white border-b border-slate-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
            <div className="text-xs font-semibold uppercase tracking-wider text-blue-700">
              Data Akademik
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-1">
              Data Rombongan Belajar (Rombel)
            </h1>
            <p className="text-sm sm:text-base text-slate-600 mt-2">
              Daftar kelas aktif, wali kelas, kapasitas, dan jumlah peserta didik TA{' '}
              {db.settings.academicYear}.
            </p>
          </div>
        </div>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
          <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="py-3.5 px-4">Kode</th>
                  <th className="py-3.5 px-4">Nama Rombel</th>
                  <th className="py-3.5 px-4">Tingkat</th>
                  <th className="py-3.5 px-4">Program / Jurusan</th>
                  <th className="py-3.5 px-4">Wali Kelas</th>
                  <th className="py-3.5 px-4 text-right">Siswa / Kapasitas</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {db.classes.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50/70">
                    <td className="py-3.5 px-4 font-mono-num text-xs text-slate-600">{c.code}</td>
                    <td className="py-3.5 px-4 font-semibold text-slate-900">{c.name}</td>
                    <td className="py-3.5 px-4 text-slate-700">{c.gradeLevel}</td>
                    <td className="py-3.5 px-4 text-slate-600">{c.major}</td>
                    <td className="py-3.5 px-4 text-slate-700">{c.homeroomTeacher}</td>
                    <td className="py-3.5 px-4 text-right font-mono-num font-semibold text-slate-900">
                      {c.studentCount} / {c.capacity}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  if (page === 'ekstrakurikuler') {
    return (
      <div>
        <div className="bg-white border-b border-slate-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
            <div className="text-xs font-semibold uppercase tracking-wider text-blue-700">
              Kesiswaan
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-1">
              Ekstrakurikuler & Pengembangan Diri
            </h1>
            <p className="text-sm sm:text-base text-slate-600 mt-2">
              Wadah pengembangan minat, bakat, kepemimpinan, dan kreativitas peserta didik.
            </p>
          </div>
        </div>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {db.extracurriculars.map((ex) => (
            <div key={ex.id} className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span className="font-semibold text-blue-700">{ex.schedule}</span>
                <span className="inline-flex items-center gap-1 tabular-nums">
                  <Users className="w-3.5 h-3.5" />
                  {ex.memberCount} anggota
                </span>
              </div>
              <h2 className="text-lg font-bold text-slate-900">{ex.name}</h2>
              <p className="text-sm text-slate-600 leading-relaxed">{ex.description}</p>
              <div className="pt-3 border-t border-slate-100 text-xs text-slate-500 space-y-1">
                <div>
                  <strong className="text-slate-700">Pembina:</strong> {ex.coach}
                </div>
                <div>
                  <strong className="text-slate-700">Lokasi:</strong> {ex.location}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (page === 'prestasi') {
    const filteredAch = db.achievements.filter(
      (a) => filterVal === 'ALL' || a.level === filterVal,
    );
    return (
      <div>
        <div className="bg-white border-b border-slate-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
            <div className="text-xs font-semibold uppercase tracking-wider text-blue-700">
              Kesiswaan & Apresiasi
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-1">
              Prestasi Sekolah & Siswa
            </h1>
            <p className="text-sm sm:text-base text-slate-600 mt-2">
              Rekam jejak kejuaraan akademik, riset, seni, dan olahraga peserta didik.
            </p>
          </div>
        </div>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-6">
          <div className="flex flex-wrap gap-2">
            {['ALL', 'Internasional', 'Nasional', 'Provinsi', 'Kabupaten/Kota'].map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => setFilterVal(lvl)}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  filterVal === lvl
                    ? 'bg-blue-700 text-white'
                    : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                {lvl === 'ALL' ? 'Semua Tingkat' : lvl}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {filteredAch.map((ach) => (
              <div key={ach.id} className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
                <div className="text-xs text-slate-500 flex items-center justify-between">
                  <span className="font-semibold text-blue-700">
                    {ach.level} · {ach.category}
                  </span>
                  <span className="font-mono-num">{ach.year}</span>
                </div>
                <h2 className="text-lg font-bold text-slate-900">{ach.title}</h2>
                <div className="text-sm text-slate-700">
                  <strong>Peraih:</strong> {ach.studentOrTeam}
                </div>
                <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-slate-900">
                    <Trophy className="w-4 h-4 text-amber-600" />
                    {ach.rank}
                  </span>
                  <span>Penyelenggara: {ach.organizer}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (page === 'sarpras') {
    return (
      <div>
        <div className="bg-white border-b border-slate-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
            <div className="text-xs font-semibold uppercase tracking-wider text-blue-700">
              Fasilitas Sekolah
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-1">
              Sarana dan Prasarana
            </h1>
            <p className="text-sm sm:text-base text-slate-600 mt-2">
              Inventaris ruang belajar, laboratorium, perpustakaan, dan sarana penunjang pendidikan.
            </p>
          </div>
        </div>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
          <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="py-3.5 px-4">Kode</th>
                  <th className="py-3.5 px-4">Nama Fasilitas</th>
                  <th className="py-3.5 px-4">Kategori</th>
                  <th className="py-3.5 px-4 text-right">Jumlah</th>
                  <th className="py-3.5 px-4 text-right">Kapasitas</th>
                  <th className="py-3.5 px-4">Kondisi</th>
                  <th className="py-3.5 px-4">Keterangan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {db.facilities.map((f) => (
                  <tr key={f.id} className="hover:bg-slate-50/70">
                    <td className="py-3.5 px-4 font-mono-num text-xs text-slate-600">{f.code}</td>
                    <td className="py-3.5 px-4 font-semibold text-slate-900">{f.name}</td>
                    <td className="py-3.5 px-4 text-slate-600">{f.category}</td>
                    <td className="py-3.5 px-4 text-right font-mono-num">{f.quantity}</td>
                    <td className="py-3.5 px-4 text-right font-mono-num">{f.capacity}</td>
                    <td className="py-3.5 px-4 font-medium text-emerald-700">{f.condition}</td>
                    <td className="py-3.5 px-4 text-slate-600">{f.notes}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  return null;
};
