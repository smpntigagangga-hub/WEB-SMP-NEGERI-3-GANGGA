import React from 'react';
import { Doughnut, Line } from 'react-chartjs-2';
import { usePortalStore } from '../../core/store';
import type { AdminMenuId } from '../../core/types';
import { canAccessMenu } from '../../core/rbac';
import '../shared/ChartSetup';

interface AdminOverviewProps {
  onSelectMenu: (menu: AdminMenuId) => void;
}

export const AdminOverview: React.FC<AdminOverviewProps> = ({ onSelectMenu }) => {
  const { db, currentUser } = usePortalStore();
  const role = currentUser?.roleCode ?? 'super_admin';

  const totalStudents = db.classes.reduce((s, c) => s + c.studentCount, 0) || db.students.length;
  const ppdbCountsByTrack = db.ppdbPeriod.tracks.map(
    (t) => db.ppdbApplicants.filter((a) => a.track === t.name).length,
  );

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            label: 'Total Peserta Didik',
            value: totalStudents,
            sub: `${db.classes.length} Rombongan Belajar`,
            target: 'siswa' as AdminMenuId,
          },
          {
            label: 'Guru & Tendik',
            value: db.teachers.length + db.staff.length,
            sub: `${db.teachers.length} Guru · ${db.staff.length} Tendik`,
            target: 'guru' as AdminMenuId,
          },
          {
            label: 'Berita & Pengumuman',
            value: db.news.length + db.announcements.length,
            sub: `${db.news.filter((n) => n.status === 'Published').length} berita terbit`,
            target: 'berita' as AdminMenuId,
          },
          {
            label: 'Pendaftar PPDB Online',
            value: db.ppdbApplicants.length,
            sub: `Kuota ${db.ppdbPeriod.totalQuota} · ${db.ppdbPeriod.isOpen ? 'Dibuka' : 'Ditutup'}`,
            target: 'ppdb' as AdminMenuId,
          },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between space-y-3"
          >
            <div>
              <div className="text-xs font-medium text-slate-500">{kpi.label}</div>
              <div className="text-3xl font-extrabold text-slate-900 tabular-nums mt-1">
                {kpi.value}
              </div>
              <div className="text-xs text-slate-500 mt-1">{kpi.sub}</div>
            </div>
            {canAccessMenu(role, kpi.target) && (
              <button
                type="button"
                onClick={() => onSelectMenu(kpi.target)}
                className="text-xs font-semibold text-blue-700 hover:underline self-start cursor-pointer"
              >
                Kelola Modul →
              </button>
            )}
          </div>
        ))}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Tren Kunjungan Portal (7 Hari Terakhir)
              </h2>
              <p className="text-xs text-slate-500">Page views vs pengunjung unik harian</p>
            </div>
          </div>
          <div className="h-64">
            <Line
              data={{
                labels: db.visitorLogs.map((v) => v.date.slice(5)),
                datasets: [
                  {
                    label: 'Page Views',
                    data: db.visitorLogs.map((v) => v.pageViews),
                    borderColor: '#1d4ed8',
                    backgroundColor: 'rgba(29, 78, 216, 0.08)',
                    fill: true,
                    tension: 0.3,
                  },
                  {
                    label: 'Pengunjung Unik',
                    data: db.visitorLogs.map((v) => v.uniqueVisitors),
                    borderColor: '#38bdf8',
                    backgroundColor: 'transparent',
                    tension: 0.3,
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

        <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-5">
          <h2 className="text-sm font-bold text-slate-900 mb-1">Pendaftar PPDB per Jalur</h2>
          <p className="text-xs text-slate-500 mb-4">Tahun Pelajaran {db.ppdbPeriod.academicYear}</p>
          <div className="h-64 flex items-center justify-center">
            <Doughnut
              data={{
                labels: db.ppdbPeriod.tracks.map((t) => t.name),
                datasets: [
                  {
                    data: ppdbCountsByTrack,
                    backgroundColor: ['#1d4ed8', '#38bdf8', '#0f172a', '#64748b'],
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

      {/* Recent Audit Activity */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-900">Aktivitas Sistem Terbaru</h2>
          {canAccessMenu(role, 'audit_log') && (
            <button
              type="button"
              onClick={() => onSelectMenu('audit_log')}
              className="text-xs font-semibold text-blue-700 hover:underline cursor-pointer"
            >
              Lihat Semua Log
            </button>
          )}
        </div>
        <div className="divide-y divide-slate-100">
          {db.activityLogs.slice(0, 5).map((log) => (
            <div
              key={log.id}
              className="px-5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
            >
              <div>
                <span className="font-semibold text-slate-900">{log.userName}</span>{' '}
                <span className="text-slate-500">({log.module} · {log.action})</span> —{' '}
                <span className="text-slate-700">{log.detail}</span>
              </div>
              <span className="font-mono-num text-slate-400 shrink-0">
                {new Date(log.createdAt).toLocaleString('id-ID')}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
