-- Upgrade Fitur v2: SMP Negeri 3 Gangga Portal CMS
-- Jalankan SEKALI di Supabase Dashboard -> SQL Editor
-- Aman dijalankan ulang (idempotent).

-- 1. Kolom opsional WhatsApp & Media Sosial pada tabel schools
alter table public.schools add column if not exists whatsapp_number text;
alter table public.schools add column if not exists instagram_url text;
alter table public.schools add column if not exists youtube_url text;
alter table public.schools add column if not exists facebook_url text;
alter table public.schools add column if not exists tiktok_url text;

-- 2. Tabel Pesan Masuk / Kontak dari publik
create table if not exists public.contact_messages (
  id bigint generated always as identity primary key,
  school_id uuid not null references public.schools(id) on delete cascade,
  sender_name text not null,
  sender_contact text not null,
  subject text not null default 'Pertanyaan Umum',
  message text not null,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_contact_messages_school_created
  on public.contact_messages (school_id, created_at desc);

alter table public.contact_messages enable row level security;

drop policy if exists "contact_messages_public_insert" on public.contact_messages;
create policy "contact_messages_public_insert"
  on public.contact_messages for insert
  to anon, authenticated
  with check (
    length(trim(sender_name)) >= 2
    and length(trim(sender_contact)) >= 5
    and length(trim(message)) >= 5
  );

drop policy if exists "contact_messages_admin_read" on public.contact_messages;
create policy "contact_messages_admin_read"
  on public.contact_messages for select
  to authenticated
  using (
    exists (
      select 1 from public.users u
      join public.roles r on r.id = u.role_id
      where u.auth_uid = auth.uid()
        and r.code in ('super_admin', 'admin_sekolah')
    )
  );

drop policy if exists "contact_messages_admin_update" on public.contact_messages;
create policy "contact_messages_admin_update"
  on public.contact_messages for update
  to authenticated
  using (
    exists (
      select 1 from public.users u
      join public.roles r on r.id = u.role_id
      where u.auth_uid = auth.uid()
        and r.code in ('super_admin', 'admin_sekolah')
    )
  );

drop policy if exists "contact_messages_admin_delete" on public.contact_messages;
create policy "contact_messages_admin_delete"
  on public.contact_messages for delete
  to authenticated
  using (
    exists (
      select 1 from public.users u
      join public.roles r on r.id = u.role_id
      where u.auth_uid = auth.uid()
        and r.code in ('super_admin', 'admin_sekolah')
    )
  );

-- 3. RPC aman untuk Cek Status PPDB (tanpa membuka tabel ppdb_applicants ke publik)
create or replace function public.check_ppdb_status(p_reg_no text, p_pin_hash text)
returns table (
  registration_number text,
  full_name text,
  origin_school text,
  track text,
  status text,
  verification_note text,
  updated_at timestamptz
)
language sql
security definer
set search_path = public
as $$
  select
    a.registration_number,
    a.full_name,
    a.origin_school,
    a.track,
    a.status,
    a.verification_note,
    a.updated_at
  from public.ppdb_applicants a
  where upper(trim(a.registration_number)) = upper(trim(p_reg_no))
    and a.pin_hash = p_pin_hash
  limit 1;
$$;

revoke all on function public.check_ppdb_status(text, text) from public;
grant execute on function public.check_ppdb_status(text, text) to anon, authenticated;

-- 4. Muat ulang cache schema PostgREST
notify pgrst, 'reload schema';
