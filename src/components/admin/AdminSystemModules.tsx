import React, { useRef, useState } from 'react';
import { Bar, Doughnut, Line } from 'react-chartjs-2';
import { Download, Pencil, RefreshCw, ShieldCheck, Trash2, Upload, X } from 'lucide-react';
import { getRoleName, ROLE_DEFINITIONS, ROLE_MENU_MATRIX } from '../../core/rbac';
import { usePortalStore } from '../../core/store';
import type { RoleCode, UserAccount } from '../../core/types';
import { toCsv } from '../../core/validators';
import '../shared/ChartSetup';

async function hashUserPassword(plain: string): Promise<string> {
  const bytes = new Uint8Array(12);
  window.crypto.getRandomValues(bytes);
  const salt = Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  const data = new TextEncoder().encode(`${salt}:${plain}`);
  const digest = await window.crypto.subtle.digest('SHA-256', data);
  const hex = Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  return `sha256:${salt}:${hex}`;
}

interface AdminSystemModulesProps {
  mode: 'pengguna' | 'statistik' | 'backup' | 'audit_log';
}

export const AdminSystemModules: React.FC<AdminSystemModulesProps> = ({ mode }) => {
  const { db, currentUser, updateDb, resetDemoData, importDatabaseJson, showToast } = usePortalStore();
  const [userName, setUserName] = useState('');
  const [userEmail, setUserEmail] = useState('');
  const [userPassword, setUserPassword] = useState('');
  const [userRole, setUserRole] = useState<RoleCode>('admin_sekolah');
  const [userFormError, setUserFormError] = useState('');
  const [editingUser, setEditingUser] = useState<UserAccount | null>(null);
  const [editName, setEditName] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editRole, setEditRole] = useState<RoleCode>('admin_sekolah');
  const [editStatus, setEditStatus] = useState<'Aktif' | 'Nonaktif'>('Aktif');
  const [editPassword, setEditPassword] = useState('');
  const [editError, setEditError] = useState('');
  const [auditFilter, setAuditFilter] = useState('');
  const importRef = useRef<HTMLInputElement>(null);

  if (mode === 'pengguna') {
    const activeSuperAdminCount = db.users.filter(
      (u) => u.roleCode === 'super_admin' && u.status === 'Aktif',
    ).length;

    const addUser = async (e: React.FormEvent) => {
      e.preventDefault();
      setUserFormError('');
      const cleanName = userName.trim();
      const cleanEmail = userEmail.trim().toLowerCase();
      if (!cleanName || !cleanEmail) {
        setUserFormError('Nama dan email wajib diisi.');
        return;
      }
      if (db.users.some((u) => u.email.toLowerCase() === cleanEmail)) {
        setUserFormError('Email tersebut sudah terdaftar. Gunakan email lain.');
        return;
      }
      if (userPassword && userPassword.length < 6) {
        setUserFormError('Kata sandi minimal 6 karakter.');
        return;
      }

      const passwordHash = userPassword
        ? await hashUserPassword(userPassword)
        : 'demo-sha256:admin123';
      const nextId = Math.max(0, ...db.users.map((u) => u.id)) + 1;
      updateDb(
        (prev) => ({
          ...prev,
          users: [
            ...prev.users,
            {
              id: nextId,
              schoolId: prev.school.id,
              name: cleanName,
              email: cleanEmail,
              passwordHash,
              roleCode: userRole,
              status: 'Aktif',
              lastLoginAt: new Date().toISOString(),
            },
          ],
        }),
        {
          action: 'TAMBAH',
          module: 'Pengguna & RBAC',
          detail: `Menambahkan akun ${cleanName} (${cleanEmail}, ${getRoleName(userRole)}).`,
        },
      );
      setUserName('');
      setUserEmail('');
      setUserPassword('');
      showToast('success', 'Pengguna admin baru berhasil ditambahkan.');
    };

    const openEditModal = (u: UserAccount) => {
      setEditingUser(u);
      setEditName(u.name);
      setEditEmail(u.email);
      setEditRole(u.roleCode);
      setEditStatus(u.status);
      setEditPassword('');
      setEditError('');
    };

    const saveEditUser = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!editingUser) return;
      setEditError('');
      const cleanName = editName.trim();
      const cleanEmail = editEmail.trim().toLowerCase();
      if (!cleanName || !cleanEmail) {
        setEditError('Nama dan email wajib diisi.');
        return;
      }
      if (
        db.users.some(
          (u) => u.id !== editingUser.id && u.email.toLowerCase() === cleanEmail,
        )
      ) {
        setEditError('Email tersebut sudah digunakan oleh akun lain.');
        return;
      }
      if (editPassword && editPassword.length < 6) {
        setEditError('Kata sandi baru minimal 6 karakter.');
        return;
      }

      const wasActiveSuper =
        editingUser.roleCode === 'super_admin' && editingUser.status === 'Aktif';
      const staysActiveSuper = editRole === 'super_admin' && editStatus === 'Aktif';
      if (wasActiveSuper && !staysActiveSuper && activeSuperAdminCount <= 1) {
        setEditError(
          'Minimal harus ada 1 akun Super Admin yang berstatus Aktif agar sistem tidak terkunci.',
        );
        return;
      }

      const nextHash = editPassword
        ? await hashUserPassword(editPassword)
        : editingUser.passwordHash;

      updateDb(
        (prev) => ({
          ...prev,
          users: prev.users.map((u) =>
            u.id === editingUser.id
              ? {
                  ...u,
                  name: cleanName,
                  email: cleanEmail,
                  roleCode: editRole,
                  status: editStatus,
                  passwordHash: nextHash,
                }
              : u,
          ),
        }),
        {
          action: 'UBAH',
          module: 'Pengguna & RBAC',
          detail: `Memperbarui akun ${cleanName} (${cleanEmail}, ${getRoleName(editRole)}, ${editStatus})${editPassword ? ' beserta kata sandi baru' : ''}.`,
        },
      );
      setEditingUser(null);
      showToast('success', `Data akun ${cleanName} berhasil diperbarui.`);
    };

    const handleRoleQuickChange = (u: UserAccount, nextRole: RoleCode) => {
      if (u.roleCode === 'super_admin' && u.status === 'Aktif' && nextRole !== 'super_admin' && activeSuperAdminCount <= 1) {
        showToast('error', 'Tidak dapat menurunkan peran Super Admin terakhir yang aktif.');
        return;
      }
      updateDb(
        (prev) => ({
          ...prev,
          users: prev.users.map((x) => (x.id === u.id ? { ...x, roleCode: nextRole } : x)),
        }),
        {
          action: 'UBAH_PERAN',
          module: 'Pengguna & RBAC',
          detail: `Mengubah peran ${u.name} dari ${getRoleName(u.roleCode)} menjadi ${getRoleName(nextRole)}.`,
        },
      );
      showToast('success', `Peran ${u.name} diubah menjadi ${getRoleName(nextRole)}.`);
    };

    const handleToggleStatus = (u: UserAccount) => {
      const nextStatus: 'Aktif' | 'Nonaktif' = u.status === 'Aktif' ? 'Nonaktif' : 'Aktif';
      if (u.roleCode === 'super_admin' && nextStatus === 'Nonaktif' && activeSuperAdminCount <= 1) {
        showToast('error', 'Minimal harus ada 1 Super Admin aktif.');
        return;
      }
      if (currentUser?.id === u.id && nextStatus === 'Nonaktif') {
        showToast('error', 'Anda tidak dapat menonaktifkan akun yang sedang dipakai login.');
        return;
      }
      updateDb(
        (prev) => ({
          ...prev,
          users: prev.users.map((x) => (x.id === u.id ? { ...x, status: nextStatus } : x)),
        }),
        {
          action: 'UBAH_STATUS',
          module: 'Pengguna & RBAC',
          detail: `Mengubah status ${u.name} menjadi ${nextStatus}.`,
        },
      );
      showToast('success', `Status ${u.name} diubah menjadi ${nextStatus}.`);
    };

    const handleDeleteUser = (u: UserAccount) => {
      if (u.roleCode === 'super_admin' && u.status === 'Aktif' && activeSuperAdminCount <= 1) {
        showToast('error', 'Tidak dapat menghapus Super Admin terakhir yang aktif.');
        return;
      }
      if (currentUser?.id === u.id) {
        showToast('error', 'Anda tidak dapat menghapus akun yang sedang dipakai login.');
        return;
      }
      updateDb(
        (prev) => ({
          ...prev,
          users: prev.users.filter((x) => x.id !== u.id),
        }),
        {
          action: 'HAPUS',
          module: 'Pengguna & RBAC',
          detail: `Menghapus akun ${u.name} (${u.email}).`,
        },
      );
      showToast('success', `Akun ${u.name} berhasil dihapus.`);
    };

    return (
      <div className="space-y-6">
        <div className="bg-blue-50/70 border border-blue-200 rounded-xl p-4 text-xs text-slate-700 leading-relaxed">
          <strong className="text-blue-900">Kelola Super Admin & Tim Admin:</strong> Klik tombol{' '}
          <strong>Edit</strong> pada baris Super Admin untuk mengganti email, nama, atau kata sandi.
          Tambahkan pengguna baru atau ubah peran langsung melalui dropdown untuk mengatur siapa saja
          yang menjadi Admin Sekolah, Editor, Operator Data, atau Panitia PPDB. Sistem menjaga minimal
          1 akun Super Admin tetap aktif.
        </div>

        <form onSubmit={addUser} className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
          <h2 className="text-sm font-bold text-slate-900">Tambah Admin / Pengguna Baru</h2>
          {userFormError && (
            <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
              {userFormError}
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <input
              type="text"
              required
              value={userName}
              onChange={(e) => setUserName(e.target.value)}
              placeholder="Nama lengkap..."
              className="h-10 px-3 text-sm border border-slate-300 rounded-lg"
            />
            <input
              type="email"
              required
              value={userEmail}
              onChange={(e) => setUserEmail(e.target.value)}
              placeholder="email@sekolah.sch.id"
              className="h-10 px-3 text-sm border border-slate-300 rounded-lg"
            />
            <input
              type="password"
              value={userPassword}
              onChange={(e) => setUserPassword(e.target.value)}
              placeholder="Sandi (opsional, min. 6)"
              className="h-10 px-3 text-sm border border-slate-300 rounded-lg"
            />
            <select
              value={userRole}
              onChange={(e) => setUserRole(e.target.value as RoleCode)}
              className="h-10 px-3 text-sm border border-slate-300 rounded-lg"
            >
              {ROLE_DEFINITIONS.map((r) => (
                <option key={r.code} value={r.code}>
                  {r.name}
                </option>
              ))}
            </select>
            <button
              type="submit"
              className="h-10 px-4 rounded-lg text-sm font-semibold text-white cursor-pointer"
              style={{ backgroundColor: 'var(--school-primary)' }}
            >
              Tambah Admin
            </button>
          </div>
        </form>

        <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <th className="py-3 px-4">Nama</th>
                <th className="py-3 px-4">Email Login</th>
                <th className="py-3 px-4">Peran RBAC</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {db.users.map((u) => {
                const isLastActiveSuper =
                  u.roleCode === 'super_admin' && u.status === 'Aktif' && activeSuperAdminCount <= 1;
                const isSelf = currentUser?.id === u.id;
                return (
                  <tr key={u.id}>
                    <td className="py-3 px-4 font-semibold text-slate-900">
                      {u.name}
                      {isSelf && (
                        <span className="ml-2 text-[11px] font-medium text-blue-700">(Akun Anda)</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-slate-600 font-mono-num text-xs">{u.email}</td>
                    <td className="py-3 px-4">
                      <select
                        aria-label={`Ubah peran ${u.name}`}
                        value={u.roleCode}
                        disabled={isLastActiveSuper}
                        onChange={(e) => handleRoleQuickChange(u, e.target.value as RoleCode)}
                        className="h-8 px-2 text-xs font-semibold text-blue-700 border border-slate-200 rounded-md bg-white disabled:bg-slate-50 disabled:text-slate-600"
                      >
                        {ROLE_DEFINITIONS.map((r) => (
                          <option key={r.code} value={r.code}>
                            {r.name}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-3 px-4">
                      <button
                        type="button"
                        disabled={isLastActiveSuper || isSelf}
                        onClick={() => handleToggleStatus(u)}
                        className={`text-xs font-semibold px-2.5 py-1 rounded-md border transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-70 ${
                          u.status === 'Aktif'
                            ? 'text-emerald-700 bg-emerald-50 border-emerald-200 hover:bg-emerald-100'
                            : 'text-slate-600 bg-slate-100 border-slate-200 hover:bg-slate-200'
                        }`}
                      >
                        {u.status}
                      </button>
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openEditModal(u)}
                          className="h-8 px-2.5 rounded-md border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          Edit
                        </button>
                        {!isLastActiveSuper && !isSelf && (
                          <button
                            type="button"
                            aria-label={`Hapus pengguna ${u.name}`}
                            onClick={() => handleDeleteUser(u)}
                            className="h-8 w-8 rounded-md hover:bg-red-50 text-red-600 inline-flex items-center justify-center cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Edit User Modal */}
        {editingUser && (
          <div
            className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-label={`Edit pengguna ${editingUser.name}`}
          >
            <div className="bg-white border border-slate-200 rounded-2xl max-w-md w-full shadow-2xl overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Edit Akun Pengguna</h3>
                  <p className="text-xs text-slate-500">Perbarui nama, email login, peran, atau kata sandi.</p>
                </div>
                <button
                  type="button"
                  aria-label="Tutup dialog edit"
                  onClick={() => setEditingUser(null)}
                  className="w-8 h-8 rounded-lg hover:bg-slate-100 flex items-center justify-center text-slate-500 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <form onSubmit={saveEditUser} className="p-5 space-y-3.5">
                {editError && (
                  <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
                    {editError}
                  </div>
                )}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Nama Lengkap</label>
                  <input
                    type="text"
                    required
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Email Login</label>
                  <input
                    type="email"
                    required
                    value={editEmail}
                    onChange={(e) => setEditEmail(e.target.value)}
                    className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Peran RBAC</label>
                    <select
                      value={editRole}
                      onChange={(e) => setEditRole(e.target.value as RoleCode)}
                      className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg"
                    >
                      {ROLE_DEFINITIONS.map((r) => (
                        <option key={r.code} value={r.code}>
                          {r.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Status</label>
                    <select
                      value={editStatus}
                      onChange={(e) => setEditStatus(e.target.value as 'Aktif' | 'Nonaktif')}
                      className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg"
                    >
                      <option value="Aktif">Aktif</option>
                      <option value="Nonaktif">Nonaktif</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Kata Sandi Baru (opsional)
                  </label>
                  <input
                    type="password"
                    value={editPassword}
                    onChange={(e) => setEditPassword(e.target.value)}
                    placeholder="Kosongkan jika tidak diubah (min. 6)"
                    className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div className="pt-2 flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingUser(null)}
                    className="h-9 px-4 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    className="h-9 px-4 rounded-lg text-xs font-semibold text-white cursor-pointer"
                    style={{ backgroundColor: 'var(--school-primary)' }}
                  >
                    Simpan Perubahan
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Matriks 5 Role RBAC */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
          <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-blue-700" />
            Matriks Hak Akses 5 Peran RBAC (26 Modul)
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
            {ROLE_DEFINITIONS.map((r) => (
              <div key={r.code} className="border border-slate-200 rounded-lg p-3 space-y-1">
                <div className="text-xs font-bold text-slate-900">{r.name}</div>
                <div className="text-lg font-extrabold text-blue-700 tabular-nums">
                  {ROLE_MENU_MATRIX[r.code].length} / 26{' '}
                  <span className="text-[11px] font-normal text-slate-500">modul</span>
                </div>
                <p className="text-[11px] text-slate-500 leading-relaxed">{r.description}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (mode === 'statistik') {
    const exportStats = () => {
      const csv = toCsv(
        ['Tanggal', 'PageViews', 'PengunjungUnik', 'MobilePersen', 'HalamanPopuler'],
        db.visitorLogs.map((v) => [v.date, v.pageViews, v.uniqueVisitors, v.mobilePercent, v.topPage]),
      );
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'statistik_pengunjung_portal.csv';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      showToast('success', 'Statistik pengunjung berhasil diekspor ke CSV.');
    };

    const avgMobile = Math.round(
      db.visitorLogs.reduce((s, v) => s + v.mobilePercent, 0) / Math.max(1, db.visitorLogs.length),
    );

    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900">Analitik Pengunjung Website</h2>
            <p className="text-xs text-slate-500">3 visualisasi Chart.js: tren harian, halaman terpopuler, dan rasio perangkat.</p>
          </div>
          <button
            type="button"
            onClick={exportStats}
            className="h-9 px-3.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Export Statistik CSV
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-12 bg-white border border-slate-200 rounded-xl p-5">
            <h3 className="text-sm font-bold text-slate-900 mb-3">1. Kunjungan Harian (Page Views & Unik)</h3>
            <div className="h-64">
              <Line
                data={{
                  labels: db.visitorLogs.map((v) => v.date),
                  datasets: [
                    { label: 'Page Views', data: db.visitorLogs.map((v) => v.pageViews), borderColor: '#1d4ed8', tension: 0.3 },
                    { label: 'Pengunjung Unik', data: db.visitorLogs.map((v) => v.uniqueVisitors), borderColor: '#38bdf8', tension: 0.3 },
                  ],
                }}
                options={{ responsive: true, maintainAspectRatio: false }}
              />
            </div>
          </div>

          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5">
            <h3 className="text-sm font-bold text-slate-900 mb-3">2. Halaman Paling Banyak Dikunjungi</h3>
            <div className="h-60">
              <Bar
                data={{
                  labels: ['PPDB Online', 'Beranda', 'Berita Sekolah', 'Guru & Tendik', 'Download'],
                  datasets: [{ label: 'Kunjungan', data: [3420, 2890, 1740, 960, 720], backgroundColor: '#1d4ed8', borderRadius: 6 }],
                }}
                options={{ responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } } }}
              />
            </div>
          </div>

          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5">
            <h3 className="text-sm font-bold text-slate-900 mb-3">3. Perangkat Pengunjung</h3>
            <div className="h-60 flex items-center justify-center">
              <Doughnut
                data={{
                  labels: ['Smartphone / Mobile', 'Desktop / Laptop'],
                  datasets: [{ data: [avgMobile, 100 - avgMobile], backgroundColor: ['#1d4ed8', '#38bdf8'] }],
                }}
                options={{ responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom' } } }}
              />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (mode === 'backup') {
    const handleExportBackup = () => {
      const json = JSON.stringify(db, null, 2);
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `school_portal_backup_${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      updateDb((prev) => prev, {
        action: 'BACKUP',
        module: 'Backup & Restore',
        detail: 'Mengunduh berkas cadangan database JSON (localStorage).',
      });
      showToast('success', 'Backup JSON lengkap berhasil diunduh.');
    };

    const handleRestoreBackup = (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        const res = importDatabaseJson(String(reader.result ?? ''));
        if (!res.ok) showToast('error', res.message);
      };
      reader.readAsText(file);
      e.target.value = '';
    };

    return (
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <h2 className="text-base font-bold text-slate-900">1. Export Backup JSON</h2>
          <p className="text-xs text-slate-600 leading-relaxed">
            Unduh seluruh 31 entitas data portal (identitas, menu, berita, guru, siswa, PPDB, dan
            audit log) dari penyimpanan lokal browser ke berkas JSON.
          </p>
          <button
            type="button"
            onClick={handleExportBackup}
            className="w-full h-10 rounded-lg text-xs font-semibold text-white inline-flex items-center justify-center gap-2 cursor-pointer"
            style={{ backgroundColor: 'var(--school-primary)' }}
          >
            <Download className="w-4 h-4" />
            Unduh Backup JSON
          </button>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <h2 className="text-base font-bold text-slate-900">2. Import / Restore JSON</h2>
          <p className="text-xs text-slate-600 leading-relaxed">
            Pulihkan seluruh data portal dari berkas cadangan `.json` hasil ekspor sebelumnya dengan
            validasi struktur otomatis.
          </p>
          <input
            ref={importRef}
            type="file"
            accept=".json"
            onChange={handleRestoreBackup}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => importRef.current?.click()}
            className="w-full h-10 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-800 inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <Upload className="w-4 h-4" />
            Pilih Berkas Backup JSON
          </button>
        </div>

        <div className="bg-white border border-red-200 rounded-xl p-6 space-y-4">
          <h2 className="text-base font-bold text-red-800">3. Reset Data Demo</h2>
          <p className="text-xs text-slate-600 leading-relaxed">
            Kembalikan seluruh data portal sekolah ke data awal bawaan (SMA Negeri 1 Nusantara) untuk
            keperluan pengujian ulang.
          </p>
          <button
            type="button"
            onClick={resetDemoData}
            className="w-full h-10 rounded-lg bg-red-600 hover:bg-red-700 text-xs font-semibold text-white inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
            Reset ke Data Awal
          </button>
        </div>
      </div>
    );
  }

  // Audit Log (Menu 26)
  const logs = db.activityLogs.filter((l) => {
    const q = auditFilter.toLowerCase();
    return (
      !q ||
      l.userName.toLowerCase().includes(q) ||
      l.module.toLowerCase().includes(q) ||
      l.detail.toLowerCase().includes(q)
    );
  });

  return (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
      <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-bold text-slate-900">Log Aktivitas Sistem (Audit Trail)</h2>
          <p className="text-xs text-slate-500">Mencatat setiap aksi login, perubahan data, verifikasi PPDB, dan backup.</p>
        </div>
        <input
          type="search"
          value={auditFilter}
          onChange={(e) => setAuditFilter(e.target.value)}
          placeholder="Filter pengguna / modul..."
          className="h-9 px-3 text-xs border border-slate-300 rounded-lg w-56"
        />
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 font-semibold text-slate-600">
              <th className="py-3 px-4">Waktu</th>
              <th className="py-3 px-4">Pengguna</th>
              <th className="py-3 px-4">Modul</th>
              <th className="py-3 px-4">Aksi</th>
              <th className="py-3 px-4">Keterangan</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {logs.map((l) => (
              <tr key={l.id}>
                <td className="py-3 px-4 font-mono-num text-slate-500 whitespace-nowrap">
                  {new Date(l.createdAt).toLocaleString('id-ID')}
                </td>
                <td className="py-3 px-4 font-semibold text-slate-900">{l.userName}</td>
                <td className="py-3 px-4 text-slate-700">{l.module}</td>
                <td className="py-3 px-4 font-mono-num font-semibold text-blue-700">{l.action}</td>
                <td className="py-3 px-4 text-slate-600">{l.detail}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
