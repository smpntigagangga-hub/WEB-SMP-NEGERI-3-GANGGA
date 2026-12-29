import React, { useState } from 'react';
import { PortalProvider, usePortalStore } from './core/store';
import type { AdminMenuId } from './core/types';
import { canAccessMenu } from './core/rbac';
import { PublicHeader } from './components/public/PublicHeader';
import { PublicFooter } from './components/public/PublicFooter';
import { PublicHome } from './components/public/PublicHome';
import { PublicProfilePages } from './components/public/PublicProfilePages';
import { PublicAcademicPages } from './components/public/PublicAcademicPages';
import { PublicMediaPages } from './components/public/PublicMediaPages';
import { PublicPpdbPage } from './components/public/PublicPpdbPage';
import { PublicContactAndSearch } from './components/public/PublicContactAndSearch';
import { AdminLoginModal } from './components/admin/AdminLoginModal';
import { AdminLayout } from './components/admin/AdminLayout';
import { AdminOverview } from './components/admin/AdminOverview';
import { AdminIdentityAndProfile } from './components/admin/AdminIdentityAndProfile';
import { AdminCmsModules } from './components/admin/AdminCmsModules';
import { AdminMasterData, type MasterDataKind } from './components/admin/AdminMasterData';
import { AdminMediaAndPpdb } from './components/admin/AdminMediaAndPpdb';
import { AdminSystemModules } from './components/admin/AdminSystemModules';
import { DeliverablesHub } from './components/admin/DeliverablesHub';

const PROFILE_PAGES = new Set([
  'profil',
  'sejarah',
  'visi-misi',
  'struktur',
  'kepala-sekolah',
  'akademik',
  'kalender',
]);

const ACADEMIC_PAGES = new Set([
  'guru-tendik',
  'statistik-siswa',
  'rombel',
  'ekstrakurikuler',
  'prestasi',
  'sarpras',
]);

const MEDIA_PAGES = new Set([
  'berita',
  'berita-detail',
  'pengumuman',
  'agenda',
  'galeri-foto',
  'galeri-video',
  'download',
]);

const PortalAppShell: React.FC = () => {
  const { currentUser, toast } = usePortalStore();
  const [viewMode, setViewMode] = useState<'public' | 'admin'>('public');
  const [publicPage, setPublicPage] = useState<string>('beranda');
  const [publicParam, setPublicParam] = useState<string | undefined>(undefined);
  const [adminMenu, setAdminMenu] = useState<AdminMenuId>('dashboard');
  const [loginOpen, setLoginOpen] = useState(false);
  const [deliverablesOpen, setDeliverablesOpen] = useState(false);

  const navigatePublic = (page: string, param?: string) => {
    setViewMode('public');
    setPublicPage(page);
    setPublicParam(param);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openAdmin = () => {
    if (!currentUser) {
      setLoginOpen(true);
      return;
    }
    if (!canAccessMenu(currentUser.roleCode, adminMenu)) {
      setAdminMenu('dashboard');
    }
    setViewMode('admin');
    window.scrollTo({ top: 0 });
  };

  const renderAdminContent = () => {
    if (!currentUser || !canAccessMenu(currentUser.roleCode, adminMenu)) {
      return <AdminOverview onSelectMenu={setAdminMenu} />;
    }

    switch (adminMenu) {
      case 'dashboard':
        return <AdminOverview onSelectMenu={setAdminMenu} />;
      case 'identitas':
      case 'profil':
      case 'pengaturan':
        return <AdminIdentityAndProfile mode={adminMenu} />;
      case 'halaman':
      case 'menu':
      case 'slider':
      case 'berita':
      case 'kategori_berita':
      case 'pengumuman':
      case 'agenda':
        return <AdminCmsModules mode={adminMenu} />;
      case 'guru':
      case 'tendik':
      case 'siswa':
      case 'kelas':
      case 'prestasi':
      case 'ekskul':
      case 'sarpras':
        return <AdminMasterData key={adminMenu} kind={adminMenu as MasterDataKind} />;
      case 'galeri_foto':
      case 'galeri_video':
      case 'dokumen':
      case 'ppdb':
        return <AdminMediaAndPpdb mode={adminMenu} />;
      case 'pengguna':
      case 'statistik':
      case 'backup':
      case 'audit_log':
        return <AdminSystemModules mode={adminMenu} />;
      default:
        return <AdminOverview onSelectMenu={setAdminMenu} />;
    }
  };

  const renderPublicPage = () => {
    if (publicPage === 'beranda') return <PublicHome onNavigate={navigatePublic} />;
    if (PROFILE_PAGES.has(publicPage)) {
      return <PublicProfilePages page={publicPage} param={publicParam} />;
    }
    if (ACADEMIC_PAGES.has(publicPage)) return <PublicAcademicPages page={publicPage} />;
    if (MEDIA_PAGES.has(publicPage)) {
      return (
        <PublicMediaPages page={publicPage} param={publicParam} onNavigate={navigatePublic} />
      );
    }
    if (publicPage === 'ppdb') return <PublicPpdbPage />;
    if (publicPage === 'kontak' || publicPage === 'cari') {
      return (
        <PublicContactAndSearch
          key={`${publicPage}-${publicParam ?? ''}`}
          page={publicPage}
          initialQuery={publicParam}
          onNavigate={navigatePublic}
        />
      );
    }
    return <PublicProfilePages page={publicPage} param={publicParam} />;
  };

  return (
    <>
      {viewMode === 'admin' && currentUser ? (
        <AdminLayout
          activeMenu={adminMenu}
          onSelectMenu={setAdminMenu}
          onBackToPublic={() => navigatePublic('beranda')}
          onOpenDeliverables={() => setDeliverablesOpen(true)}
        >
          {renderAdminContent()}
        </AdminLayout>
      ) : (
        <div className="min-h-screen flex flex-col bg-[#f8fafc]">
          <PublicHeader
            activePage={publicPage}
            onNavigate={navigatePublic}
            onOpenAdmin={openAdmin}
            onOpenLogin={() => setLoginOpen(true)}
            onOpenDeliverables={() => setDeliverablesOpen(true)}
          />
          <main className="flex-1">{renderPublicPage()}</main>
          <PublicFooter
            onNavigate={(p) => navigatePublic(p)}
            onOpenDeliverables={() => setDeliverablesOpen(true)}
            onOpenAdmin={openAdmin}
          />
        </div>
      )}

      {loginOpen && (
        <AdminLoginModal
          onClose={() => setLoginOpen(false)}
          onSuccess={() => {
            setLoginOpen(false);
            setAdminMenu('dashboard');
            setViewMode('admin');
          }}
        />
      )}

      {deliverablesOpen && <DeliverablesHub onClose={() => setDeliverablesOpen(false)} />}

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`no-print fixed bottom-5 right-5 z-50 max-w-sm px-4 py-3 rounded-xl shadow-lg border text-xs font-semibold ${
            toast.type === 'error'
              ? 'bg-red-600 text-white border-red-700'
              : toast.type === 'success'
                ? 'bg-emerald-700 text-white border-emerald-800'
                : 'bg-slate-900 text-white border-slate-800'
          }`}
        >
          {toast.message}
        </div>
      )}
    </>
  );
};

export function App() {
  return (
    <PortalProvider>
      <PortalAppShell />
    </PortalProvider>
  );
}

export default App;
