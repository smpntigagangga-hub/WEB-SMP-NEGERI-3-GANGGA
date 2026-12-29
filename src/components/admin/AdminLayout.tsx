import React, { useState } from 'react';
import {
  Download,
  ExternalLink,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  X,
} from 'lucide-react';
import {
  ADMIN_MENUS,
  canAccessMenu,
  getRoleName,
  ROLE_DEFINITIONS,
} from '../../core/rbac';
import { usePortalStore } from '../../core/store';
import type { AdminMenuId, RoleCode } from '../../core/types';
import { SchoolLogo } from '../shared/SchoolLogo';

interface AdminLayoutProps {
  activeMenu: AdminMenuId;
  onSelectMenu: (menu: AdminMenuId) => void;
  onBackToPublic: () => void;
  onOpenDeliverables: () => void;
  children: React.ReactNode;
}

const GROUPS: ('Utama' | 'Konten & CMS' | 'Data Sekolah' | 'Media & PPDB' | 'Sistem')[] = [
  'Utama',
  'Konten & CMS',
  'Data Sekolah',
  'Media & PPDB',
  'Sistem',
];

export const AdminLayout: React.FC<AdminLayoutProps> = ({
  activeMenu,
  onSelectMenu,
  onBackToPublic,
  onOpenDeliverables,
  children,
}) => {
  const { db, currentUser, switchDemoRole, logout } = usePortalStore();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  if (!currentUser) return null;

  const activeSpec = ADMIN_MENUS.find((m) => m.id === activeMenu);
  const roleCode = currentUser.roleCode;

  const renderNavItems = (isMobile = false) => (
    <div className="space-y-5 py-3">
      {GROUPS.map((group) => {
        const items = ADMIN_MENUS.filter(
          (m) => m.group === group && canAccessMenu(roleCode, m.id),
        );
        if (items.length === 0) return null;
        return (
          <div key={group} className="space-y-1">
            {(!collapsed || isMobile) && (
              <div className="px-3 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                {group}
              </div>
            )}
            {items.map((item) => {
              const isActive = item.id === activeMenu;
              return (
                <button
                  key={item.id}
                  type="button"
                  title={item.label}
                  onClick={() => {
                    onSelectMenu(item.id);
                    if (isMobile) setMobileSidebarOpen(false);
                  }}
                  className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-blue-600 text-white font-semibold'
                      : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  <span className="font-mono-num text-[11px] w-5 shrink-0 opacity-75">
                    {String(item.number).padStart(2, '0')}
                  </span>
                  {(!collapsed || isMobile) && <span className="truncate">{item.label}</span>}
                </button>
              );
            })}
          </div>
        );
      })}
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#f8fafc]">
      {/* Desktop Collapsible Sidebar */}
      <aside
        className={`no-print hidden lg:flex flex-col shrink-0 text-white border-r border-slate-800 transition-all duration-200 ${
          collapsed ? 'w-[72px]' : 'w-64'
        }`}
        style={{ backgroundColor: 'var(--school-dark)' }}
      >
        <div className="h-16 px-3.5 border-b border-slate-800 flex items-center justify-between gap-2 shrink-0">
          {!collapsed && (
            <div className="flex items-center gap-2.5 min-w-0">
              <SchoolLogo
                logoUrl={db.school.logoUrl}
                schoolName={db.school.name}
                level={db.school.level}
                size="sm"
              />
              <div className="min-w-0">
                <div className="text-xs font-bold text-white truncate">{db.school.name}</div>
                <div className="text-[11px] text-slate-400">Admin CMS v1.0</div>
              </div>
            </div>
          )}
          <button
            type="button"
            aria-label={collapsed ? 'Perluas sidebar' : 'Ciutkan sidebar'}
            onClick={() => setCollapsed(!collapsed)}
            className="w-8 h-8 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white flex items-center justify-center shrink-0 cursor-pointer"
          >
            {collapsed ? (
              <PanelLeftOpen className="w-4 h-4" />
            ) : (
              <PanelLeftClose className="w-4 h-4" />
            )}
          </button>
        </div>

        <nav
          aria-label="Menu Dashboard Admin"
          className="flex-1 overflow-y-auto px-2 offcanvas-scroll"
        >
          {renderNavItems(false)}
        </nav>

        <div className="p-3 border-t border-slate-800 shrink-0">
          <button
            type="button"
            onClick={() => {
              logout();
              onBackToPublic();
            }}
            className="w-full h-9 px-3 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            {!collapsed && <span>Keluar</span>}
          </button>
        </div>
      </aside>

      {/* Mobile Sidebar Offcanvas */}
      {mobileSidebarOpen && (
        <div
          className="no-print fixed inset-0 z-50 lg:hidden flex"
          role="dialog"
          aria-modal="true"
          aria-label="Menu admin seluler"
        >
          <div
            className="fixed inset-0 bg-slate-950/60"
            onClick={() => setMobileSidebarOpen(false)}
          />
          <aside
            className="relative z-10 w-72 max-w-[85vw] h-full text-white flex flex-col"
            style={{ backgroundColor: 'var(--school-dark)' }}
          >
            <div className="h-16 px-4 border-b border-slate-800 flex items-center justify-between">
              <div className="text-sm font-bold truncate">{db.school.name}</div>
              <button
                type="button"
                aria-label="Tutup menu admin"
                onClick={() => setMobileSidebarOpen(false)}
                className="w-9 h-9 rounded-lg hover:bg-slate-800 flex items-center justify-center text-slate-300 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-3 offcanvas-scroll">
              {renderNavItems(true)}
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Topbar SaaS */}
        <header className="no-print sticky top-0 z-20 h-16 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              aria-label="Buka menu sidebar admin"
              onClick={() => setMobileSidebarOpen(true)}
              className="lg:hidden w-10 h-10 rounded-lg border border-slate-200 flex items-center justify-center text-slate-700 cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <div className="text-xs text-slate-500 truncate">
                Admin CMS / {activeSpec?.group ?? 'Utama'}
              </div>
              <h1 className="text-base sm:text-lg font-bold text-slate-900 truncate">
                {activeSpec?.label ?? 'Dashboard'}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {/* Live RBAC Role Switcher */}
            <div className="hidden sm:flex items-center gap-2">
              <label htmlFor="admin-role-switcher" className="text-xs text-slate-500 whitespace-nowrap">
                Peran:
              </label>
              <select
                id="admin-role-switcher"
                value={currentUser.roleCode}
                onChange={(e) => {
                  const nextRole = e.target.value as RoleCode;
                  switchDemoRole(nextRole);
                  if (!canAccessMenu(nextRole, activeMenu)) {
                    onSelectMenu('dashboard');
                  }
                }}
                className="h-9 px-2.5 text-xs font-semibold bg-slate-50 border border-slate-300 rounded-lg text-slate-800 focus:outline-none focus:border-blue-600 cursor-pointer"
              >
                {ROLE_DEFINITIONS.map((r) => (
                  <option key={r.code} value={r.code}>
                    {r.name}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={onOpenDeliverables}
              className="h-9 px-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-blue-700 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden md:inline">4 Paket Deploy</span>
            </button>

            <button
              type="button"
              onClick={onBackToPublic}
              className="h-9 px-3 rounded-lg text-xs font-semibold text-white inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              style={{ backgroundColor: 'var(--school-primary)' }}
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Website Publik</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-[1400px] w-full mx-auto">
          <div className="no-print mb-4 sm:hidden flex items-center justify-between bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs">
            <span className="text-slate-500">Peran Aktif:</span>
            <span className="font-bold text-slate-900">{getRoleName(currentUser.roleCode)}</span>
          </div>
          {children}
        </main>
      </div>
    </div>
  );
};
