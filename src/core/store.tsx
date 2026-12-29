import React, { createContext, useContext, useEffect, useState } from 'react';
import { createSeedDatabase } from './seedData';
import type { ActivityLog, PortalDatabase, RoleCode, UserAccount } from './types';

export const STORAGE_KEY = 'school_portal_cms_v1_fix_db';
export const SESSION_KEY = 'school_portal_cms_v1_fix_session';
export const OWNER_SUPER_ADMIN_EMAIL = 'smpntigagangga@gmail.com';

function sanitizeLegacySuperAdmin(data: PortalDatabase): { db: PortalDatabase; changed: boolean } {
  const isOldDemoSuper = (u: UserAccount) =>
    u.email.trim().toLowerCase() === 'superadmin@sekolah.sch.id' ||
    u.name.trim().toLowerCase().includes('rizky pratama');

  const users = Array.isArray(data.users) ? data.users : [];
  const logs = Array.isArray(data.activityLogs) ? data.activityLogs : [];

  const hasOldUser = users.some(isOldDemoSuper);
  const hasOldLog = logs.some(
    (l) =>
      l.userName.toLowerCase().includes('rizky pratama') ||
      l.detail.toLowerCase().includes('rizky pratama') ||
      l.detail.toLowerCase().includes('superadmin@sekolah.sch.id'),
  );

  if (!hasOldUser && !hasOldLog) {
    return { db: data, changed: false };
  }

  let nextUsers = users.filter((u) => !isOldDemoSuper(u));
  const hasActiveSuperAdmin = nextUsers.some(
    (u) => u.roleCode === 'super_admin' && u.status === 'Aktif',
  );
  const ownerExists = nextUsers.some(
    (u) => u.email.trim().toLowerCase() === OWNER_SUPER_ADMIN_EMAIL,
  );

  if (hasOldUser && !hasActiveSuperAdmin) {
    if (ownerExists) {
      nextUsers = nextUsers.map((u) =>
        u.email.trim().toLowerCase() === OWNER_SUPER_ADMIN_EMAIL
          ? { ...u, roleCode: 'super_admin' as RoleCode, status: 'Aktif' as const }
          : u,
      );
    } else {
      const newId = nextUsers.some((u) => u.id === 1)
        ? Math.max(0, ...nextUsers.map((u) => u.id)) + 1
        : 1;
      nextUsers = [
        {
          id: newId,
          schoolId: data.school.id,
          name: 'Super Admin',
          email: OWNER_SUPER_ADMIN_EMAIL,
          passwordHash: 'demo-sha256:superadmin',
          roleCode: 'super_admin' as RoleCode,
          status: 'Aktif' as const,
          lastLoginAt: new Date().toISOString(),
        },
        ...nextUsers,
      ];
    }
  }

  const nextLogs = logs.map((l) => ({
    ...l,
    userName: l.userName.toLowerCase().includes('rizky pratama') ? 'Super Admin' : l.userName,
    detail: l.detail
      .replace(/Rizky Pratama, S\.Kom\./gi, 'Super Admin')
      .replace(/Rizky Pratama/gi, 'Super Admin')
      .replace(/superadmin@sekolah\.sch\.id/gi, OWNER_SUPER_ADMIN_EMAIL),
  }));

  return {
    db: { ...data, users: nextUsers, activityLogs: nextLogs },
    changed: true,
  };
}

export function loadDatabase(): PortalDatabase {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seed = createSeedDatabase();
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
      return seed;
    }
    const parsed = JSON.parse(raw) as PortalDatabase;
    if (!parsed || !parsed.school || !Array.isArray(parsed.menus)) {
      const seed = createSeedDatabase();
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
      return seed;
    }
    const { db: cleaned, changed } = sanitizeLegacySuperAdmin(parsed);
    if (changed) {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(cleaned));
    }
    return cleaned;
  } catch {
    return createSeedDatabase();
  }
}

export function saveDatabase(db: PortalDatabase): { ok: boolean; error?: string } {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
    return { ok: true };
  } catch (err) {
    const isQuota =
      err instanceof DOMException &&
      (err.name === 'QuotaExceededError' || err.name === 'NS_ERROR_DOM_QUOTA_REACHED');
    return {
      ok: false,
      error: isQuota
        ? 'Penyimpanan browser penuh (maks. ~5 MB). Hapus foto berukuran besar atau gunakan gambar lebih kecil, lalu simpan ulang.'
        : 'Gagal menyimpan perubahan ke penyimpanan browser.',
    };
  }
}

export interface ToastNotice {
  id: number;
  type: 'success' | 'error' | 'info';
  message: string;
}

interface PortalContextValue {
  db: PortalDatabase;
  currentUser: UserAccount | null;
  toast: ToastNotice | null;
  showToast: (type: ToastNotice['type'], message: string) => void;
  updateDb: (
    updater: (prev: PortalDatabase) => PortalDatabase,
    audit?: { action: string; module: string; detail: string; actorName?: string; actorRole?: RoleCode },
  ) => void;
  loginAsUser: (user: UserAccount) => void;
  switchDemoRole: (roleCode: RoleCode) => void;
  logout: () => void;
  resetDemoData: () => void;
  importDatabaseJson: (jsonText: string) => { ok: boolean; message: string };
}

const PortalContext = createContext<PortalContextValue | null>(null);

