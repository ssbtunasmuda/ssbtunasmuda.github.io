# SIM-SSB Tunas Muda Tunjungseto

SIM-SSB Tunas Muda dibuat untuk membantu pengurus dan pelatih mengelola kegiatan sekolah sepak bola dalam satu aplikasi. Mulai dari data pemain, absensi latihan, penilaian perkembangan, rekomendasi, keuangan, sampai rapor pemain.

## Cara menjalankan aplikasi

1. Ekstrak seluruh isi folder.
2. Buka folder aplikasi melalui Visual Studio Code.
3. Jalankan `index.html` menggunakan ekstensi Live Server.
4. Aplikasi akan terbuka di browser.

Untuk versi yang menggunakan database online, ikuti langkah pada file `PANDUAN-ONLINE.md`.

## Fitur yang tersedia

- Dashboard ringkasan kegiatan SSB.
- Data pemain dan informasi orang tua atau wali.
- Pengelolaan kelompok pemain.
- Import data pemain dari Excel.
- Absensi setiap sesi latihan.
- Penilaian dan pemantauan perkembangan pemain.
- Statistik pemain berdasarkan hasil penilaian.
- Rekomendasi perkembangan bulanan.
- Pencatatan pemasukan, pengeluaran, dan tagihan.
- Cetak kartu pemain, kwitansi, laporan, dan rapor.
- Pengaturan identitas SSB, logo, serta tanda tangan ketua.
- Ekspor data sebagai cadangan.

## Database dan penyimpanan

- `schema.sql` berisi rancangan tabel MySQL.
- `supabase-setup.sql` digunakan untuk menyiapkan database Supabase.
- `supabase-config.js` berisi alamat proyek dan kunci publik Supabase.

Pastikan konfigurasi database sudah benar sebelum aplikasi digunakan secara online.

## Mengimpor pemain dari Excel

1. Buka menu **Data Pemain**.
2. Pilih **Unduh Template Excel**.
3. Isi data pemain pada sheet `Data Pemain`.
4. Pastikan kolom Nama dan Kelompok sudah diisi.
5. Kembali ke aplikasi, lalu pilih **Import Excel**.

Nomor induk boleh dikosongkan karena aplikasi dapat membuatkannya. Data dengan nomor induk yang sudah terdaftar akan dilewati.

## Profil dan kartu pemain

Pilih nama pemain pada tabel untuk membuka profil lengkap. Informasi yang dapat dikelola meliputi tempat dan tanggal lahir, sekolah atau kelas, tinggi dan berat badan, posisi, kaki terkuat, data wali, nomor WhatsApp, alamat, status, dan foto.

Kartu pemain dapat dicetak dari tombol **Kartu** pada setiap baris atau melalui **Cetak Kartu Aktif**. Ukuran kartu mengikuti standar ID-1/ATM, yaitu 85,60 × 53,98 mm. Saat mencetak, gunakan skala 100% dan nonaktifkan header serta footer browser.

## Absensi dan penilaian

Pada setiap sesi latihan, status pemain dapat diatur menjadi Hadir, Izin, Sakit, atau Alpa. Periksa kembali daftar kehadiran sebelum menyimpan.

Penilaian perkembangan mencakup aspek fisik, teknik, pemahaman permainan, serta mental dan sikap. Hasil screening dapat disimpan sebagai riwayat agar pelatih bisa melihat perubahan kemampuan pemain dari waktu ke waktu.

Penilaian OVR di aplikasi merupakan alat bantu pemantauan internal SSB, bukan rating resmi FIFA atau penilaian bakat profesional.

## Keuangan dan laporan

Menu Keuangan digunakan untuk mencatat pemasukan dan pengeluaran, mengelola tagihan pemain, serta mencetak kwitansi atau bukti pengeluaran. Jenis biaya dan nominal SPP dapat disesuaikan melalui aplikasi.

Laporan laba rugi dihitung berdasarkan transaksi kas yang sudah dicatat pada periode yang dipilih. Tagihan yang belum dibayar belum dihitung sebagai pemasukan.

## Hal yang perlu diperhatikan

Sebelum digunakan untuk kegiatan sehari-hari, lakukan pengujian dan ekspor cadangan data secara berkala. Data pemain merupakan informasi pribadi, terutama karena sebagian pemain masih anak-anak. Batasi akses hanya kepada pengurus yang berkepentingan dan mintalah persetujuan orang tua atau wali sebelum menyimpan data pribadi maupun foto pemain.


## Fitur akuntansi (pembaruan)
Menu Keuangan kini menyediakan Jurnal Umum berpasangan (debit/kredit), daftar rekening standar, buku besar per rekening, dan neraca saldo. Data jurnal disimpan bersama data aplikasi pada penyimpanan lokal/Supabase. Setiap jurnal yang dibuat wajib memiliki nominal debit dan kredit yang sama. Jurnal umum merupakan modul pencatatan terpisah dari transaksi kas lama; migrasi otomatis transaksi lama ke jurnal tidak dilakukan agar akun lawan tidak ditebak.
