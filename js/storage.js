import { supabase } from './supabaseClient.js';
import { SUPABASE_CONFIG } from './config.js';
import { compressImageFile, isCompressibleImage } from './imageCompress.js';

const ALLOWED_IMAGE_EXT = ['jpg', 'jpeg', 'png', 'webp', 'gif'];
const ALLOWED_DOC_EXT = ['pdf', 'jpg', 'jpeg', 'png', 'webp', 'doc', 'docx'];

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
  const rawLimit = isCompressibleImage(file) ? 15 * 1024 * 1024 : 5 * 1024 * 1024;
  if (file.size > rawLimit) {
    throw new Error(isCompressibleImage(file) ? 'Ukuran foto asli maksimal 15 MB.' : 'Ukuran file maksimal 5 MB.');
  }
  const comp = await compressImageFile(file, folder);
  const fileToUpload = comp.file;
  if (fileToUpload.size > 5 * 1024 * 1024) throw new Error('Ukuran file setelah dikompres masih melebihi 5 MB.');
  const path = (folder || 'general') + '/' + randomFileName(fileToUpload.name, ALLOWED_IMAGE_EXT);
  const { error } = await supabase.storage.from(SUPABASE_CONFIG.PUBLIC_BUCKET).upload(path, fileToUpload, {
    contentType: fileToUpload.type || undefined,
  });
  if (error) throw error;
  const { data } = supabase.storage.from(SUPABASE_CONFIG.PUBLIC_BUCKET).getPublicUrl(path);
  return { path, publicUrl: data.publicUrl, compression: comp };
}

export async function uploadPpdbDocument(file, registrationNumber) {
  const rawLimit = isCompressibleImage(file) ? 10 * 1024 * 1024 : 3 * 1024 * 1024;
  if (file.size > rawLimit) {
    throw new Error(isCompressibleImage(file) ? 'Ukuran foto berkas asli maksimal 10 MB.' : 'Ukuran berkas PPDB maksimal 3 MB.');
  }
  const comp = isCompressibleImage(file)
    ? await compressImageFile(file, 'ppdb')
    : { file, originalBytes: file.size, compressedBytes: file.size, didCompress: false, savedPercent: 0 };
  const fileToUpload = comp.file;
  if (fileToUpload.size > 3 * 1024 * 1024) throw new Error('Ukuran berkas PPDB maksimal 3 MB.');
  const path = registrationNumber + '/' + randomFileName(fileToUpload.name, ALLOWED_DOC_EXT);
  const { error } = await supabase.storage.from(SUPABASE_CONFIG.PPDB_PRIVATE_BUCKET).upload(path, fileToUpload, {
    contentType: fileToUpload.type || undefined,
  });
  if (error) throw error;
  return { path, compression: comp };
}

export async function getAuthorizedPpdbSignedUrl(storagePath) {
  const { data, error } = await supabase.storage
    .from(SUPABASE_CONFIG.PPDB_PRIVATE_BUCKET)
    .createSignedUrl(storagePath, SUPABASE_CONFIG.SIGNED_URL_TTL_SECONDS);
  if (error) throw error;
  return data.signedUrl;
}
