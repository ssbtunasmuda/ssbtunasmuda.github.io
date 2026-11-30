-- SIM-SSB Tunas Muda: penyimpanan bersama untuk versi frontend saat ini.
-- Jalankan seluruh SQL ini di Supabase Dashboard > SQL Editor.

create table if not exists public.simssb_app_state (
  id integer primary key check (id = 1),
  payload jsonb not null default '{}'::jsonb,
  updated_by uuid references auth.users(id),
  updated_at timestamptz not null default now()
);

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
