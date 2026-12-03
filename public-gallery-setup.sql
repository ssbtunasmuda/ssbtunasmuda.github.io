-- Jalankan sekali di Supabase Dashboard > SQL Editor.
-- Tabel ini hanya menyimpan dokumentasi yang secara eksplisit dipilih untuk publik.
-- Tidak ada data pemain, wali, absensi, penilaian, rapor, atau keuangan di tabel ini.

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
create policy "public can view published gallery"
  on public.simssb_public_gallery for select
  to anon, authenticated
  using (is_public = true);

drop policy if exists "authenticated manage gallery" on public.simssb_public_gallery;
create policy "authenticated manage gallery"
  on public.simssb_public_gallery for all
  to authenticated
  using (true)
  with check (true);

grant select on public.simssb_public_gallery to anon, authenticated;
grant insert, update, delete on public.simssb_public_gallery to authenticated;

-- Minta PostgREST memperbarui schema cache agar tabel langsung dikenali API.
notify pgrst, 'reload schema';
