# Riwayat Perbaikan Screening & Penilaian

- Menghapus migrasi startup yang mengosongkan arsip screening, progres bulanan, rekomendasi, dan rapor. Data penilaian yang sudah ada kini dipertahankan.
- Menambahkan formulir Penilaian Progres Bulanan untuk fisik, teknik, taktik, mental, dan disiplin (skala 1–5), termasuk catatan, kelebihan, dan target latihan.
- Menghubungkan progres bulanan dengan profil Statistik Pemain, termasuk riwayat per bulan dan penggantian data duplikat untuk pemain/periode yang sama.
- Menambahkan progres bulanan ke dokumen rapor berdasarkan periode rapor.
- Menambahkan rubrik penjelasan skala 1–5 pada formulir screening.
- Menaikkan versi cache Service Worker ke v27 agar perangkat meminta aset aplikasi terbaru.

## Catatan integritas data

Perbaikan ini tidak mengubah tabel/konfigurasi Supabase, data pemain, absensi, transaksi, jurnal, tagihan, pengaturan, maupun struktur penyimpanan utama. `monthlyAssessments` disimpan di payload aplikasi yang sama seperti sebelumnya.

## V29 — Penyelesaian delapan prioritas evaluasi

1. Progres bulanan tetap tersimpan sebagai entitas terpisah, tampil pada Screening Teknis, Statistik Pemain, dan menjadi bagian snapshot rapor sesuai periode.
2. Statistik dan rapor memakai `playerId` kanonis serta menampilkan riwayat screening dan progres bulanan; daftar rapor menampilkan jumlah catatan progres yang disertakan.
3. Tidak ada reset atau penghapusan otomatis saat aplikasi dimulai. Data operasional dan keuangan tidak dimodifikasi oleh perubahan UI/penilaian ini.
4. Rubrik screening kini memiliki jangkar deskriptif khusus untuk setiap indikator (nilai 1, 3, dan 5; nilai 2 dan 4 berada di antara jangkar), tersedia melalui keterangan indikator.
5. Statistik pemain menampilkan perbandingan dua screening terakhir per OVR dan empat aspek.
6. Statistik pemain menampilkan grafik tren OVR dan grafik rata-rata progres bulanan bila tersedia minimal dua periode.
7. Form screening dan progres bulanan menampilkan pratinjau nilai sebelum penyimpanan.
8. Formulir menampilkan panduan indikator, status pratinjau, dan keterangan agar screening utama tidak tercampur dengan progres bulanan.

Pemeriksaan rilis: `node --check app.js`, `node --check sw.js`, dan `unzip -t` berhasil. Belum dilakukan uji langsung terhadap proyek Supabase produksi atau browser pengguna.
