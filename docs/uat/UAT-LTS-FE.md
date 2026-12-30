# UAT Liga Top Skor — Aplikasi PWA Siswa & Pelatih (lts-fe)

| Item | Isi |
|---|---|
| Aplikasi | lts-fe (Next.js PWA): aplikasi siswa dan pelatih/official SSB |
| Lingkungan uji | PWA staging `________` (API: `https://dev-liga-topskor.jubelse.com`) |
| Branch / versi | `dev` (isi hash commit yang diuji: `________`) |
| Dokumen pasangan | `lts-be/docs/uat/UAT-LTS-BE.md` (dashboard dan halaman publik) |
| Penguji (QA) | `________` |
| Periode uji | `____ s.d. ____` |

---

## 1. Tujuan dan ruang lingkup

Dokumen ini memandu QA menguji aplikasi PWA dari sisi pengguna akhir: **siswa** (`/siswa/...`) dan **pelatih/official** (`/pelatih/...`). Data yang tampil di PWA berasal dari dashboard SSB (lts-be), jadi beberapa kasus perlu dijalankan bersama penguji dashboard.

**Termasuk:** instalasi PWA, login dan sesi, semua menu siswa, semua menu pelatih/official, tampilan saat langganan SSB terkunci, push notification, dan perilaku di perangkat nyata.

**Tidak termasuk:**

- Peran Orang Tua: belum ada halamannya di PWA.
- Login passkey: komponennya ada tetapi belum dipasang di layar mana pun.
- Pembayaran BTN Virtual Account (integrasi ditunda). Pembayaran tagihan dan merchandise memakai QRIS + unggah bukti.

---

## 2. Cara menjalankan UAT

1. **Selesaikan dulu prasyarat di bagian 4** (data dari dashboard). Tanpa data itu banyak layar akan kosong dan kasus menjadi `BLOCKED`.
2. Jalankan tahap berurutan dari Tahap 0. Tahap Siswa (2) dan Pelatih (3) boleh dikerjakan dua penguji bersamaan, tetapi kasus bertanda **[↔]** saling bergantung (misalnya siswa mengajukan izin, pelatih menyetujui).
3. Isi kolom **Status**: `PASS`, `FAIL` (wajib laporan bug), `BLOCKED` (prasyarat gagal), atau `N/A`.
4. Simpan bukti untuk setiap `FAIL` dan setiap kasus ⭐ (kritis). Untuk bug di HP, sertakan merek/tipe HP, versi OS, dan browser.
5. Kasus bertanda **[BE]** diperiksa hasilnya di dashboard (lts-be).

### Perangkat uji minimum

