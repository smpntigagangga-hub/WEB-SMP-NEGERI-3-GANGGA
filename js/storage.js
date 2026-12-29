import { supabase } from './supabaseClient.js';
import { SUPABASE_CONFIG } from './config.js';

const ALLOWED_IMAGE_EXT = ['jpg', 'jpeg', 'png', 'webp', 'gif'];
const ALLOWED_DOC_EXT = ['pdf', 'jpg', 'jpeg', 'png', 'doc', 'docx'];

function randomFileName(originalName, allowedExts) {
  const ext = (originalName.split('.').pop() || '').toLowerCase();
  if (!allowedExts.includes(ext)) {
    throw new Error('Ekstensi berkas tidak diizinkan: .' + ext);
  }
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  const rand = Array.from(bytes, function (b) { return b.toString(16).padStart(2, '0'); }).join('');
  return Date.now() + '_' + rand + '.' + ext;
}

export async function uploadPublicMedia(file, folder) {
  if (file.size > 5 * 1024 * 1024) throw new Error('Ukuran file maksimal 5 MB.');
  const path = (folder || 'general') + '/' + randomFileName(file.name, ALLOWED_IMAGE_EXT);
  const { error } = await supabase.storage.from(SUPABASE_CONFIG.PUBLIC_BUCKET).upload(path, file);
  if (error) throw error;
  const { data } = supabase.storage.from(SUPABASE_CONFIG.PUBLIC_BUCKET).getPublicUrl(path);
  return { path, publicUrl: data.publicUrl };
}

export async function uploadPpdbDocument(file, registrationNumber) {
  if (file.size > 3 * 1024 * 1024) throw new Error('Ukuran berkas PPDB maksimal 3 MB.');
  const path = registrationNumber + '/' + randomFileName(file.name, ALLOWED_DOC_EXT);
  const { error } = await supabase.storage.from(SUPABASE_CONFIG.PPDB_PRIVATE_BUCKET).upload(path, file);
  if (error) throw error;
  return { path };
}

export async function getAuthorizedPpdbSignedUrl(storagePath) {
  const { data, error } = await supabase.storage
    .from(SUPABASE_CONFIG.PPDB_PRIVATE_BUCKET)
    .createSignedUrl(storagePath, SUPABASE_CONFIG.SIGNED_URL_TTL_SECONDS);
  if (error) throw error;
  return data.signedUrl;
}
