-- SIM-SSB Tunas Muda: penyimpanan bersama untuk versi frontend saat ini.
-- Jalankan seluruh SQL ini di Supabase Dashboard > SQL Editor.

create table if not exists public.simssb_app_state (
  id integer primary key check (id = 1),
  payload jsonb not null default '{}'::jsonb,
  updated_by uuid references auth.users(id),
  updated_client text,
  updated_at timestamptz not null default now()
);
alter table public.simssb_app_state add column if not exists updated_client text;

alter table public.simssb_app_state enable row level security;

-- Semua akun yang berhasil login dapat membaca/menulis data SSB bersama.
-- Batasi pembuatan akun dari Supabase Auth (jangan aktifkan pendaftaran publik).
drop policy if exists "simssb authenticated read" on public.simssb_app_state;
create policy "simssb authenticated read"
  on public.simssb_app_state for select to authenticated
  using (true);

drop policy if exists "simssb authenticated insert" on public.simssb_app_state;
create policy "simssb authenticated insert"
  on public.simssb_app_state for insert to authenticated
  with check (true);

drop policy if exists "simssb authenticated update" on public.simssb_app_state;
create policy "simssb authenticated update"
  on public.simssb_app_state for update to authenticated
  using (true) with check (true);

grant select, insert, update on public.simssb_app_state to authenticated;

-- Aktifkan Realtime untuk sinkronisasi perubahan antar browser.
alter table public.simssb_app_state replica identity full;
do $$ begin
  alter publication supabase_realtime add table public.simssb_app_state;
exception when duplicate_object then null;
when undefined_object then null;
end $$;

-- Galeri publik terpisah: hanya foto yang disetujui pengurus dapat dibaca tanpa login.
create table if not exists public.simssb_public_gallery (
  id text primary key,
  title text not null,
  date date,
  description text not null default '',
  image text not null,
  is_public boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.simssb_public_gallery enable row level security;
drop policy if exists "public can view published gallery" on public.simssb_public_gallery;
create policy "public can view published gallery" on public.simssb_public_gallery
  for select to anon, authenticated using (is_public = true);
drop policy if exists "authenticated manage gallery" on public.simssb_public_gallery;
create policy "authenticated manage gallery" on public.simssb_public_gallery
  for all to authenticated using (true) with check (true);
grant select on public.simssb_public_gallery to anon, authenticated;
grant insert, update, delete on public.simssb_public_gallery to authenticated;

-- Muat ulang cache schema PostgREST setelah perubahan struktur tabel.
NOTIFY pgrst, 'reload schema';
