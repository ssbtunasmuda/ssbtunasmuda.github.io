# Riwayat Perbaikan Screening & Penilaian

- Menghapus migrasi startup yang mengosongkan arsip screening, progres bulanan, rekomendasi, dan rapor. Data penilaian yang sudah ada kini dipertahankan.
- Menambahkan formulir Penilaian Progres Bulanan untuk fisik, teknik, taktik, mental, dan disiplin (skala 1–5), termasuk catatan, kelebihan, dan target latihan.
- Menghubungkan progres bulanan dengan profil Statistik Pemain, termasuk riwayat per bulan dan penggantian data duplikat untuk pemain/periode yang sama.
- Menambahkan progres bulanan ke dokumen rapor berdasarkan periode rapor.
- Menambahkan rubrik penjelasan skala 1–5 pada formulir screening.
- Menaikkan versi cache Service Worker ke v27 agar perangkat meminta aset aplikasi terbaru.

## Catatan integritas data

Perbaikan ini tidak mengubah tabel/konfigurasi Supabase, data pemain, absensi, transaksi, jurnal, tagihan, pengaturan, maupun struktur penyimpanan utama. `monthlyAssessments` disimpan di payload aplikasi yang sama seperti sebelumnya.
