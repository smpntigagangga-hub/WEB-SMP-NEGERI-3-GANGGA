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

function secureRandomInt(min, max) {
  const range = max - min + 1;
  const buf = new Uint32Array(1);
  crypto.getRandomValues(buf);
  return min + (buf[0] % range);
}

export function generateRegistrationCode(year) {
  const y = year || new Date().getFullYear();
  return 'PPDB-' + y + '-' + String(secureRandomInt(100000, 999999));
}

export function generatePpdbPin() {
  return String(secureRandomInt(100000, 999999));
}

async function sha256Hex(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf), function (b) { return b.toString(16).padStart(2, '0'); }).join('');
}

export async function hashPpdbPin(regNo, pin) {
  return sha256Hex(String(regNo || '').trim().toUpperCase() + ':' + String(pin || '').trim());
}

export async function submitPpdbApplication(payload, files) {
  const regNo = generateRegistrationCode(new Date().getFullYear());
  const pin = generatePpdbPin();
  const pinHash = await hashPpdbPin(regNo, pin);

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

  const uploadWarnings = [];
  for (const item of (files || [])) {
    if (!item.file) continue;
    try {
      const uploaded = await uploadPpdbDocument(item.file, regNo);
      const { error: docErr } = await supabase.from('ppdb_documents').insert({
        school_id: SUPABASE_CONFIG.SCHOOL_ID,
        applicant_id: applicant.id,
        doc_type: item.docType,
        storage_path: uploaded.path,
        original_name: item.file.name,
      });
      if (docErr) {
        uploadWarnings.push(item.docType + ': ' + docErr.message);
      }
    } catch (uploadErr) {
      uploadWarnings.push(item.docType + ': ' + (uploadErr && uploadErr.message ? uploadErr.message : 'Gagal mengunggah berkas.'));
    }
  }

  return { applicant, registrationNumber: regNo, pin, uploadWarnings };
}

export async function checkPpdbStatus(regNo, pin) {
  const cleanReg = String(regNo || '').trim().toUpperCase();
  const cleanPin = String(pin || '').trim();
  if (!cleanReg || !cleanPin) {
    throw new Error('Nomor Pendaftaran dan PIN wajib diisi.');
  }
  const pinHash = await hashPpdbPin(cleanReg, cleanPin);
  const { data, error } = await supabase.rpc('check_ppdb_status', {
    p_reg_no: cleanReg,
    p_pin_hash: pinHash,
  });
  if (error) throw error;
  const rows = Array.isArray(data) ? data : (data ? [data] : []);
  return rows[0] || null;
}
