import { supabase } from './supabaseClient.js';
import { SUPABASE_CONFIG } from './config.js';
import { uploadPpdbDocument } from './storage.js';

export const PPDB_STATUSES = [
  'Menunggu verifikasi',
  'Perlu perbaikan dokumen',
  'Terverifikasi',
  'Lulus seleksi',
  'Tidak lulus',
  'Daftar ulang',
];

async function sha256Hex(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf), function (b) { return b.toString(16).padStart(2, '0'); }).join('');
}

export async function submitPpdbApplication(payload, files) {
  const year = new Date().getFullYear();
  const regNo = 'PPDB-' + year + '-' + String(Math.floor(1000 + Math.random() * 9000));
  const pin = String(Math.floor(100000 + Math.random() * 900000));
  const pinHash = await sha256Hex(regNo + ':' + pin);

  const { data: applicant, error } = await supabase
    .from('ppdb_applicants')
    .insert({
      school_id: SUPABASE_CONFIG.SCHOOL_ID,
      period_id: payload.periodId,
      registration_number: regNo,
      pin_hash: pinHash,
      full_name: payload.fullName,
      nisn: payload.nisn,
      gender: payload.gender,
      birth_place: payload.birthPlace || null,
      birth_date: payload.birthDate || null,
      origin_school: payload.originSchool,
      track: payload.track,
      average_score: Number(payload.averageScore) || 0,
      parent_name: payload.parentName,
      phone: payload.phone,
      address: payload.address,
      status: 'Menunggu verifikasi',
    })
    .select()
    .single();
  if (error) throw error;

  for (const item of (files || [])) {
    if (!item.file) continue;
    try {
      const uploaded = await uploadPpdbDocument(item.file, regNo);
      await supabase.from('ppdb_documents').insert({
        school_id: SUPABASE_CONFIG.SCHOOL_ID,
        applicant_id: applicant.id,
        doc_type: item.docType,
        storage_path: uploaded.path,
        original_name: item.file.name,
      });
    } catch (uploadErr) {
      console.warn('Upload berkas dilewati:', uploadErr.message);
    }
  }

  return { applicant, registrationNumber: regNo, pin };
}
