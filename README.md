# SIM-SSB Tunas Muda Tunjungseto

Prototype awal aplikasi administrasi SSB berbasis HTML, CSS, JavaScript dan PWA.

## Menjalankan
1. Ekstrak folder.
2. Jalankan melalui web server lokal (disarankan VS Code Live Server).
3. Buka `index.html`.
4. Data demo disimpan pada `localStorage` browser.

## Modul prototype
- Dashboard
- Manajemen kelompok pemain (tambah/hapus kelompok secara dinamis)
- Pengaturan identitas SSB (nama, identitas tambahan, dan unggah logo)
- Data pemain dan wali
- Import pemain massal dari Excel (.xlsx/.xls) dengan template yang dapat diunduh
- Sesi latihan dan absensi
- Penilaian lima aspek
- Rekomendasi bulanan
- Buku kas
- Pembuatan rapor dan tautan WhatsApp
- Ekspor cadangan JSON

## Database
`schema.sql` adalah rancangan skema MySQL 8 untuk implementasi backend.

## Catatan penting
Versi ini adalah prototype frontend. Data belum tersinkronisasi antarperangkat dan belum menggunakan autentikasi server. Jangan gunakan untuk menyimpan data pribadi anak yang sebenarnya sebelum backend, login, kontrol akses, HTTPS, backup, dan perlindungan data diterapkan.
Fitur PDF menggunakan dialog cetak browser (Save as PDF). Pengiriman WhatsApp masih manual.

## Import pemain dari Excel
Pada menu Data Pemain, pilih **Unduh Template Excel**, isi data pada sheet `Data Pemain`, lalu pilih **Import Excel**. Kolom Nama dan Kelompok wajib diisi. No Induk boleh dikosongkan (akan dibuat otomatis); No Induk yang sudah terdaftar akan dilewati. Fitur membaca file Excel menggunakan SheetJS dari CDN sehingga koneksi internet diperlukan saat library belum tersimpan di cache browser.

## Pembaruan profil pemain dan keuangan
- Klik nama pemain pada tabel Data Pemain untuk membuka profil lengkap.
- Profil memuat nama, tempat/tanggal lahir, tinggi/berat badan, kaki terkuat, orang tua/wali, nomor WhatsApp, status, serta upload foto.
- Menu Keuangan menyediakan jenis biaya yang dapat diatur. SPP Bulanan dibuat dengan nilai awal Rp25.000 dan dapat diubah sesuai kesepakatan.
- Jenis biaya dapat menggunakan skema per bulan atau sekali bayar.
- Tagihan dapat dibuat untuk semua pemain aktif atau per kelompok, dilengkapi periode dan tanggal jatuh tempo.
- Tagihan dapat ditandai lunas dan direkap berdasarkan status.
- Data tetap tersimpan secara lokal pada browser yang digunakan. Foto disimpan sebagai data gambar di localStorage sehingga disarankan memakai foto berukuran maksimal 2 MB.

## Pembaruan kartu pemain dan dashboard
- Template Excel kini mengikuti kolom profil pemain: nomor induk, nama, kelompok, tempat/tanggal lahir, sekolah/kelas, wali, WhatsApp, alamat, posisi, tinggi/berat badan, kaki terkuat, dan status.
- Template memiliki sheet `Petunjuk`; kolom wajib adalah Nama dan Kelompok. Foto pemain dan logo diunggah melalui aplikasi, bukan melalui template Excel.
- Menu Data Pemain menyediakan tombol `Kartu` pada setiap baris dan `Cetak Kartu Aktif` untuk mencetak seluruh pemain aktif.
- Kartu dicetak pada ukuran ID-1/ATM 85,60 × 53,98 mm. Pada dialog cetak, gunakan skala 100% dan nonaktifkan header/footer browser. Hasil dapat dicetak pada kertas A4 lalu dipotong, atau dicetak ke printer kartu.
- Menu Pengaturan menyediakan unggah logo SSB, tanda tangan ketua SSB, dan nama ketua. Foto pemain diunggah melalui Profil Pemain.
- Dashboard diperbarui dengan panel sambutan, statistik, komposisi kelompok, monitoring aktivitas, dan akses cepat.
- Pembaruan tetap menggunakan penyimpanan lokal browser dan mempertahankan kunci data `simssb_v1`; lakukan ekspor cadangan sebelum mengganti folder aplikasi.