export const PortalProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [db, setDb] = useState<PortalDatabase>(() => loadDatabase());
  const [currentUser, setCurrentUser] = useState<UserAccount | null>(() => {
    try {
      const savedId = window.sessionStorage.getItem(SESSION_KEY);
      if (!savedId) return null;
      const loaded = loadDatabase();
      return (
        loaded.users.find((u) => String(u.id) === savedId && u.status === 'Aktif') ??
        loaded.users.find((u) => u.email.toLowerCase() === OWNER_SUPER_ADMIN_EMAIL && u.status === 'Aktif') ??
        null
      );
    } catch {
      return null;
    }
  });
  const [toast, setToast] = useState<ToastNotice | null>(null);

  useEffect(() => {
    const { db: cleaned, changed } = sanitizeLegacySuperAdmin(db);
    if (changed) {
      saveDatabase(cleaned);
      setDb(cleaned);
      return;
    }
    const res = saveDatabase(db);
    if (!res.ok && res.error) {
      showToast('error', res.error);
    }
    // Sync dynamic school colors & document title immediately!
    const root = document.documentElement;
    root.style.setProperty('--school-primary', db.school.primaryColor || '#1d4ed8');
    root.style.setProperty('--school-accent', db.school.accentColor || '#38bdf8');
    root.style.setProperty('--school-dark', db.school.darkColor || '#0f172a');
    document.title = `${db.school.name} (${db.school.level}) — Portal Resmi Sekolah`;
  }, [db]);

  const showToast = (type: ToastNotice['type'], message: string) => {
    const id = Date.now();
    setToast({ id, type, message });
    window.setTimeout(() => {
      setToast((prev) => (prev?.id === id ? null : prev));
    }, 3600);
  };

  const updateDb = (
    updater: (prev: PortalDatabase) => PortalDatabase,
    audit?: { action: string; module: string; detail: string; actorName?: string; actorRole?: RoleCode },
  ) => {
    setDb((prev) => {
      const next = updater(prev);
      if (!audit) return next;
      const actorName = audit.actorName ?? currentUser?.name ?? 'Pengunjung Publik';
      const actorRole: RoleCode = audit.actorRole ?? currentUser?.roleCode ?? 'panitia_ppdb';
      const nextId = Math.max(0, ...next.activityLogs.map((l) => l.id)) + 1;
      const newLog: ActivityLog = {
        id: nextId,
        schoolId: next.school.id,
        userName: actorName,
        roleCode: actorRole,
        action: audit.action,
        module: audit.module,
        detail: audit.detail,
        createdAt: new Date().toISOString(),
      };
      const result = {
        ...next,
        activityLogs: [newLog, ...next.activityLogs].slice(0, 200),
      };
      saveDatabase(result);
      return result;
    });
  };

  const loginAsUser = (user: UserAccount) => {
    setCurrentUser(user);
    try {
      window.sessionStorage.setItem(SESSION_KEY, String(user.id));
    } catch {
      // Ignore
    }
    updateDb(
      (prev) => ({
        ...prev,
        users: prev.users.map((u) =>
          u.id === user.id ? { ...u, lastLoginAt: new Date().toISOString() } : u,
        ),
      }),
      {
        action: 'LOGIN',
        module: 'Autentikasi',
        detail: `${user.name} (${user.roleCode}) berhasil masuk ke Dashboard Admin.`,
        actorName: user.name,
        actorRole: user.roleCode,
      },
    );
  };

  const switchDemoRole = (roleCode: RoleCode) => {
    const found = db.users.find((u) => u.roleCode === roleCode && u.status === 'Aktif');
    if (found) {
      loginAsUser(found);
      showToast('info', `Berhasil beralih peran aktif ke ${found.name} (${roleCode}).`);
    }
  };

  const logout = () => {
    if (currentUser) {
      updateDb((prev) => prev, {
        action: 'LOGOUT',
        module: 'Autentikasi',
        detail: `${currentUser.name} keluar dari sesi Dashboard Admin.`,
      });
    }
    setCurrentUser(null);
    try {
      window.sessionStorage.removeItem(SESSION_KEY);
    } catch {
      // Ignore
    }
    showToast('info', 'Anda telah keluar dari Dashboard Admin.');
  };

  const resetDemoData = () => {
    const seed = createSeedDatabase();
    setDb(seed);
    saveDatabase(seed);
    showToast('success', 'Seluruh data demo berhasil dikembalikan ke kondisi awal.');
  };

  const importDatabaseJson = (jsonText: string): { ok: boolean; message: string } => {
    try {
      const parsed = JSON.parse(jsonText) as PortalDatabase;
      if (!parsed || !parsed.school || !parsed.school.name || !Array.isArray(parsed.menus)) {
        return { ok: false, message: 'Struktur berkas JSON tidak valid untuk School Portal CMS.' };
      }
      const { db: cleaned } = sanitizeLegacySuperAdmin(parsed);
      const res = saveDatabase(cleaned);
      if (!res.ok) {
        return { ok: false, message: res.error ?? 'Gagal menyimpan data hasil restore.' };
      }
      setDb(cleaned);
      showToast('success', 'Restore cadangan JSON berhasil diterapkan.');
      return { ok: true, message: 'Restore cadangan JSON berhasil diterapkan.' };
    } catch {
      return { ok: false, message: 'Gagal membaca berkas JSON. Pastikan format berkas benar.' };
    }
  };

  const syncedCurrentUser = currentUser
    ? (db.users.find((u) => u.id === currentUser.id && u.status === 'Aktif') ?? null)
    : null;

  return (
    <PortalContext.Provider
      value={{
        db,
        currentUser: syncedCurrentUser,
        toast,
        showToast,
        updateDb,
        loginAsUser,
        switchDemoRole,
        logout,
        resetDemoData,
        importDatabaseJson,
      }}
    >
      {children}
    </PortalContext.Provider>
  );
};

export function usePortalStore(): PortalContextValue {
  const ctx = useContext(PortalContext);
  if (!ctx) throw new Error('usePortalStore must be used inside PortalProvider');
  return ctx;
}
