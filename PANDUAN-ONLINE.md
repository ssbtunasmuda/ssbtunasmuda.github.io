# Panduan Mengaktifkan SIM-SSB Online

Panduan ini membantu pengurus menyiapkan SIM-SSB Tunas Muda agar dapat dibuka melalui internet dan digunakan dari beberapa perangkat.

## 1. Siapkan Supabase

1. Masuk ke akun Supabase dan buka proyek yang akan digunakan.
2. Pilih menu **SQL Editor**.
3. Buka file `supabase-setup.sql` dari folder aplikasi.
4. Salin seluruh isinya ke SQL Editor, lalu jalankan.
5. Buka **Authentication → Providers → Email** dan aktifkan layanan Email.
6. Atur pendaftaran pengguna umum agar tidak terbuka untuk siapa saja.
7. Tambahkan akun pengurus dan pelatih melalui **Authentication → Users → Add user**.

Gunakan email dan kata sandi masing-masing saat masuk ke aplikasi.

## 2. Periksa konfigurasi

Buka `supabase-config.js` dan pastikan Project URL serta publishable/anon key sesuai dengan proyek Supabase yang digunakan.

Jangan pernah memasukkan `service_role key` atau secret key ke dalam file aplikasi yang dapat diakses publik.

## 3. Jalankan aplikasi

Untuk mencoba di komputer:

1. Buka folder aplikasi di Visual Studio Code.
2. Jalankan `index.html` menggunakan Live Server.
3. Masuk menggunakan akun yang sudah dibuat.
4. Coba tambahkan satu data pemain dan satu catatan latihan.

Untuk mengakses aplikasi melalui internet, unggah seluruh isi folder ke layanan hosting statis seperti Netlify atau Vercel. Pastikan semua file tetap berada pada susunan folder yang sama.

## 4. Uji dari perangkat lain

Buka alamat hosting melalui browser di HP atau komputer lain. Masuk menggunakan akun yang sudah dibuat, lalu periksa apakah data yang ditambahkan dari perangkat pertama ikut tampil.

Lakukan pengujian tambah, ubah, dan hapus data sebelum aplikasi dipakai untuk pencatatan resmi.

## 5. Memindahkan data lama

Jika data lama masih tersimpan di browser, ekspor cadangannya terlebih dahulu. Ikuti alur pemindahan data yang tersedia pada aplikasi dan pastikan data sudah masuk ke database online sebelum mulai menginput data baru.

Jangan melakukan login pertama dari browser kosong apabila data lama belum dipindahkan.

## 6. Catatan penggunaan dan keamanan

- Pada versi ini, akun yang berhasil masuk masih memiliki hak baca dan tulis yang sama. Pembagian akses admin, pelatih, dan bendahara belum diterapkan sebagai pembatas di database.
- Sinkronisasi menggunakan satu data JSONB bersama. Hindari menyimpan perubahan dari beberapa pengguna pada waktu yang bersamaan.
- Foto pemain, logo, dan tanda tangan masih disimpan bersama data aplikasi. Untuk penggunaan dengan banyak foto, sebaiknya gunakan Supabase Storage.
- Aktifkan HTTPS, gunakan kata sandi yang kuat, batasi akun yang memiliki akses, dan lakukan backup database secara berkala.
- Karena data yang dikelola mencakup informasi anak, mintalah persetujuan orang tua atau wali dan jangan membagikan data kepada pihak yang tidak berkepentingan.