## Penyempurnaan absensi, laporan, dan tampilan klasik
- Absensi kini memakai pilihan status per pemain (Hadir, Izin, Sakit, Alpa), dengan tombol `Semua Hadir` dan `Semua Alpa` untuk mempercepat input. Pemain baru pada sesi akan terpilih Hadir secara default; periksa pemain yang tidak hadir sebelum menyimpan.
- Tabel sesi menampilkan rekap Hadir, Izin, Sakit, dan Alpa.
- Menu Penilaian Progres memiliki tombol `Cetak laporan progres` untuk memilih pemain dan rentang tanggal, lalu mencetak daftar nilai beserta tanda tangan ketua SSB.
- Tanda tangan ketua yang diunggah dari menu Pengaturan digunakan otomatis pada kartu pemain, laporan progres, dan rapor. Area tanda tangan pada kartu dan dokumen berada di sisi kanan.
- Dashboard dan komponen navigasi memakai gaya klasik dengan warna hijau akademi, aksen emas, garis ganda, dan ikon bergaya sederhana.
- Unggah tanda tangan menerima PNG/JPG/WEBP maksimal 2 MB. File disimpan di penyimpanan browser yang sedang digunakan. Versi ini belum memiliki server/cloud storage, sehingga tanda tangan tidak otomatis tersinkron ke perangkat lain.


## Pembaruan keuangan: kwitansi dan pengeluaran
- Menu Keuangan kini menyediakan pencatatan transaksi pemasukan maupun pengeluaran operasional dengan tanggal, kategori, nominal, keterangan, dan nama penyetor/penerima.
- Nomor bukti transaksi dibuat otomatis. Daftar buku kas dapat dicari dan difilter berdasarkan jenis transaksi.
- Setiap transaksi pemasukan memiliki tombol cetak kwitansi; transaksi pengeluaran memiliki tombol cetak bukti pengeluaran. Dokumen memuat identitas/logo SSB, nomor bukti, tanggal, uraian, nominal dan terbilang, serta area tanda tangan.
- Saat tagihan pemain ditandai lunas, sistem otomatis membuat transaksi pemasukan dan menyediakan cetak kwitansi dari daftar tagihan.
- Cetak menggunakan dialog browser; pilih printer atau Save as PDF. Format cetak bukti menggunakan A5.
- Data transaksi tersimpan pada localStorage browser yang sama. Ekspor cadangan data secara berkala.

## Statistik pemain ala FIFA dan screening triwulanan
- Menu **Statistik Pemain** menampilkan kartu pemain bergaya FIFA: foto, posisi, kelompok, Overall Rating (OVR) 1–100, kategori perkembangan, serta atribut per aspek.
- Form **Screening & Penilaian Progres** mengikuti FORM SCREENING PEMAIN SSB Tunas Muda: fisik (5 komponen), teknik (7), pemahaman permainan (5), mental dan sikap (6), serta screening khusus penjaga gawang (5 komponen opsional).
- Empat aspek utama wajib dinilai dengan skala 1–5. Rating OVR dihitung dari rata-rata seluruh 23 komponen utama lalu dikonversi ke skala 1–100. Rating kiper dihitung terpisah jika bagian kiper diisi.
- Screening pertama menjadi baseline. Lakukan screening ulang setiap 3 bulan; riwayat OVR dan nilai aspek disimpan sehingga pelatih dapat membandingkan perkembangan dari waktu ke waktu.
- Rapor 3 bulanan mengambil hasil screening terbaru di dalam rentang tanggal rapor dan menampilkan OVR, rata-rata aspek, rincian atribut, potensi, serta target pengembangan. Nilai screening versi lama tetap tersimpan sebagai arsip dan tidak dihapus.
- Rating FIFA di aplikasi adalah konversi internal untuk memudahkan pemantauan pembinaan, bukan rating resmi FIFA atau penilaian bakat profesional.


## Pembaruan laporan laba rugi
Laporan Keuangan kini menampilkan laporan laba rugi per periode, mengelompokkan pemasukan sebagai pendapatan dan pengeluaran sebagai beban berdasarkan kategori transaksi. Hasil akhir ditampilkan sebagai surplus (laba) atau defisit (rugi). Perhitungan menggunakan basis kas dari transaksi Masuk/Keluar yang tercatat; tagihan yang belum dibayar tidak diakui sebagai pendapatan. Laporan ikut tampil saat mencetak laporan keuangan.
