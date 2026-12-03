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

Penilaian OVR di aplikasi merupakan alat bantu pemantauan internal SSB, bukan rating resmi federasi sepak bola atau penilaian bakat profesional.

## Keuangan dan laporan

Menu Keuangan digunakan untuk mencatat pemasukan dan pengeluaran, mengelola tagihan pemain, serta mencetak kwitansi atau bukti pengeluaran. Jenis biaya dan nominal SPP dapat disesuaikan melalui aplikasi.

Laporan laba rugi dihitung berdasarkan transaksi kas yang sudah dicatat pada periode yang dipilih. Tagihan yang belum dibayar belum dihitung sebagai pemasukan.

## Hal yang perlu diperhatikan

Sebelum digunakan untuk kegiatan sehari-hari, lakukan pengujian dan ekspor cadangan data secara berkala. Data pemain merupakan informasi pribadi, terutama karena sebagian pemain masih anak-anak. Batasi akses hanya kepada pengurus yang berkepentingan dan mintalah persetujuan orang tua atau wali sebelum menyimpan data pribadi maupun foto pemain.


## Fitur akuntansi (pembaruan)
Menu Keuangan menyediakan Jurnal Umum berpasangan (debit/kredit), daftar rekening standar, buku besar per rekening, dan neraca saldo. Setiap transaksi kas dan pembayaran tagihan otomatis membentuk jurnal berpasangan sehingga neraca saldo dan buku besar langsung diperbarui. Transaksi lama yang belum memiliki jurnal akan dimigrasikan satu kali saat aplikasi dibuka. Kategori transaksi dipetakan ke rekening pendapatan/beban standar; periksa kembali akun lawan untuk transaksi khusus. Penghapusan transaksi juga menghapus jurnal otomatis yang terkait. Jurnal manual tetap dapat dicatat terpisah.


Pembaruan kategori dan jurnal: kategori transaksi dapat ditambah langsung dari formulir pencatatan dan tersimpan untuk pemakaian berikutnya. Kategori Lain-lain otomatis dipetakan ke Pendapatan Lain-lain untuk pemasukan atau Beban Operasional untuk pengeluaran. Jurnal umum menampilkan nominal debit dan kredit secara terpisah dengan nilai seimbang. Saat aplikasi dibuka, jurnal otomatis dibangun ulang dari transaksi sumber; jurnal manual tetap dipertahankan.


Perbaikan sinkronisasi jurnal: setelah data Supabase dimuat, aplikasi membangun ulang jurnal otomatis dari seluruh transaksi yang tersimpan di cloud, lalu menyinkronkan hasilnya kembali. Ini memperbaiki kasus transaksi lama tidak muncul karena migrasi sebelumnya hanya berjalan sebelum data cloud dimuat. Kategori Saldo Awal diposting ke akun Ekuitas/Saldo Dana, bukan Pendapatan Lain-lain.

## Galeri foto publik tanpa login

Aplikasi menyediakan halaman publik terpisah di `galeri.html`. Pengunjung dapat melihat foto yang dipublikasikan tanpa akun, sedangkan pengelolaan dan pengunggahan tetap dilakukan dari Dashboard oleh pengurus yang login.

### Menyiapkan galeri publik di Supabase

1. Buka Supabase Dashboard proyek SIM-SSB, lalu masuk ke **SQL Editor**.
2. Buka file `public-gallery-setup.sql`, salin seluruh isinya, tempel ke **Supabase → SQL Editor → New query**, lalu klik **Run**. Pastikan proyek Supabase yang dibuka sama dengan URL pada `supabase-config.js`. Script ini membuat tabel `public.simssb_public_gallery`, mengatur RLS dan hak akses, lalu meminta PostgREST memuat ulang schema cache. Jangan hanya mengunggah file SQL ke GitHub/hosting; SQL harus dijalankan di SQL Editor Supabase.
3. Setelah SQL berhasil (status Success), tunggu sekitar 10–30 detik. Jika masih muncul pesan schema cache, jalankan `NOTIFY pgrst, 'reload schema';` di SQL Editor dan muat ulang aplikasi. Kemudian unggah seluruh file versi baru ke hosting pada folder yang sama, termasuk `galeri.html`.
4. Login ke aplikasi pengurus, buka Dashboard, lalu pada setiap foto centang **Tampilkan untuk publik**.
5. Bagikan alamat `https://alamat-hosting-anda/galeri.html` kepada orang tua dan masyarakat.

### Privasi foto

