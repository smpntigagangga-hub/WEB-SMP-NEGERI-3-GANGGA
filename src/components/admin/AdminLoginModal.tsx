import React, { useState } from 'react';
import { Lock, ShieldCheck, X } from 'lucide-react';
import { checkLoginRateLimit, getRoleName, ROLE_DEFINITIONS } from '../../core/rbac';
import { usePortalStore } from '../../core/store';
import type { RoleCode } from '../../core/types';

interface AdminLoginModalProps {
  onClose: () => void;
  onSuccess: () => void;
}

async function hashDemoPassword(salt: string, plain: string): Promise<string> {
  const data = new TextEncoder().encode(`${salt}:${plain}`);
  const digest = await window.crypto.subtle.digest('SHA-256', data);
  const hex = Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  return `sha256:${salt}:${hex}`;
}

export const AdminLoginModal: React.FC<AdminLoginModalProps> = ({ onClose, onSuccess }) => {
  const { db, updateDb, loginAsUser, showToast } = usePortalStore();
  const defaultAdminEmail =
    db.users.find((u) => u.roleCode === 'super_admin' && u.status === 'Aktif')?.email ??
    'smpntigagangga@gmail.com';
  const [email, setEmail] = useState(defaultAdminEmail);
  const [password, setPassword] = useState('admin123');
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const limit = checkLoginRateLimit(db.loginAttempts, email);
    if (!limit.allowed) {
      setError(
        `Terlalu banyak percobaan login gagal (maks. 5x / 15 menit). Coba lagi dalam ${limit.retryAfterSeconds} detik.`,
      );
      return;
    }

    const found = db.users.find(
      (u) => u.email.toLowerCase() === email.trim().toLowerCase() && u.status === 'Aktif',
    );
    let validPass = false;
    if (found && password.trim().length >= 6) {
      if (found.passwordHash.startsWith('sha256:')) {
        const parts = found.passwordHash.split(':');
        const salt = parts[1] ?? '';
        const computed = await hashDemoPassword(salt, password);
        validPass = computed === found.passwordHash;
      } else {
        validPass = password === 'admin123';
      }
    }

    if (!found || !validPass) {
      updateDb((prev) => ({
        ...prev,
        loginAttempts: [
          ...prev.loginAttempts,
          { email: email.trim().toLowerCase(), attemptedAt: Date.now(), success: false },
        ],
      }));
      setError(
        `Email atau kata sandi salah. Sisa percobaan: ${Math.max(0, limit.remaining - 1)} dari 5.`,
      );
      return;
    }

    updateDb((prev) => ({
      ...prev,
      loginAttempts: [
        ...prev.loginAttempts,
        { email: email.trim().toLowerCase(), attemptedAt: Date.now(), success: true },
      ],
    }));
    loginAsUser(found);
    showToast('success', `Selamat datang, ${found.name} (${getRoleName(found.roleCode)})`);
    onSuccess();
  };

  const handleQuickRole = (roleCode: RoleCode) => {
    const found = db.users.find((u) => u.roleCode === roleCode && u.status === 'Aktif');
    if (!found) return;
    loginAsUser(found);
    showToast('success', `Masuk cepat sebagai ${found.name} (${getRoleName(roleCode)})`);
    onSuccess();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Login Dashboard Admin"
    >
      <div className="bg-white border border-slate-200 rounded-2xl max-w-2xl w-full shadow-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-5 h-5 text-blue-700" />
            <div>
              <h2 className="text-base font-bold text-slate-900">Masuk Dashboard Admin CMS</h2>
              <p className="text-xs text-slate-500">
                Dilengkapi proteksi rate-limiting (5x/15 menit) & 5 peran RBAC.
              </p>
            </div>
          </div>
          <button
            type="button"
            aria-label="Tutup dialog login"
            onClick={onClose}
            className="w-9 h-9 rounded-lg hover:bg-slate-100 flex items-center justify-center text-slate-500 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 grid grid-cols-1 md:grid-cols-12 gap-6">
          <form onSubmit={handleSubmit} className="md:col-span-6 space-y-4">
            <h3 className="text-sm font-bold text-slate-900">Autentikasi Akun</h3>
            {error && (
              <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
                {error}
              </div>
            )}
            <div>
              <label htmlFor="login-email" className="block text-xs font-semibold text-slate-700 mb-1">
                Email Pengguna
              </label>
              <input
                id="login-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600"
              />
            </div>
            <div>
              <label htmlFor="login-pass" className="block text-xs font-semibold text-slate-700 mb-1">
                Kata Sandi
              </label>
              <input
                id="login-pass"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600"
              />
              <p className="text-[11px] text-slate-500 mt-1">Kata sandi demo: admin123</p>
            </div>
            <button
              type="submit"
              className="w-full h-10 rounded-lg text-sm font-semibold text-white inline-flex items-center justify-center gap-2 cursor-pointer"
              style={{ backgroundColor: 'var(--school-primary)' }}
            >
              <Lock className="w-4 h-4" />
              Masuk Dashboard
            </button>
          </form>

          <div className="md:col-span-6 md:border-l md:border-slate-200 md:pl-6 space-y-3">
            <h3 className="text-sm font-bold text-slate-900">
              Simulasi Cepat 5 Peran RBAC
            </h3>
            <p className="text-xs text-slate-500">
              Pilih peran untuk menguji pembatasan menu & hak akses secara langsung:
            </p>
            <div className="space-y-2">
              {ROLE_DEFINITIONS.map((role) => (
                <button
                  key={role.code}
                  type="button"
                  onClick={() => handleQuickRole(role.code)}
                  className="w-full text-left p-2.5 rounded-lg border border-slate-200 hover:border-blue-600 hover:bg-blue-50/50 transition-colors cursor-pointer"
                >
                  <div className="text-xs font-bold text-slate-900">{role.name}</div>
                  <div className="text-[11px] text-slate-500 line-clamp-1">{role.description}</div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
