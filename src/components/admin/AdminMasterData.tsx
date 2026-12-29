import React, { useMemo, useRef, useState } from 'react';
import { Download, Edit3, FileSpreadsheet, Plus, Search, Trash2, Upload, X } from 'lucide-react';
import { usePortalStore } from '../../core/store';
import {
  hasDuplicateValue,
  parseCsv,
  toCsv,
  validateNip,
  validateNisn,
  validateNuptk,
} from '../../core/validators';

export type MasterDataKind =
  | 'guru'
  | 'tendik'
  | 'siswa'
  | 'kelas'
  | 'prestasi'
  | 'ekskul'
  | 'sarpras';

interface FieldSpec {
  key: string;
  label: string;
  required?: boolean;
  type?: 'text' | 'number' | 'select';
  options?: string[];
  mono?: boolean;
}

const MODULE_CONFIG: Record<
  MasterDataKind,
  {
    title: string;
    dbKey:
      | 'teachers'
      | 'staff'
      | 'students'
      | 'classes'
      | 'achievements'
      | 'extracurriculars'
      | 'facilities';
    filterKey: string;
    filterLabel: string;
    fields: FieldSpec[];
    columns: { key: string; label: string; mono?: boolean }[];
  }
> = {
  guru: {
    title: 'Data Guru',
    dbKey: 'teachers',
    filterKey: 'employmentStatus',
    filterLabel: 'Status',
    fields: [
      { key: 'name', label: 'Nama Lengkap', required: true },
      { key: 'nip', label: 'NIP (18 digit)', mono: true },
      { key: 'nuptk', label: 'NUPTK (16 digit)', mono: true },
      { key: 'gender', label: 'Gender', type: 'select', options: ['L', 'P'], required: true },
      { key: 'subject', label: 'Mata Pelajaran', required: true },
      { key: 'education', label: 'Pendidikan Terakhir', required: true },
      { key: 'employmentStatus', label: 'Status Kepegawaian', type: 'select', options: ['PNS', 'PPPK', 'GTY', 'Honorer'] },
      { key: 'email', label: 'Email' },
      { key: 'phone', label: 'Telepon' },
    ],
    columns: [
      { key: 'name', label: 'Nama Guru' },
      { key: 'nip', label: 'NIP', mono: true },
      { key: 'subject', label: 'Mata Pelajaran' },
      { key: 'employmentStatus', label: 'Status' },
    ],
  },
  tendik: {
    title: 'Data Tenaga Kependidikan',
    dbKey: 'staff',
    filterKey: 'employmentStatus',
    filterLabel: 'Status',
    fields: [
      { key: 'name', label: 'Nama Lengkap', required: true },
      { key: 'nip', label: 'NIP (18 digit)', mono: true },
      { key: 'nuptk', label: 'NUPTK (16 digit)', mono: true },
      { key: 'gender', label: 'Gender', type: 'select', options: ['L', 'P'] },
      { key: 'position', label: 'Jabatan', required: true },
      { key: 'unit', label: 'Unit Kerja', required: true },
      { key: 'employmentStatus', label: 'Status', type: 'select', options: ['PNS', 'PPPK', 'PTT'] },
      { key: 'phone', label: 'Telepon' },
    ],
    columns: [
      { key: 'name', label: 'Nama Tendik' },
      { key: 'position', label: 'Jabatan' },
      { key: 'unit', label: 'Unit' },
      { key: 'employmentStatus', label: 'Status' },
    ],
  },
  siswa: {
    title: 'Data Siswa',
    dbKey: 'students',
    filterKey: 'gradeLevel',
    filterLabel: 'Tingkat',
    fields: [
      { key: 'nisn', label: 'NISN (10 digit)', required: true, mono: true },
      { key: 'nis', label: 'NIS Sekolah', required: true, mono: true },
      { key: 'name', label: 'Nama Lengkap Siswa', required: true },
      { key: 'gender', label: 'Gender', type: 'select', options: ['L', 'P'] },
      { key: 'className', label: 'Kelas / Rombel', required: true },
      { key: 'gradeLevel', label: 'Tingkat', type: 'select', options: ['X', 'XI', 'XII', 'VII', 'VIII', 'IX', 'I', 'II', 'III', 'IV', 'V', 'VI'] },
      { key: 'major', label: 'Program / Jurusan' },
      { key: 'status', label: 'Status', type: 'select', options: ['Aktif', 'Lulus', 'Mutasi'] },
      { key: 'parentPhone', label: 'Kontak Orang Tua' },
    ],
    columns: [
      { key: 'nisn', label: 'NISN', mono: true },
      { key: 'name', label: 'Nama Siswa' },
      { key: 'className', label: 'Kelas' },
      { key: 'gender', label: 'L/P' },
      { key: 'status', label: 'Status' },
    ],
  },
  kelas: {
    title: 'Data Kelas / Rombel',
    dbKey: 'classes',
    filterKey: 'gradeLevel',
    filterLabel: 'Tingkat',
    fields: [
      { key: 'code', label: 'Kode Rombel', required: true, mono: true },
      { key: 'name', label: 'Nama Rombel', required: true },
      { key: 'gradeLevel', label: 'Tingkat', required: true },
      { key: 'major', label: 'Program / Jurusan', required: true },
      { key: 'homeroomTeacher', label: 'Wali Kelas', required: true },
      { key: 'capacity', label: 'Kapasitas', type: 'number', required: true },
      { key: 'studentCount', label: 'Jumlah Siswa', type: 'number', required: true },
      { key: 'academicYear', label: 'Tahun Pelajaran', required: true },
    ],
    columns: [
      { key: 'code', label: 'Kode', mono: true },
      { key: 'name', label: 'Nama Rombel' },
      { key: 'homeroomTeacher', label: 'Wali Kelas' },
      { key: 'studentCount', label: 'Siswa', mono: true },
    ],
  },
  prestasi: {
    title: 'Data Prestasi Sekolah & Siswa',
    dbKey: 'achievements',
    filterKey: 'level',
    filterLabel: 'Tingkat',
    fields: [
      { key: 'title', label: 'Nama Kejuaraan / Prestasi', required: true },
      { key: 'studentOrTeam', label: 'Siswa / Tim Peraih', required: true },
      { key: 'category', label: 'Kategori', type: 'select', options: ['Akademik', 'Non-Akademik', 'Olahraga', 'Seni', 'Riset & Teknologi'] },
      { key: 'level', label: 'Tingkat', type: 'select', options: ['Kabupaten/Kota', 'Provinsi', 'Nasional', 'Internasional'] },
      { key: 'rank', label: 'Peringkat / Medali', required: true },
      { key: 'year', label: 'Tahun', type: 'number', required: true },
      { key: 'organizer', label: 'Penyelenggara', required: true },
    ],
    columns: [
      { key: 'title', label: 'Prestasi' },
      { key: 'studentOrTeam', label: 'Peraih' },
      { key: 'level', label: 'Tingkat' },
      { key: 'year', label: 'Tahun', mono: true },
    ],
  },
  ekskul: {
    title: 'Data Ekstrakurikuler',
    dbKey: 'extracurriculars',
    filterKey: 'location',
    filterLabel: 'Lokasi',
    fields: [
      { key: 'name', label: 'Nama Ekstrakurikuler', required: true },
      { key: 'coach', label: 'Pembina / Pelatih', required: true },
      { key: 'schedule', label: 'Jadwal Latihan', required: true },
      { key: 'location', label: 'Lokasi', required: true },
      { key: 'memberCount', label: 'Jumlah Anggota', type: 'number', required: true },
      { key: 'description', label: 'Deskripsi Singkat' },
    ],
    columns: [
      { key: 'name', label: 'Ekstrakurikuler' },
      { key: 'coach', label: 'Pembina' },
      { key: 'schedule', label: 'Jadwal' },
      { key: 'memberCount', label: 'Anggota', mono: true },
    ],
  },
  sarpras: {
    title: 'Data Sarana & Prasarana',
    dbKey: 'facilities',
    filterKey: 'category',
    filterLabel: 'Kategori',
    fields: [
      { key: 'code', label: 'Kode Inventaris', required: true, mono: true },
      { key: 'name', label: 'Nama Fasilitas', required: true },
      { key: 'category', label: 'Kategori', type: 'select', options: ['Ruang Belajar', 'Laboratorium', 'Perpustakaan', 'Olahraga', 'Penunjang'] },
      { key: 'quantity', label: 'Jumlah Unit', type: 'number', required: true },
      { key: 'capacity', label: 'Kapasitas', type: 'number', required: true },
      { key: 'condition', label: 'Kondisi', type: 'select', options: ['Baik', 'Rusak Ringan', 'Perlu Perbaikan'] },
      { key: 'notes', label: 'Keterangan' },
    ],
    columns: [
      { key: 'code', label: 'Kode', mono: true },
      { key: 'name', label: 'Nama Sarpras' },
      { key: 'category', label: 'Kategori' },
      { key: 'condition', label: 'Kondisi' },
    ],
  },
};