Foto tidak otomatis dipublikasikan. Pengurus harus mencentang pilihan publikasi untuk tiap foto. Foto yang tidak dicentang hanya tampil di area pengurus. Sebelum memublikasikan foto anak, pastikan persetujuan orang tua/wali sudah diperoleh. Jangan masukkan data pribadi, nomor telepon, alamat, atau informasi sensitif ke keterangan foto.

Halaman publik hanya membaca tabel `simssb_public_gallery` dengan kebijakan Row Level Security yang membatasi pengunjung tanpa login pada baris `is_public = true`. Data pemain, wali, absensi, rapor, dan keuangan tidak diberikan ke halaman publik.


## Pembaruan cache browser (v15)

Service Worker menggunakan strategi network-first untuk file aplikasi. Saat online, browser memeriksa versi terbaru dari hosting terlebih dahulu; cache hanya menjadi cadangan ketika offline. Permintaan ke Supabase dan CDN tidak disimpan dalam cache Service Worker. Saat tab kembali aktif, browser memeriksa pembaruan Service Worker tanpa memaksa reload agar data formulir tidak hilang.


## Pembaruan V17 — Penilaian perkembangan bulanan
- Penilaian pemain per bulan oleh Pelatih atau Pengurus.
- Empat aspek: teknik, fisik, taktik, serta sikap dan kedisiplinan (skala 1–5).
- Catatan perkembangan dan rekomendasi latihan.
- Riwayat bulanan, rata-rata per aspek, grafik perkembangan, dan cetak/simpan PDF melalui dialog cetak browser.
- Data penilaian disimpan pada state aplikasi yang sama dan mengikuti sinkronisasi Supabase Realtime yang sudah digunakan.
- Statistik pemain tetap dipertahankan; seluruh label dan keterangan bertema federasi dihapus.
- Ikon sidebar disederhanakan menjadi simbol klasik monokrom.


## Catatan perbaikan integrasi V18

Lihat `PERBAIKAN-INTEGRASI.md` untuk rincian integrasi ID pemain, statistik, rapor, Supabase, dan jaminan bahwa data keuangan tidak dimigrasikan atau dihapus.


## Pembaruan desain kartu, rapor, dan ranking posisi
- Kartu pemain diperbarui dengan proporsi foto portrait, area nama/posisi/kelompok, nomor induk, dan skor level ringkas. Foto mengikuti hasil crop dari editor foto pemain.
- Rapor menyertakan nilai Penilaian Progres bulanan (teknik, fisik, taktik, sikap & kedisiplinan), catatan perkembangan, hasil screening yang tersedia, serta Rekomendasi Bulanan pada rentang periode rapor.
- Ranking ditampilkan pada bagian bawah menu Data Pemain dan dikelompokkan berdasarkan posisi utama. Skor gabungan menggunakan Penilaian Progres 60% dan OVR screening 40%; jika salah satu sumber belum tersedia, sistem memakai nilai yang tersedia. Pemain tanpa penilaian ditandai belum dinilai.
- Ranking adalah alat bantu internal pelatih. Pemilihan pemain tetap mempertimbangkan kebutuhan taktik, kondisi, dan kehadiran.


### Menu Ranking Pemain (v6)
Ranking Pemain tersedia sebagai menu tersendiri di sidebar, terpisah dari Data Pemain. Daftar peringkat dikelompokkan menurut posisi utama dan menampilkan peringkat, skor level, OVR screening, progres terbaru, serta kategori perkembangan.

## Pembaruan V29 — Evaluasi pemain terintegrasi

Versi ini melengkapi delapan prioritas evaluasi: integrasi progres bulanan ke screening/statistik/rapor, rubrik per indikator, perbandingan screening, grafik tren OVR dan progres, pratinjau sebelum simpan, serta penyempurnaan formulir. Progres bulanan tetap terpisah dari OVR screening agar OVR tidak dihitung dari data yang tidak setara. Tidak ada reset data otomatis. Lihat `RIWAYAT-PERBAIKAN-SCREENING.md` untuk rincian.


## V30 — Integrasi penilaian pemain

V30 memperbaiki konsistensi sumber data screening dan progres bulanan pada Statistik Pemain serta Rapor. Rapor kini mengambil progres langsung dari data bulanan sesuai pemain dan periode, bukan mengandalkan snapshot lama. Screening atribut terstruktur menjadi sumber OVR; progres bulanan tetap berdiri sendiri dan tidak mengubah OVR. Data lama dan keuangan dipertahankan. Lihat `RIWAYAT-PERBAIKAN-SCREENING.md` untuk rincian perubahan dan pemeriksaan.
