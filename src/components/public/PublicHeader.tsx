import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  Download,
  LogIn,
  Mail,
  Menu,
  Phone,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react';
import { usePortalStore } from '../../core/store';
import { splitTopLevelMenus } from '../../core/validators';
import { SchoolLogo } from '../shared/SchoolLogo';

interface PublicHeaderProps {
  activePage: string;
  onNavigate: (page: string, param?: string) => void;
  onOpenAdmin: () => void;
  onOpenLogin: () => void;
  onOpenDeliverables: () => void;
}

export const PublicHeader: React.FC<PublicHeaderProps> = ({
  activePage,
  onNavigate,
  onOpenAdmin,
  onOpenLogin,
  onOpenDeliverables,
}) => {
  const { db, currentUser } = usePortalStore();
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [expandedMobileMenu, setExpandedMobileMenu] = useState<number | null>(null);
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const navRef = useRef<HTMLDivElement>(null);

  const { primary, overflow, childrenByParent } = splitTopLevelMenus(db.menus, 8);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setOpenDropdown(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (mobileOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [mobileOpen]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q) return;
    setMobileOpen(false);
    onNavigate('cari', q);
  };

  const navigateAndClose = (page: string) => {
    setOpenDropdown(null);
    setMobileOpen(false);
    onNavigate(page);
  };

  return (
    <>
      {/* Topbar Info (Desktop) */}
      <div
        className="no-print hidden lg:block text-xs text-slate-200 border-b border-slate-800/80"
        style={{ backgroundColor: 'var(--school-dark)' }}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-9 flex items-center justify-between gap-6">
          <div className="flex items-center gap-4 truncate">
            <span className="font-mono-num whitespace-nowrap">NPSN: {db.school.npsn}</span>
            <span className="text-slate-500" aria-hidden="true">·</span>
            <span className="whitespace-nowrap">Akreditasi {db.school.accreditation}</span>
            <span className="text-slate-500" aria-hidden="true">·</span>
            <a
              href={`mailto:${db.school.email}`}
              className="inline-flex items-center gap-1.5 hover:text-white transition-colors whitespace-nowrap"
            >
              <Mail className="w-3.5 h-3.5 text-sky-400" />
              {db.school.email}
            </a>
            <span className="text-slate-500" aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
              <Phone className="w-3.5 h-3.5 text-sky-400" />
              {db.school.phone}
            </span>
          </div>
          <div className="flex items-center gap-4 shrink-0">
            <button
              type="button"
              onClick={onOpenDeliverables}
              className="inline-flex items-center gap-1.5 text-sky-300 hover:text-white font-medium transition-colors whitespace-nowrap cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Paket Deploy (4 Output)
            </button>
            <span className="text-slate-600" aria-hidden="true">|</span>
            <button
              type="button"
              onClick={currentUser ? onOpenAdmin : onOpenLogin}
              className="inline-flex items-center gap-1.5 text-slate-200 hover:text-white font-medium transition-colors whitespace-nowrap cursor-pointer"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-sky-400" />
              {currentUser ? `Dashboard (${currentUser.name.split(',')[0]})` : 'Login Admin'}
            </button>
          </div>
        </div>
      </div>

      {/* Main Sticky Header */}
      <header className="no-print sticky top-0 z-30 bg-white border-b border-slate-200 shadow-2xs">
        {/* Baris 1: Identitas Sekolah & Aksi */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 lg:h-[72px] flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => navigateAndClose('beranda')}
            className="flex items-center gap-3 text-left min-w-0 cursor-pointer group"
          >
            <SchoolLogo
              logoUrl={db.school.logoUrl}
              schoolName={db.school.name}
              level={db.school.level}
              size="md"
            />
            <div className="min-w-0">
              <div className="text-base lg:text-lg font-bold tracking-tight text-slate-900 truncate group-hover:text-blue-700 transition-colors">
                {db.school.name}
              </div>
              <div className="text-xs text-slate-500 truncate">
                Jenjang {db.school.level} · NPSN {db.school.npsn} · Akreditasi {db.school.accreditation}
              </div>
            </div>
          </button>

          {/* Desktop Quick Search & Actions */}
          <div className="hidden lg:flex items-center gap-3 shrink-0">
            <form onSubmit={handleSearchSubmit} className="relative w-60">
              <label htmlFor="desktop-global-search" className="sr-only">
                Cari informasi sekolah
              </label>
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="desktop-global-search"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari berita, guru, PPDB..."
                className="w-full h-10 pl-9 pr-3 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-800 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15"
              />
            </form>

            <button
              type="button"
              onClick={() => navigateAndClose('ppdb')}
              className="h-10 px-4 rounded-lg text-sm font-semibold text-white transition-opacity hover:opacity-95 whitespace-nowrap shrink-0 cursor-pointer"
              style={{ backgroundColor: 'var(--school-primary)' }}
            >
              PPDB Online
            </button>

            <button
              type="button"
              onClick={currentUser ? onOpenAdmin : onOpenLogin}
              className="h-10 px-3.5 rounded-lg text-sm font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200/80 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LogIn className="w-4 h-4" />
              {currentUser ? 'Dashboard' : 'Login'}
            </button>
          </div>

          {/* Mobile Drawer Trigger (>= 44px touch target) */}
          <div className="flex lg:hidden items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => navigateAndClose('ppdb')}
              className="h-10 px-3 rounded-lg text-xs font-semibold text-white whitespace-nowrap cursor-pointer"
              style={{ backgroundColor: 'var(--school-primary)' }}
            >
              PPDB
            </button>
            <button
              type="button"
              aria-label="Buka menu navigasi"
              aria-expanded={mobileOpen}
              onClick={() => setMobileOpen(true)}
              className="w-11 h-11 rounded-lg border border-slate-200 flex items-center justify-center text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Baris 2: Navbar Khusus Menu Utama (Desktop, 1 Baris Rapi, Auto-Lainnya > 8 Item) */}
        <nav
          ref={navRef}
          aria-label="Navigasi utama sekolah"
          className="hidden lg:block border-t border-slate-100 bg-white"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 h-12 flex items-center justify-between">
            <ul className="flex items-center flex-nowrap gap-1 list-none m-0 p-0">
              {primary.map((item) => {
                const children = childrenByParent[item.id] ?? [];
                const hasChildren = children.length > 0;
                const isActive =
                  activePage === item.targetPage ||
                  children.some((c) => c.targetPage === activePage);
                const dropdownKey = `menu-${item.id}`;
                const isOpen = openDropdown === dropdownKey;

                return (
                  <li key={item.id} className="relative shrink-0">
                    {hasChildren ? (
                      <>
                        <button
                          type="button"
                          aria-expanded={isOpen}
                          onClick={() => setOpenDropdown(isOpen ? null : dropdownKey)}
                          className={`h-10 px-3 rounded-md text-sm font-medium inline-flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                            isActive
                              ? 'text-blue-700 bg-blue-50/70'
                              : 'text-slate-700 hover:text-blue-700 hover:bg-slate-50'
                          }`}
                        >
                          {item.label}
                          <ChevronDown
                            className={`w-3.5 h-3.5 transition-transform ${isOpen ? 'rotate-180' : ''}`}
                          />
                        </button>
                        {isOpen && (
                          <div className="absolute left-0 top-full mt-1 w-56 bg-white border border-slate-200 rounded-lg shadow-lg py-1.5 z-40">
                            {children.map((child) => (
                              <button
                                key={child.id}
                                type="button"
                                onClick={() => navigateAndClose(child.targetPage)}
                                className={`w-full text-left px-4 py-2 text-sm transition-colors cursor-pointer ${
                                  activePage === child.targetPage
                                    ? 'bg-blue-50 text-blue-700 font-semibold'
                                    : 'text-slate-700 hover:bg-slate-50 hover:text-blue-700'
                                }`}
                              >
                                {child.label}
                              </button>
                            ))}
                          </div>
                        )}
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => navigateAndClose(item.targetPage)}
                        className={`h-10 px-3 rounded-md text-sm font-medium inline-flex items-center whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                          isActive
                            ? 'text-blue-700 bg-blue-50/70 font-semibold'
                            : 'text-slate-700 hover:text-blue-700 hover:bg-slate-50'
                        }`}
                      >
                        {item.label}
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>

            {/* Automatic "Lainnya" Overflow Dropdown when > 8 top-level items */}
            {overflow.length > 0 && (
              <div className="relative shrink-0">
                <button
                  type="button"
                  aria-expanded={openDropdown === 'lainnya'}
                  onClick={() => setOpenDropdown(openDropdown === 'lainnya' ? null : 'lainnya')}
                  className={`h-10 px-3 rounded-md text-sm font-medium inline-flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    overflow.some((o) => o.targetPage === activePage)
                      ? 'text-blue-700 bg-blue-50/70 font-semibold'
                      : 'text-slate-700 hover:text-blue-700 hover:bg-slate-50'
                  }`}
                >
                  Lainnya
                  <ChevronDown
                    className={`w-3.5 h-3.5 transition-transform ${
                      openDropdown === 'lainnya' ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {openDropdown === 'lainnya' && (
                  <div className="absolute right-0 top-full mt-1 w-56 bg-white border border-slate-200 rounded-lg shadow-lg py-1.5 z-40">
                    {overflow.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => navigateAndClose(item.targetPage)}
                        className={`w-full text-left px-4 py-2 text-sm transition-colors cursor-pointer ${
                          activePage === item.targetPage
                            ? 'bg-blue-50 text-blue-700 font-semibold'
                            : 'text-slate-700 hover:bg-slate-50 hover:text-blue-700'
                        }`}
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </nav>
      </header>

      {/* Mobile Offcanvas Drawer (Terpisah dari sticky-top, z-index tinggi, scroll mulus) */}
      {mobileOpen && (
        <div
          className="no-print fixed inset-0 z-50 lg:hidden flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label="Navigasi seluler"
        >
          <div
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-[1px]"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 w-[86%] max-w-sm bg-white h-full shadow-2xl flex flex-col">
            <div className="px-4 py-3.5 border-b border-slate-200 flex items-center justify-between shrink-0">
              <div className="min-w-0">
                <div className="text-sm font-bold text-slate-900 truncate">{db.school.name}</div>
                <div className="text-xs text-slate-500">
                  {db.school.level} · NPSN {db.school.npsn}
                </div>
              </div>
              <button
                type="button"
                aria-label="Tutup menu navigasi"
                onClick={() => setMobileOpen(false)}
                className="w-10 h-10 rounded-lg border border-slate-200 flex items-center justify-center text-slate-600 hover:bg-slate-50 cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 offcanvas-scroll px-4 py-4 space-y-4">
              {/* Pencarian Cepat Mobile */}
              <form onSubmit={handleSearchSubmit} className="relative">
                <label htmlFor="mobile-global-search" className="sr-only">
                  Cari informasi sekolah
                </label>
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  id="mobile-global-search"
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari berita, guru, dokumen..."
                  className="w-full h-11 pl-9 pr-3 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:border-blue-600"
                />
              </form>

              {/* Daftar Menu & Submenu Collapsible */}
              <nav aria-label="Menu seluler" className="space-y-1">
                {[...primary, ...overflow].map((item) => {
                  const children = childrenByParent[item.id] ?? [];
                  const isExpanded = expandedMobileMenu === item.id;
                  if (children.length > 0) {
                    return (
                      <div key={item.id} className="border-b border-slate-100 pb-1">
                        <button
                          type="button"
                          aria-expanded={isExpanded}
                          onClick={() => setExpandedMobileMenu(isExpanded ? null : item.id)}
                          className="w-full min-h-[44px] px-3 py-2 rounded-lg flex items-center justify-between text-sm font-medium text-slate-800 hover:bg-slate-50 cursor-pointer"
                        >
                          <span>{item.label}</span>
                          <ChevronRight
                            className={`w-4 h-4 text-slate-400 transition-transform ${
                              isExpanded ? 'rotate-90' : ''
                            }`}
                          />
                        </button>
                        {isExpanded && (
                          <div className="pl-4 pr-2 pb-2 space-y-1">
                            {children.map((child) => (
                              <button
                                key={child.id}
                                type="button"
                                onClick={() => navigateAndClose(child.targetPage)}
                                className={`w-full min-h-[40px] text-left px-3 py-2 rounded-md text-sm cursor-pointer ${
                                  activePage === child.targetPage
                                    ? 'bg-blue-50 text-blue-700 font-semibold'
                                    : 'text-slate-600 hover:bg-slate-50'
                                }`}
                              >
                                {child.label}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  }
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => navigateAndClose(item.targetPage)}
                      className={`w-full min-h-[44px] text-left px-3 py-2 rounded-lg text-sm font-medium cursor-pointer ${
                        activePage === item.targetPage
                          ? 'bg-blue-50 text-blue-700 font-semibold'
                          : 'text-slate-800 hover:bg-slate-50'
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </nav>
            </div>

            {/* Aksi Bawah Drawer Mobile */}
            <div className="p-4 border-t border-slate-200 bg-slate-50 space-y-2 shrink-0">
              <button
                type="button"
                onClick={() => navigateAndClose('ppdb')}
                className="w-full h-11 rounded-lg text-sm font-semibold text-white cursor-pointer"
                style={{ backgroundColor: 'var(--school-primary)' }}
              >
                PPDB Online {db.ppdbPeriod.academicYear}
              </button>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    if (currentUser) onOpenAdmin();
                    else onOpenLogin();
                  }}
                  className="h-10 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-800 hover:bg-slate-100 cursor-pointer"
                >
                  {currentUser ? 'Dashboard Admin' : 'Login Admin'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    onOpenDeliverables();
                  }}
                  className="h-10 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-blue-700 hover:bg-blue-50 cursor-pointer"
                >
                  4 Paket Deploy
                </button>
              </div>
            </div>
          </aside>
        </div>
      )}
    </>
  );
};
