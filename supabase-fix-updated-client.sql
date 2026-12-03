-- Perbaikan aman schema cache Supabase untuk SIM-SSB Tunas Muda V18
-- Jalankan sekali di Supabase Dashboard > SQL Editor.
-- Tidak menghapus atau mengubah payload/data aplikasi maupun data keuangan.

ALTER TABLE public.simssb_app_state
  ADD COLUMN IF NOT EXISTS updated_client text;

-- Minta PostgREST memuat ulang metadata tabel agar kolom segera dikenali.
NOTIFY pgrst, 'reload schema';
