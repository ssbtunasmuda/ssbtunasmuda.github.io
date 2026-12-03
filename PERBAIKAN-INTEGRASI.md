# Catatan Perbaikan Integrasi SIM-SSB Tunas Muda

## Perubahan pada V18

1. **Tidak ada reset otomatis.** Startup tidak lagi menghapus pemain, penilaian, progres, rapor, pertandingan, maupun data lain. Migrasi reset pemain/progres sebelumnya dihapus.
2. **Keuangan dipertahankan apa adanya.** Startup tidak lagi membangun ulang atau menghapus jurnal yang ditautkan ke transaksi. Data transaksi, tagihan, akun, jurnal, dan kategori keuangan tidak disentuh oleh perbaikan integrasi ini.
3. **ID pemain distandardisasi.** Catatan penilaian screening, penilaian progres bulanan, dan rapor menggunakan `playerId` sebagai identitas kanonis, dengan `player` tetap dipertahankan untuk kompatibilitas data lama.
4. **Statistik membaca penilaian berdasarkan ID pemain.** Screening terakhir, OVR, atribut, radar screening, dan riwayat screening terhubung ke pemain yang sama.
5. **Penilaian progres bulanan tampil di Statistik Pemain.** Riwayat 4 aspek (teknik, fisik, taktik, sikap/kedisiplinan) dan radar progres terbaru ditampilkan pada halaman statistik.
6. **Rapor memakai sumber penilaian yang sama.** Rapor menyimpan snapshot penilaian progres bulanan dalam rentang periode, serta tetap menggunakan screening rinci untuk OVR dan atribut. Laporan progres juga menampilkan kedua alur penilaian.
7. **Perubahan posisi menghitung ulang OVR saat ini.** Statistik menghitung OVR screening dengan bobot posisi terbaru pada biodata. Rapor menyimpan posisi pada saat rapor dibuat agar nilai historis tidak berubah.
8. **Supabase tetap menjadi penyimpanan bersama.** Seluruh objek database aplikasi tetap disimpan sebagai payload JSONB pada `simssb_app_state`, dengan Realtime untuk pembaruan antar-perangkat, termasuk beberapa perangkat yang login memakai akun Supabase sama (penanda `updated_client` membedakan tab/perangkat pengirim). Penulisan cloud diantrikan dan payload disalin saat disimpan agar perubahan berurutan tidak saling menimpa dalam satu browser. Cache aplikasi dinaikkan versinya agar kode baru dimuat.

## Batasan perhitungan yang disengaja

Penilaian progres bulanan hanya mengukur empat aspek umum. Data tersebut tidak cukup untuk mengisi 23 komponen screening terstruktur dan lima atribut kiper. Karena itu, penilaian bulanan disinkronkan dan ditampilkan pada Statistik Pemain serta Rapor, tetapi tidak dipaksakan menjadi atribut atau OVR palsu. OVR hanya berubah setelah screening rinci tersedia atau posisi utama pemain diubah.

## Aktivasi

- Unggah isi folder aplikasi hasil perbaikan ke hosting dengan struktur folder tetap.
- Pastikan `supabase-config.js` menunjuk ke proyek Supabase yang benar.
- Jika muncul error `Could not find the updated_client column`, jalankan `supabase-fix-updated-client.sql` di Supabase Dashboard > SQL Editor. Skrip menambahkan kolom hanya jika belum ada lalu meminta PostgREST memuat ulang schema cache. Alternatifnya, jalankan ulang `supabase-setup.sql`. Tidak ada payload atau data keuangan yang dihapus/diubah.
- Sebelum deploy, ekspor cadangan dari aplikasi aktif. Saat login, payload Supabase yang sudah ada menjadi sumber utama; jangan mengosongkan tabel Supabase untuk mencoba versi baru.
