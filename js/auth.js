import { supabase } from './supabaseClient.js';

export const RBAC_MENUS = {
  super_admin: ['dashboard','identitas','profil','halaman','menu','slider','berita','kategori','pengumuman','agenda','guru','tendik','siswa','kelas','prestasi','ekskul','sarpras','galeri-foto','galeri-video','dokumen','ppdb','pengguna','statistik','pengaturan','backup','audit'],
  admin_sekolah: ['dashboard','identitas','profil','halaman','menu','slider','berita','kategori','pengumuman','agenda','guru','tendik','siswa','kelas','prestasi','ekskul','sarpras','galeri-foto','galeri-video','dokumen','ppdb','statistik','pengaturan'],
  editor: ['dashboard','halaman','slider','berita','kategori','pengumuman','agenda','galeri-foto','galeri-video','dokumen'],
  operator: ['dashboard','guru','tendik','siswa','kelas','prestasi','ekskul','sarpras'],
  panitia_ppdb: ['dashboard','ppdb'],
};

export async function signInWithEmail(email, password) {
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;
  const { data: profile, error: profErr } = await supabase
    .from('users')
    .select('id, name, email, status, role_id, roles(code, name)')
    .eq('auth_uid', data.user.id)
    .single();
  if (profErr) {
    return {
      session: data.session,
      profile: { id: null, name: data.user.email, email: data.user.email, status: 'Aktif', roles: { code: 'editor', name: 'Editor (Belum tertaut)' } },
    };
  }
  return { session: data.session, profile };
}

export async function signOut() {
  return supabase.auth.signOut();
}

export async function getActiveProfile() {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) return null;
  const { data } = await supabase
    .from('users')
    .select('id, name, email, status, role_id, roles(code, name)')
    .eq('auth_uid', session.user.id)
    .single();
  if (data) return data;
  return { id: null, name: session.user.email, email: session.user.email, status: 'Aktif', roles: { code: 'editor', name: 'Editor' } };
}
