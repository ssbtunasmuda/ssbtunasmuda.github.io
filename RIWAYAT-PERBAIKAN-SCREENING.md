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


## V30 — Perbaikan Prioritas 1: Integrasi penilaian pemain

Perbaikan ini menargetkan konsistensi alur screening teknis, progres bulanan, statistik pemain, dan rapor tanpa mengubah struktur database atau menghapus data lama.

1. **ID pemain konsisten.** Seluruh pencarian progres dan screening menggunakan `linkedPlayerId()` yang menormalkan `playerId`/`player` untuk kompatibilitas arsip lama.
2. **Screening terpilih konsisten.** Pemilihan screening memakai rentang tanggal rapor dan urutan tanggal terbaru; screening terstruktur diprioritaskan untuk perhitungan OVR. Arsip penilaian lama tetap dapat dibaca sebagai riwayat, tetapi tidak dipakai untuk membuat OVR posisi yang tidak didukung atribut lengkap.
3. **Progres bulanan menjadi sumber data langsung.** Statistik, jumlah catatan pada daftar rapor, dan PDF rapor membaca `monthlyAssessments` berdasarkan ID pemain serta rentang bulan rapor. Perubahan progres setelah rapor dibuat akan ikut terlihat saat rapor dibuka/diunduh ulang; snapshot lama tidak lagi menjadi sumber tampilan utama.
4. **Rata-rata progres tervalidasi.** Rata-rata bulanan dihitung hanya jika kelima aspek (fisik, teknik, taktik, mental, disiplin) valid pada skala 1–5. Nilai tidak lengkap tidak disamarkan menjadi rata-rata penuh atau nol pada grafik.
5. **Rapor menampilkan ringkasan progres periode.** PDF rapor memuat nilai per aspek, rata-rata bulanan yang valid, catatan, dan jumlah catatan terbaru dari sumber data yang sama.
6. **Grafik OVR dan progres dipisahkan.** Grafik OVR hanya memakai screening atribut terstruktur; grafik progres hanya memakai bulan dengan kelima nilai lengkap. Progres bulanan tidak mengubah OVR.
7. **Kompatibilitas data lama.** Catatan screening lama tetap bisa muncul di daftar/riwayat dan bagian rapor. Tidak ada migrasi destruktif, reset, atau perubahan pada data keuangan.
8. **Pembaruan cache.** Cache Service Worker dinaikkan ke `sim-ssb-cache-v30`; query versi `app.js` dan `sw.js` diperbarui agar browser mengambil aset terbaru.

### Pemeriksaan V30

- `node --check app.js` — lulus.
- `node --check sw.js` — lulus.
- Pemeriksaan konsistensi sumber progres pada statistik, daftar rapor, dan PDF — diperbarui ke helper yang sama.
- Pengujian login, RLS, Supabase Realtime, dan dua perangkat harus tetap dilakukan pada proyek Supabase aktif sebelum rilis produksi; tidak dapat dibuktikan hanya dari arsip ZIP.
