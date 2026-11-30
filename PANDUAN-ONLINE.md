# Panduan mengaktifkan SIM-SSB Online

## Konfigurasi Supabase
File `supabase-config.js` pada paket ini sudah diisi dengan Project URL dan publishable key yang diberikan. Jangan mengganti key tersebut dengan `service_role` atau secret key.

## Siapkan database
1. Buka Supabase Dashboard > SQL Editor.
2. Salin seluruh isi `supabase-setup.sql`, lalu tekan Run.
3. Buka Authentication > Providers > Email dan aktifkan Email.
4. Nonaktifkan public sign-ups / pendaftaran pengguna umum.
5. Buka Authentication > Users > Add user untuk membuat akun admin dan akun staf secara manual.
6. Gunakan email dan password akun tersebut untuk masuk ke aplikasi.

## Jalankan dan publikasikan
- Untuk uji lokal, jalankan folder ini melalui VS Code Live Server (jangan buka index.html langsung melalui file://).
- Untuk online, unggah seluruh isi folder ke hosting statis seperti Netlify atau Vercel. Pastikan `index.html`, `app.js`, `supabase-config.js`, folder `assets`, dan file lainnya berada pada satu direktori publik.
- Buka URL hosting, login, lalu lakukan uji tambah/edit data dari dua browser/perangkat.

## Migrasi data lokal lama
- Jika data lama ada di browser admin yang sama, dan tabel cloud masih kosong, aplikasi akan mengirim salinan `simssb_v1` dari browser tersebut saat login pertama.
- Jika data lama berada di perangkat/browser lain, gunakan fitur Ekspor data dari aplikasi lama dan lakukan impor/pemulihan melalui browser sumber sebelum login pertama ke cloud. Jangan login pertama dari browser kosong jika data lama belum dipindahkan.

## Catatan arsitektur dan keamanan
- Versi online ini memakai satu baris JSONB bersama (`simssb_app_state`) agar seluruh modul prototype yang semula memakai localStorage dapat tersinkronisasi tanpa mengubah setiap modul satu per satu.
- Semua akun yang berhasil login saat ini mempunyai hak baca/tulis yang sama. Peran admin/pelatih/bendahara belum diterapkan sebagai pembatas akses di backend.
- Sinkronisasi memakai pola last-write-wins. Hindari dua pengguna menyimpan perubahan berbeda pada saat bersamaan; untuk penggunaan operasional multi-pengguna, tahap berikutnya sebaiknya memindahkan setiap modul ke tabel relasional dan menerapkan hak akses per peran.
- Foto pemain, logo, dan tanda tangan saat ini ikut masuk ke JSONB sebagai data gambar. Untuk penggunaan produksi dengan banyak foto, pindahkan berkas ke Supabase Storage.
- Pastikan HTTPS aktif, batasi akun, gunakan kata sandi kuat, aktifkan backup database, dan dapatkan persetujuan wali sebelum memasukkan data pribadi anak.