| Kode | Perangkat | Browser | Wajib untuk |
|---|---|---|---|
| `AND` | HP Android (layar ±6") | Chrome terbaru, aplikasi terpasang (Add to Home Screen) | Semua tahap |
| `IOS` | iPhone | Safari, aplikasi terpasang | Tahap 0, 1, kamera/GPS, push |
| `DSK` | Laptop | Chrome, mode perangkat 390 px | Pengecekan cepat dan tangkapan layar |

### Format laporan bug

| Kolom | Isi |
|---|---|
| ID kasus | Contoh `FE-SPP-05` |
| Judul | Ringkas, contoh: "Bukti QRIS gagal terunggah di Safari" |
| Perangkat | Tipe HP, OS, browser, terpasang atau tidak |
| Langkah | Langkah persis sampai bug muncul |
| Hasil aktual / harapan | Apa yang terjadi dan apa yang seharusnya |
| Severity | `Critical` (tidak bisa login/bayar, data salah), `Major` (fitur utama gagal), `Minor` (tampilan/teks), `Trivial` |
| Bukti | Tangkapan layar atau rekaman, jam kejadian |

---

## 3. Akun uji

Minta tim developer menyiapkan akun berikut. **Jangan menulis kata sandi di dokumen ini.**

| Kode | Peran | Dibuat di dashboard | Catatan |
|---|---|---|---|
| `SIS-1` | Siswa SSB-A, anggota tim, punya tagihan | Data Siswa (UAT BE: BE-SSB-06) | Pengguna utama tahap siswa |
| `SIS-2` | Siswa SSB-A lain, tim yang sama | Data Siswa | Untuk uji daftar teman tim dan isolasi data |
| `PEL-1` | Pelatih SSB-A, ditugaskan ke tim `SIS-1` | Data Official & Pelatih + penugasan tim (BE-SSB-04/05) | Pengguna utama tahap pelatih |
| `OFC-1` | Official/pegawai SSB-A dengan peran kustom | Data Official & Pelatih + Peran & Izin | Uji menu official |
| `SIS-B` | Siswa SSB-B | Data Siswa SSB-B | Uji isolasi antar SSB |
| `EMAIL` | Kotak masuk email `SIS-1` yang bisa dibuka QA | — | Lupa kata sandi |

> Email dikirim lewat layanan berkuota sekitar 100 email per hari. Hemat percobaan kirim ulang kode.

---

## 4. Prasyarat data (dikerjakan di dashboard lts-be)

| No | Data yang harus ada | Disiapkan oleh | Rujukan UAT BE |
|---|---|---|---|
| P1 | SSB-A berlangganan aktif dengan **semua modul** dalam paket | Platform | Tahap 3 |
| P2 | `SIS-1`, `SIS-2`, `PEL-1`, `OFC-1` aktif dan bisa login | Admin SSB | BE-SSB-04, BE-SSB-06 |
| P3 | Tim berisi `SIS-1` dan `SIS-2`, dengan `PEL-1` sebagai pelatih | Admin SSB | BE-SSB-05, BE-SSB-07 |
| P4 | Minimal 1 sesi latihan **hari ini** dan 1 sesi minggu depan untuk tim itu, ada materi latihannya | Admin SSB | BE-LAT-02, BE-LAT-05 |
| P5 | 2 tagihan belum lunas untuk `SIS-1` (satu untuk bayar penuh, satu untuk bayar sebagian) | Admin SSB | BE-KEU-05 |
| P6 | QRIS Platform aktif (tagihan) dan QRIS Marketplace aktif (toko) | Platform / Admin SSB | BE-PLT-05, BE-TOK-03 |
| P7 | Produk toko: 1 Jersey dengan beberapa ukuran, 1 Sepatu, 1 Merchandise All Size, stok cukup | Admin SSB | BE-TOK-01, BE-TOK-02 |
| P8 | 1 pengumuman, 1 banner beranda, 1 notifikasi untuk siswa dan pelatih | Admin SSB | BE-KON-01 s.d. 03 |
| P9 | 1 rapor dan 1 prestasi/turnamen untuk `SIS-1` | Admin SSB | BE-RAP-02, BE-RAP-03 |
| P10 | Kontak admin SSB (nomor WhatsApp) dan profil SSB terisi | Admin SSB | BE-SSB-01, BE-KON-04 |
| P11 | Penguji dashboard siap memverifikasi bukti bayar di Platform | Platform | BE-KEU-07 |

---

## Tahap 0 — Instalasi dan cangkang PWA

| ID | Skenario | Langkah | Hasil yang diharapkan | Status |
|---|---|---|---|---|
| FE-PWA-01 ⭐ | Buka aplikasi | Buka URL PWA di Chrome Android | Halaman sambutan/login tampil cepat tanpa error | |
| FE-PWA-02 ⭐ | Ajakan pasang | Buka di browser yang belum memasang PWA | Muncul lembar bawah ajakan pasang; bisa ditutup dengan digeser ke bawah | |
| FE-PWA-03 ⭐ | Pasang ke layar utama | Pasang lewat lembar ajakan (Android) atau Bagikan → Tambahkan ke Layar Utama (iOS) | Ikon Liga Top Skor muncul; aplikasi terbuka layar penuh tanpa bilah alamat; ajakan pasang tidak muncul lagi | |
| FE-PWA-04 | Halaman offline | Matikan internet, buka halaman yang belum pernah dibuka | Halaman offline yang rapi tampil, bukan halaman error browser | |
| FE-PWA-05 | Kembali online | Nyalakan internet lagi, muat ulang | Aplikasi normal kembali | |
| FE-PWA-06 | Tarik untuk memuat ulang | Di beranda, tarik layar ke bawah | Muncul petunjuk tarik; data dimuat ulang | |
| FE-PWA-07 | Area aman layar | Buka di iPhone berponi/dynamic island dan Android bergaris navigasi | Header dan dock bawah tidak tertutup poni atau garis navigasi; keyboard tidak menutupi isian | |

---

## Tahap 1 — Login, lupa kata sandi, dan sesi

| ID | Skenario | Langkah | Hasil yang diharapkan | Status |
|---|---|---|---|---|
| FE-AUTH-01 ⭐ | Login siswa | Masuk dengan `SIS-1` (username, email, atau NISN + kata sandi) | Masuk ke beranda siswa `/siswa/dashboard` | |
| FE-AUTH-02 | Login dengan NISN dan email | Ulangi login memakai NISN, lalu email | Keduanya berhasil | |
| FE-AUTH-03 ⭐ | Login pelatih | Masuk dengan `PEL-1` | Masuk ke beranda pelatih `/pelatih/dashboard` | |
| FE-AUTH-04 | Login official | Masuk dengan `OFC-1` | Masuk ke area `/pelatih` dengan menu yang sesuai official | |
| FE-AUTH-05 | Validasi isian | Kirim form kosong, lalu kata sandi salah | Pesan per isian untuk form kosong; pesan gagal login yang jelas untuk sandi salah | |
| FE-AUTH-06 | Lihat kata sandi | Ketuk ikon mata | Kata sandi tampil/tersembunyi bergantian | |
| FE-AUTH-07 ⭐ | Lupa kata sandi (3 langkah) | Ketuk lupa kata sandi → isi email `EMAIL` → isi kode 6 digit dari email → buat sandi baru | Kode diisi di 6 kotak (paste/autofill mengisi semua); sandi baru bisa dipakai login | |
| FE-AUTH-08 | Email lupa sandi bertahan | Di alur lupa sandi kembali ke login lalu masuk lagi ke lupa sandi | Email yang tadi diisi masih ada | |
| FE-AUTH-09 | Kode salah / kirim ulang | Isi kode salah; lalu tunggu dan kirim ulang kode | Pesan kode salah; kirim ulang hanya aktif setelah jeda | |
| FE-AUTH-10 ⭐ | Halaman terlindungi | Dalam keadaan logout, buka langsung `/siswa/dashboard` atau `/pelatih/jadwal` | Diarahkan ke halaman login | |
| FE-AUTH-11 ⭐ | Peran salah | Login sebagai `SIS-1`, ketik langsung `/pelatih/dashboard`, `/pelatih/izin`, `/pelatih/kelas` | Tidak ada data pelatih yang tampil dan aksi pelatih (setujui izin, ubah absensi) ditolak server. Catat juga apakah halaman pelatih tetap terbuka: saat ini PWA belum mengalihkan berdasarkan peran, jadi laporkan sebagai temuan `Minor` bila tampilannya membingungkan | |
| FE-AUTH-12 ⭐ | Siswa diam terlalu lama | Login sebagai siswa, diamkan layar tanpa sentuhan ±1 menit | Muncul peringatan hitung mundur 20 detik; jika dibiarkan, siswa keluar otomatis; jika layar disentuh, sesi berlanjut | |
| FE-AUTH-13 | Pelatih tidak kena keluar otomatis | Login sebagai pelatih, diamkan beberapa menit | Tidak keluar otomatis | |
| FE-AUTH-14 ⭐ | Sesi siswa saat aplikasi ditutup | Login siswa, tutup aplikasi. (a) Buka lagi sebelum 5 menit. (b) Ulangi, buka lagi setelah lebih dari 5 menit | (a) Masih login. (b) Harus login ulang | |
| FE-AUTH-15 | Sesi pelatih bertahan | Login pelatih, tutup aplikasi lebih dari 5 menit, buka lagi | Masih login | |
| FE-AUTH-16 | Sesi dicabut | Nonaktifkan akun `SIS-2` di dashboard saat sedang login di PWA, lalu buka menu lain | Diarahkan ke login dengan pesan yang jelas | |
| FE-AUTH-17 ⭐ | Logout | Akun → Keluar | Kembali ke login; tombol kembali browser tidak membuka data akun | |

---

## Tahap 2 — Aplikasi Siswa

**Login:** `SIS-1`, kecuali disebut lain.

### 2A. Beranda dan notifikasi

| ID | Skenario | Langkah | Hasil yang diharapkan | Status |
|---|---|---|---|---|
| FE-SIS-01 ⭐ | Beranda | Buka beranda | Nama siswa, banner, pengumuman, dan menu (Absensi, Izin, SPP, Turnamen, Raport, Kelas, Merchandise, Lainnya) tampil | |
| FE-SIS-02 | Banner | Ketuk banner | Detail banner terbuka (`/siswa/banner/{id}`) | |
| FE-SIS-03 | Pengumuman | Geser carousel pengumuman, ketuk satu | Detail pengumuman sesuai isi dashboard | |
| FE-SIS-04 | Dock bawah | Ketuk Beranda, Jadwal, Notif, Akun | Pindah halaman sesuai; tab aktif ditandai. Dock hanya tampil di Beranda dan Lainnya | |
| FE-NTF-01 ⭐ | Izin push | Buka Notifikasi, izinkan notifikasi saat diminta | Banner izin push tampil; setelah diizinkan, perangkat terdaftar | |
| FE-NTF-02 ⭐ [BE] | Terima push | Admin SSB mengirim notifikasi (BE-KON-02) saat aplikasi ditutup dan saat terbuka | Push muncul di HP di kedua kondisi; ketuk push membuka aplikasi | |
| FE-NTF-03 | Kotak notifikasi | Buka Notif | Notifikasi baru di atas; badge jumlah belum dibaca di dock benar | |
| FE-NTF-04 | Tandai dibaca | Buka satu notifikasi | Status menjadi dibaca; badge berkurang | |
| FE-NTF-05 | Matikan push | Matikan sakelar notifikasi push | Push tidak lagi diterima | |

### 2B. Jadwal, absensi, dan izin

| ID | Skenario | Langkah | Hasil yang diharapkan | Status |
|---|---|---|---|---|
| FE-JDW-01 ⭐ | Jadwal latihan | Buka Jadwal | Sesi hari ini dan mendatang tampil sesuai dashboard (tanggal, jam, lokasi, pelatih) | |
| FE-JDW-02 | Materi sesi | Buka detail sesi | Materi latihan dari dashboard tampil | |
| FE-ABS-01 ⭐ [↔] | Absen dengan scan QR | Pelatih menampilkan QR sesi; siswa: Absensi → Scan QR → arahkan kamera | Izin kamera diminta; setelah scan, kehadiran tercatat dan siswa diarahkan ke jadwal | |
| FE-ABS-02 ⭐ | Absen dengan wajah + lokasi | Pilih absen wajah: izinkan kamera dan lokasi, ambil selfie | Kehadiran tercatat dengan foto dan lokasi | |
| FE-ABS-03 | Tolak izin kamera/lokasi | Tolak izin kamera atau lokasi | Pesan menjelaskan cara mengizinkan; aplikasi tidak macet | |
| FE-ABS-04 | QR salah/kedaluwarsa | Scan QR sesi lain atau QR yang sudah ditutup | Ditolak dengan pesan jelas; tidak tercatat dobel | |
| FE-ABS-05 [BE] | Riwayat absensi | Buka Absensi | Riwayat dan ringkasan kehadiran sesuai data di Absensi Siswa dashboard | |
| FE-IZN-01 ⭐ [↔] | Ajukan izin | Izin → ajukan izin sakit/keperluan, pilih tanggal, lampirkan dokumen | Izin terkirim berstatus menunggu; tampil di PWA pelatih dan dashboard | |
| FE-IZN-02 | Validasi izin | Ajukan tanpa alasan atau tanggal | Ditolak dengan pesan per isian | |
| FE-IZN-03 [↔] | Status izin | Setelah pelatih menyetujui/menolak (FE-PIZ-03) | Status izin siswa berubah sesuai keputusan | |

### 2C. SPP / pembayaran tagihan

| ID | Skenario | Langkah | Hasil yang diharapkan | Status |
|---|---|---|---|---|
| FE-SPP-01 ⭐ | Daftar tagihan | Buka SPP | Ringkasan total tagihan dan daftar tagihan belum lunas sesuai dashboard | |
| FE-SPP-02 | Filter | Gunakan filter tagihan | Daftar menyesuaikan filter | |
| FE-SPP-03 | Detail tagihan | Ketuk tagihan | Rincian (nomor tagihan, nominal, jatuh tempo, sisa) tampil | |
| FE-SPP-04 ⭐ | Bayar QRIS penuh | Pilih tagihan → bayar QRIS → tampil QRIS + nominal → unggah foto bukti (JPG/PNG/WEBP) → kirim | Status menjadi menunggu verifikasi; tagihan tidak bisa dibayar dobel selama masih menunggu | |
| FE-SPP-05 ⭐ [BE] | Disetujui | Platform menyetujui bukti (BE-KEU-07) | Tagihan menjadi lunas; masuk ke riwayat pembayaran | |
| FE-SPP-06 | Bayar sebagian | Bayar sebagian tagihan kedua | Diterima; setelah disetujui, sisa tagihan benar | |
| FE-SPP-07 | Nominal melebihi sisa | Isi nominal lebih besar dari sisa tagihan | Ditolak dengan pesan yang jelas | |
| FE-SPP-08 [BE] | Ditolak | Platform menolak satu bukti | Siswa melihat status ditolak dan bisa mengirim bukti baru | |
| FE-SPP-09 ⭐ | Kwitansi | Buka tagihan lunas → lihat/unduh kwitansi | Kwitansi PDF terbuka dengan nomor `KW/...` dan rincian benar | |
| FE-SPP-10 | Riwayat pembayaran | Buka riwayat | Semua pembayaran tercatat dengan status dan tanggal | |
| FE-SPP-11 | Unggah gagal | Unggah file non-gambar atau terlalu besar | Ditolak dengan pesan yang jelas | |

### 2D. Merchandise

| ID | Skenario | Langkah | Hasil yang diharapkan | Status |
|---|---|---|---|---|
| FE-MRC-01 ⭐ | Katalog | Buka Merchandise | Produk, harga, dan foto tampil; bisa disaring per kategori | |
| FE-MRC-02 ⭐ | Pilih ukuran wajib | Buka Jersey (banyak ukuran) → tambah ke keranjang tanpa memilih ukuran | Tombol tetap aktif tetapi menampilkan "Pilih ukuran dulu"; produk tidak masuk keranjang | |
| FE-MRC-03 | Ukuran sesuai kategori | Buka Sepatu dan Jersey | Sepatu menampilkan EU 28–46, Jersey XS–XXXL; tidak tercampur | |
| FE-MRC-04 | Produk All Size | Buka produk Merchandise All Size | Tidak ada pilihan ukuran; langsung bisa ditambahkan | |
| FE-MRC-05 | Favorit | Tandai favorit, buka Favorit | Produk tersimpan di Favorit; bisa dihapus | |
| FE-MRC-06 ⭐ | Keranjang | Tambah 2 produk, ubah jumlah, hapus 1 | Total harga benar; jumlah tidak bisa melebihi stok | |
| FE-MRC-07 ⭐ | Checkout QRIS | Checkout → tampil QRIS Marketplace → unggah bukti | Pesanan terbuat; tampil di Pesanan dengan status menunggu | |
| FE-MRC-08 [BE] | Status pesanan | Admin SSB memproses pesanan (BE-TOK-05) | Status pesanan di PWA ikut berubah | |

### 2E. Raport, turnamen, kelas, tim, cedera

| ID | Skenario | Langkah | Hasil yang diharapkan | Status |
|---|---|---|---|---|
| FE-RPT-01 ⭐ | Daftar raport | Buka Raport | Raport dari dashboard tampil | |
| FE-RPT-02 | Detail raport | Ketuk satu raport | Nilai dan catatan pelatih sesuai dashboard | |
| FE-TUR-01 | Turnamen/prestasi | Buka Turnamen, lalu buka satu detail | Riwayat turnamen dan prestasi siswa tampil sesuai data dashboard | |
| FE-KLS-01 | Kelas | Buka Kelas | Kelompok usia, tim, dan pelatih sesuai dashboard | |
| FE-KLS-02 | Teman tim | Kelas → Tim | Daftar teman satu tim tampil; tidak ada siswa dari tim lain atau SSB lain | |
| FE-CDR-01 ⭐ [↔] | Lapor cedera | Lainnya → Cidera → laporkan cedera (bagian tubuh, keterangan, foto) | Laporan terkirim; tampil di PWA pelatih | |
| FE-CDR-02 | Riwayat cedera | Buka riwayat dan detail | Status laporan dan rekomendasi pelatih tampil | |

### 2F. Lainnya dan akun

| ID | Skenario | Langkah | Hasil yang diharapkan | Status |
|---|---|---|---|---|
| FE-LNY-01 | Menu Lainnya | Buka Lainnya | Tim, Cidera, Chat Admin, Profil Akademi tampil | |
| FE-LNY-02 | Chat admin | Lainnya → Chat Admin → pilih kontak | Membuka WhatsApp ke nomor admin SSB yang benar | |
| FE-LNY-03 | Profil akademi | Lainnya → Profil Akademi | Profil SSB sesuai dashboard | |
| FE-AKN-01 ⭐ | Data pribadi | Akun | Data pribadi, wali, kontak, dan statistik sesuai dashboard | |
| FE-AKN-02 | Foto profil | Ganti foto profil | Foto baru tampil di akun dan beranda | |
| FE-AKN-03 | Data wali | Ubah data wali | Tersimpan; terlihat di dashboard (Data Siswa → Wali) | |
| FE-AKN-04 ⭐ | Unggah dokumen | Akun → Dokumen → unggah dokumen identitas/akta | Dokumen terunggah dan bisa dilihat ulang | |
| FE-AKN-05 ⭐ | Ganti bahasa | Akun → Bahasa → English, lalu kembali ke Indonesia | Seluruh teks menu berganti bahasa dan pilihan tersimpan setelah aplikasi dibuka ulang | |
| FE-SIS-05 ⭐ | Isolasi data | Login `SIS-B` (SSB-B) | Tidak ada data, tagihan, pengumuman, atau produk SSB-A | |

---

## Tahap 3 — Aplikasi Pelatih dan Official

**Login:** `PEL-1`, kecuali disebut lain.

| ID | Skenario | Langkah | Hasil yang diharapkan | Status |
|---|---|---|---|---|
| FE-PEL-01 ⭐ | Beranda pelatih | Buka beranda | Jadwal hari ini, aksi cepat (Absensi, Izin, Materi, Cidera), pengumuman tampil | |
| FE-PEL-02 | Dock bawah | Ketuk Beranda, Kelas, Jadwal, Akun | Pindah halaman sesuai | |
| FE-PAM-01 ⭐ | Absen masuk | Absen masuk → izinkan lokasi → buka kamera → ambil selfie | Absen masuk tercatat dengan jam, lokasi, foto | |
| FE-PAM-02 | Absen pulang | Lakukan absen pulang | Tercatat; jam kerja dihitung | |
| FE-PAM-03 | Absen dobel | Coba absen masuk lagi di hari yang sama | Ditolak atau diarahkan ke absen pulang | |
| FE-PAM-04 [BE] | Riwayat absen | Absen masuk → Riwayat | Riwayat sesuai dan tampil di dashboard (Absensi Coach / Official) | |
| FE-PJD-01 ⭐ | Jadwal sesi | Buka Jadwal | Sesi tim yang ditugaskan tampil | |
| FE-PJD-02 ⭐ [↔] | Buka absensi + QR | Pada sesi hari ini: buka absensi siswa, tampilkan QR | QR tampil dan bisa di-scan siswa (FE-ABS-01) | |
| FE-PJD-03 | Jadwal ulang / batal sesi | Jadwal ulang satu sesi, batalkan sesi lain | Perubahan tampil di jadwal siswa dan dashboard | |
| FE-PJD-04 | Selesaikan sesi | Tandai sesi selesai | Status sesi selesai; absensi tidak bisa diubah sembarangan | |
| FE-PAB-01 ⭐ | Absensi siswa per sesi | Absensi → pilih sesi → ubah status hadir/izin/sakit/alpa per siswa | Tersimpan; terlihat di PWA siswa dan dashboard | |
| FE-PAB-02 | Ringkasan absensi | Lihat ringkasan absensi per kelas | Angka sesuai data | |
| FE-PKL-01 | Kelas dan roster | Kelas → pilih kelas → Roster | Daftar siswa tim tampil; hanya tim yang ditugaskan | |
| FE-PMT-01 | Materi | Materi → pilih sesi/kelas | Materi latihan sesi tampil | |
| FE-PIZ-01 | Ajukan izin diri | Izin → ajukan izin sebagai pelatih dengan dokumen | Terkirim; tampil di dashboard (Daftar Izin Official & Pelatih) | |
| FE-PIZ-02 | Pratinjau dokumen izin | Buka izin siswa yang berlampiran | Dokumen bisa dilihat di dalam aplikasi | |
| FE-PIZ-03 ⭐ [↔] | Setujui/tolak izin siswa | Buka izin dari FE-IZN-01 → Setujui; izin lain → Tolak dengan alasan | Status berubah; siswa melihat hasilnya | |
| FE-PIZ-04 | Filter dan halaman | Gunakan filter status dan pindah halaman daftar izin | Daftar menyesuaikan | |
| FE-PCD-01 ⭐ [↔] | Tinjau cedera | Cidera → buka laporan dari FE-CDR-01 → beri rekomendasi / ubah status / setujui atau tolak | Tersimpan; siswa melihat rekomendasi dan status | |
| FE-PNT-01 | Notifikasi & pengumuman | Buka Notifikasi dan detail pengumuman | Sesuai dashboard; push diterima seperti FE-NTF-02 | |
| FE-PAK-01 | Akun pelatih | Akun: lihat profil, ganti foto, ganti bahasa, keluar | Semua berjalan | |
| FE-OFC-01 | Menu official | Login `OFC-1` | Menu dan aksi mengikuti izin peran kustomnya; aksi tanpa izin tidak tampil atau ditolak | |
| FE-PEL-03 | Isolasi tim | Pelatih mencoba membuka sesi/roster tim yang tidak ditugaskan lewat URL | Ditolak atau data kosong | |

---

## Tahap 4 — Langganan SSB terkunci dan modul paket

**Prasyarat:** minta penguji dashboard mengunci langganan SSB uji (BE-SUB-08), atau memakai paket tanpa modul tertentu.

| ID | Skenario | Langkah | Hasil yang diharapkan | Status |
|---|---|---|---|---|
| FE-LCK-01 ⭐ | Siswa saat terkunci | Login `SIS-1` saat SSB terkunci | Tampil beranda khusus terkunci. Siswa masih bisa melihat profil, notifikasi, dan **melihat serta membayar tagihan** | |
| FE-LCK-02 ⭐ | Pelatih saat terkunci | Login `PEL-1` saat SSB terkunci | Layar terkunci dengan maskot dan bantuan (kontak admin); menu lain tidak bisa dipakai | |
| FE-LCK-03 | Terbuka kembali | SSB membayar dan dibuka kembali, lalu tarik untuk memuat ulang | Menu normal kembali tanpa perlu login ulang | |
| FE-LCK-04 | Modul tidak ada di paket | SSB dengan paket tanpa modul Toko (misalnya) | Menu Merchandise tidak tersedia/terkunci; membuka URL langsung tidak menampilkan data | |

---

## Tahap 5 — Uji lintas perangkat, jaringan, dan tampilan

| ID | Skenario | Langkah | Hasil yang diharapkan | Status |
|---|---|---|---|---|
| FE-XDV-01 ⭐ | Android Chrome | Ulangi kasus ⭐ Tahap 1–3 di `AND` | Semua lulus | |
| FE-XDV-02 ⭐ | iPhone Safari | Ulangi FE-AUTH-01, FE-ABS-01/02, FE-SPP-04, FE-PAM-01, FE-NTF-02 di `IOS` | Kamera, lokasi, unggah file, dan push berjalan | |
| FE-XDV-03 | Layar kecil | Uji di lebar 360 px | Tidak ada teks terpotong atau tombol keluar layar | |
| FE-XDV-04 | Rotasi | Putar HP ke mode lanskap di beberapa layar | Tampilan tetap bisa dipakai | |
| FE-XDV-05 | Jaringan lambat | Chrome DevTools → Slow 3G; buka beranda, SPP, Merchandise | Ada tanda memuat (skeleton/spinner); tidak ada layar kosong permanen | |
| FE-XDV-06 | Putus saat kirim | Matikan internet tepat saat mengirim bukti bayar/izin | Pesan gagal yang jelas; data tidak terkirim dobel saat dicoba lagi | |
| FE-XDV-07 | Tombol kembali | Gunakan tombol kembali HP di beberapa layar dalam | Kembali ke layar sebelumnya dengan benar, tidak keluar aplikasi tiba-tiba | |
| FE-XDV-08 | Ketuk berkali-kali | Ketuk cepat tombol kirim beberapa kali | Hanya satu pengajuan yang terkirim | |
| FE-XDV-09 | Tampilan konsisten | Periksa warna, ikon, dan bahasa di semua layar | Konsisten; tidak ada teks campur Indonesia–Inggris saat bahasa Indonesia aktif | |

---

## 5. Ringkasan hasil

| Tahap | Jumlah kasus | PASS | FAIL | BLOCKED | N/A |
|---|---|---|---|---|---|
| 0 Instalasi & cangkang PWA | 7 | | | | |
| 1 Login & sesi | 17 | | | | |
| 2 Siswa | 54 | | | | |
| 3 Pelatih & official | 23 | | | | |
| 4 Langganan terkunci | 4 | | | | |
| 5 Lintas perangkat | 9 | | | | |
| **Total** | **114** | | | | |

**Kriteria lulus UAT:** semua kasus ⭐ `PASS` di Android dan iPhone, tidak ada bug `Critical` atau `Major` yang terbuka, dan bug `Minor` sudah dicatat dengan rencana perbaikan.

## 6. Persetujuan

| Peran | Nama | Keputusan (Lulus / Lulus bersyarat / Tidak lulus) | Tanggal | Tanda tangan |
|---|---|---|---|---|
| QA | | | | |
| Product owner | | | | |
| Developer | | | | |

---

## Lampiran A — Catatan data uji

| Data | Nilai | Dipakai di kasus |
|---|---|---|
| URL PWA staging | | Semua |
| Username/NISN `SIS-1` | | Tahap 1–2 |
| Akun `PEL-1` | | Tahap 3 |
| Nomor tagihan bayar penuh / sebagian | | FE-SPP-04, FE-SPP-06 |
| Nomor pesanan merchandise | | FE-MRC-07 |
| Sesi latihan hari ini | | FE-ABS-01, FE-PJD-02 |
| Perangkat Android / iPhone (tipe, OS) | | Tahap 5 |