function downloadTextFile(filename: string, content: string, mime = 'text/csv;charset=utf-8;') {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export const AdminMasterData: React.FC<{ kind: MasterDataKind }> = ({ kind }) => {
  const { db, updateDb, showToast } = usePortalStore();
  const cfg = MODULE_CONFIG[kind];
  const rawList = db[cfg.dbKey] as unknown as Record<string, unknown>[];

  const [search, setSearch] = useState('');
  const [filterVal, setFilterVal] = useState('ALL');
  const [page, setPage] = useState(1);
  const [editingItem, setEditingItem] = useState<Record<string, unknown> | null>(null);
  const [formState, setFormState] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const pageSize = 8;

  const filterOptions = useMemo(
    () => Array.from(new Set(rawList.map((r) => String(r[cfg.filterKey] ?? '')))).filter(Boolean),
    [rawList, cfg.filterKey],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rawList.filter((row) => {
      const matchFilter = filterVal === 'ALL' || String(row[cfg.filterKey] ?? '') === filterVal;
      const matchQ =
        !q ||
        Object.values(row).some((val) => String(val ?? '').toLowerCase().includes(q));
      return matchFilter && matchQ;
    });
  }, [rawList, search, filterVal, cfg.filterKey]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pageItems = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  const openAddModal = () => {
    setEditingItem(null);
    const defaults: Record<string, string> = {};
    cfg.fields.forEach((f) => {
      defaults[f.key] = f.options?.[0] ?? (f.type === 'number' ? '0' : '');
    });
    if (kind === 'kelas') defaults.academicYear = db.settings.academicYear;
    if (kind === 'prestasi') defaults.year = '2026';
    setFormState(defaults);
    setFormError('');
    setModalOpen(true);
  };

  const openEditModal = (row: Record<string, unknown>) => {
    setEditingItem(row);
    const values: Record<string, string> = {};
    cfg.fields.forEach((f) => {
      values[f.key] = String(row[f.key] ?? '');
    });
    setFormState(values);
    setFormError('');
    setModalOpen(true);
  };

  const validateRecord = (data: Record<string, string>, editingId?: number): string | null => {
    for (const f of cfg.fields) {
      if (f.required && !String(data[f.key] ?? '').trim()) {
        return `Kolom "${f.label}" wajib diisi.`;
      }
    }
    const excludeSelf = (row: Record<string, unknown>) =>
      editingId !== undefined && Number(row.id) === editingId;

    if (kind === 'guru' || kind === 'tendik') {
      const nipCheck = validateNip(data.nip ?? '');
      if (!nipCheck.valid) return nipCheck.message ?? 'NIP tidak valid.';
      const nuptkCheck = validateNuptk(data.nuptk ?? '');
      if (!nuptkCheck.valid) return nuptkCheck.message ?? 'NUPTK tidak valid.';
      if (data.nip && hasDuplicateValue(rawList, (r) => String(r.nip ?? ''), data.nip, excludeSelf)) {
        return `NIP ${data.nip} sudah terdaftar (duplikat ditolak).`;
      }
      if (data.nuptk && hasDuplicateValue(rawList, (r) => String(r.nuptk ?? ''), data.nuptk, excludeSelf)) {
        return `NUPTK ${data.nuptk} sudah terdaftar (duplikat ditolak).`;
      }
    }

    if (kind === 'siswa') {
      const nisnCheck = validateNisn(data.nisn ?? '');
      if (!nisnCheck.valid) return nisnCheck.message ?? 'NISN tidak valid.';
      if (hasDuplicateValue(rawList, (r) => String(r.nisn ?? ''), data.nisn ?? '', excludeSelf)) {
        return `NISN ${data.nisn} sudah terdaftar (duplikat ditolak).`;
      }
    }

    if ((kind === 'kelas' || kind === 'sarpras') && data.code) {
      if (hasDuplicateValue(rawList, (r) => String(r.code ?? ''), data.code, excludeSelf)) {
        return `Kode "${data.code}" sudah digunakan.`;
      }
    }

    return null;
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const editingId = editingItem ? Number(editingItem.id) : undefined;
    const err = validateRecord(formState, editingId);
    if (err) {
      setFormError(err);
      return;
    }

    const built: Record<string, unknown> = {
      ...(editingItem ?? {}),
      id: editingId ?? Math.max(0, ...rawList.map((r) => Number(r.id) || 0)) + 1,
      schoolId: db.school.id,
    };
    cfg.fields.forEach((f) => {
      built[f.key] = f.type === 'number' ? Number(formState[f.key] || 0) : (formState[f.key] ?? '').trim();
    });

    updateDb(
      (prev) => {
        const list = prev[cfg.dbKey] as unknown as Record<string, unknown>[];
        const nextList = editingId
          ? list.map((r) => (Number(r.id) === editingId ? built : r))
          : [built, ...list];
        return { ...prev, [cfg.dbKey]: nextList };
      },
      {
        action: editingId ? 'UBAH' : 'TAMBAH',
        module: cfg.title,
        detail: `${editingId ? 'Memperbarui' : 'Menambahkan'} data "${String(built.name ?? built.title ?? built.code)}".`,
      },
    );

    setModalOpen(false);
    showToast('success', `${cfg.title} berhasil disimpan.`);
  };

  const handleDelete = (row: Record<string, unknown>) => {
    const label = String(row.name ?? row.title ?? row.code ?? row.id);
    updateDb(
      (prev) => ({
        ...prev,
        [cfg.dbKey]: (prev[cfg.dbKey] as unknown as Record<string, unknown>[]).filter(
          (r) => Number(r.id) !== Number(row.id),
        ),
      }),
      { action: 'HAPUS', module: cfg.title, detail: `Menghapus data "${label}".` },
    );
    showToast('info', `Data "${label}" telah dihapus.`);
  };

  const handleExportCsv = () => {
    const headers = cfg.fields.map((f) => f.key);
    const rows = filtered.map((r) => headers.map((h) => String(r[h] ?? '')));
    downloadTextFile(`export_${kind}_${new Date().toISOString().slice(0, 10)}.csv`, toCsv(headers, rows));
    showToast('success', `Export CSV ${cfg.title} (${filtered.length} baris) berhasil diunduh.`);
  };

  const handleDownloadTemplate = () => {
    const headers = cfg.fields.map((f) => f.key);
    const sample = cfg.fields.map((f) =>
      f.key === 'nisn'
        ? '0119998877'
        : f.key === 'nip'
          ? '199001012020011001'
          : f.key === 'nuptk'
            ? '1234567890123456'
            : f.options?.[0] ?? (f.type === 'number' ? '30' : `Contoh ${f.label}`),
    );
    downloadTextFile(`template_${kind}.csv`, toCsv(headers, [sample]));
    showToast('info', `Template CSV ${cfg.title} berhasil diunduh.`);
  };

  const handleImportCsv = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result ?? '');
      const parsed = parseCsv(text);
      if (parsed.rows.length === 0) {
        showToast('error', 'Berkas CSV kosong atau tidak memiliki baris data.');
        return;
      }
      let inserted = 0;
      let skipped = 0;
      const newRows: Record<string, unknown>[] = [];
      let nextId = Math.max(0, ...rawList.map((r) => Number(r.id) || 0)) + 1;

      parsed.rows.forEach((row) => {
        const err = validateRecord(row);
        if (err) {
          skipped += 1;
          return;
        }
        const built: Record<string, unknown> = { id: nextId++, schoolId: db.school.id };
        cfg.fields.forEach((f) => {
          built[f.key] = f.type === 'number' ? Number(row[f.key] || 0) : (row[f.key] ?? '').trim();
        });
        newRows.push(built);
        inserted += 1;
      });

      if (inserted > 0) {
        updateDb(
          (prev) => ({
            ...prev,
            [cfg.dbKey]: [...newRows, ...(prev[cfg.dbKey] as unknown as Record<string, unknown>[])],
          }),
          {
            action: 'IMPOR_CSV',
            module: cfg.title,
            detail: `Impor CSV: ${inserted} baris masuk, ${skipped} baris dilewati validasi.`,
          },
        );
      }
      showToast('success', `Impor selesai: ${inserted} data ditambahkan, ${skipped} dilewati.`);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder={`Cari ${cfg.title.toLowerCase()}...`}
              className="h-9 pl-9 pr-3 text-xs bg-slate-50 border border-slate-200 rounded-lg w-56 focus:outline-none focus:bg-white focus:border-blue-600"
            />
          </div>
          <select
            aria-label={`Filter ${cfg.filterLabel}`}
            value={filterVal}
            onChange={(e) => {
              setFilterVal(e.target.value);
              setPage(1);
            }}
            className="h-9 px-2.5 text-xs bg-slate-50 border border-slate-200 rounded-lg"
          >
            <option value="ALL">Semua {cfg.filterLabel}</option>
            {filterOptions.map((o) => (
              <option key={o} value={o}>
                {o}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportCsv}
            className="h-9 px-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV/Excel
          </button>
          <button
            type="button"
            onClick={handleDownloadTemplate}
            className="h-9 px-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            Template
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv"
            onChange={handleImportCsv}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="h-9 px-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            Import CSV
          </button>
          <button
            type="button"
            onClick={openAddModal}
            className="h-9 px-3.5 rounded-lg text-xs font-semibold text-white inline-flex items-center gap-1.5 cursor-pointer"
            style={{ backgroundColor: 'var(--school-primary)' }}
          >
            <Plus className="w-3.5 h-3.5" />
            Tambah Data
          </button>
        </div>
      </div>

      {/* Data Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
        <table className="w-full text-left border-collapse text-sm">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
              {cfg.columns.map((c) => (
                <th key={c.key} className="py-3 px-4">
                  {c.label}
                </th>
              ))}
              <th className="py-3 px-4 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {pageItems.map((row) => (
              <tr key={String(row.id)} className="hover:bg-slate-50/70">
                {cfg.columns.map((c) => (
                  <td
                    key={c.key}
                    className={`py-3 px-4 ${c.mono ? 'font-mono-num text-xs text-slate-600' : 'text-slate-800'}`}
                  >
                    {String(row[c.key] ?? '-')}
                  </td>
                ))}
                <td className="py-3 px-4 text-right whitespace-nowrap">
                  <button
                    type="button"
                    aria-label={`Edit ${String(row.name ?? row.title ?? row.code)}`}
                    onClick={() => openEditModal(row)}
                    className="p-1.5 text-blue-700 hover:bg-blue-50 rounded cursor-pointer mr-1"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Hapus ${String(row.name ?? row.title ?? row.code)}`}
                    onClick={() => handleDelete(row)}
                    className="p-1.5 text-red-600 hover:bg-red-50 rounded cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </td>
              </tr>
            ))}
            {pageItems.length === 0 && (
              <tr>
                <td colSpan={cfg.columns.length + 1} className="py-10 text-center text-xs text-slate-500">
                  Belum ada data yang sesuai dengan pencarian.
                </td>
              </tr>
            )}
          </tbody>
        </table>

        {/* Pagination */}
        <div className="px-4 py-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
          <span className="tabular-nums">
            Menampilkan {pageItems.length} dari {filtered.length} baris
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="px-2.5 py-1 border border-slate-200 rounded disabled:opacity-40 cursor-pointer"
            >
              Prev
            </button>
            <span className="px-2 font-mono-num">
              {safePage} / {totalPages}
            </span>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="px-2.5 py-1 border border-slate-200 rounded disabled:opacity-40 cursor-pointer"
            >
              Next
            </button>
          </div>
        </div>
      </div>

      {/* Add / Edit Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={editingItem ? `Edit ${cfg.title}` : `Tambah ${cfg.title}`}
        >
          <div className="bg-white border border-slate-200 rounded-xl max-w-xl w-full max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                {editingItem ? `Ubah ${cfg.title}` : `Tambah ${cfg.title}`}
              </h3>
              <button
                type="button"
                aria-label="Tutup form"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSave} className="p-5 space-y-4">
              {formError && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
                  {formError}
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {cfg.fields.map((f) => (
                  <div key={f.key}>
                    <label
                      htmlFor={`md-${f.key}`}
                      className="block text-xs font-semibold text-slate-700 mb-1"
                    >
                      {f.label} {f.required ? '*' : ''}
                    </label>
                    {f.type === 'select' ? (
                      <select
                        id={`md-${f.key}`}
                        value={formState[f.key] ?? ''}
                        onChange={(e) => setFormState({ ...formState, [f.key]: e.target.value })}
                        className="w-full h-9 px-2.5 text-sm border border-slate-300 rounded-lg"
                      >
                        {f.options?.map((o) => (
                          <option key={o} value={o}>
                            {o}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        id={`md-${f.key}`}
                        type={f.type === 'number' ? 'number' : 'text'}
                        required={f.required}
                        value={formState[f.key] ?? ''}
                        onChange={(e) => setFormState({ ...formState, [f.key]: e.target.value })}
                        className={`w-full h-9 px-3 text-sm border border-slate-300 rounded-lg ${
                          f.mono ? 'font-mono-num' : ''
                        }`}
                      />
                    )}
                  </div>
                ))}
              </div>
              <div className="pt-3 border-t border-slate-100 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="h-9 px-4 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="h-9 px-4 rounded-lg text-xs font-semibold text-white cursor-pointer"
                  style={{ backgroundColor: 'var(--school-primary)' }}
                >
                  Simpan Data
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
