# Kelompok 5 — CRC Express
## Komunikasi Data dan Jaringan Komputer (B)

CRC Express adalah website pembelajaran interaktif tentang **Cyclic Redundancy Check (CRC)**. Website ini menggabungkan simulasi 3D dengan sudut pandang orang pertama, penjelasan konsep, kalkulator pembagian XOR, serta kuis mandiri dan live.

**[Buka Website CRC Express](https://kelompok5crc.vercel.app/)**

CRC Express adalah website pembelajaran interaktif tentang **Cyclic Redundancy Check (CRC)**. Website ini menggabungkan simulasi 3D dengan sudut pandang orang pertama, penjelasan konsep, kalkulator pembagian XOR, serta kuis mandiri dan live.

**[Buka Website CRC Express](https://kelompok5crc.vercel.app/)**

## Anggota Kelompok

| No. | Nama | NRP |
| --- | --- | --- |
| 1 | Ndaru Satria Tama | 5027251124 |
| 2 | Elisabeth La Satta Sitorus | 5027251039 |
| 3 | Rheza Pramudita Adi Putra | 5027251090 |
| 4 | Helen Audya Yuniarini | 5027251069 |
| 5 | Aura Syahzanani Al Mustofa | 5027251123 |
| 6 | Khalifa Suryadinarta | 5027251104 |
| 7 | Achmad Rifqy Aqila | 5027251102 |

## Tujuan Pembelajaran

- Memahami fungsi CRC dalam mendeteksi kesalahan bit selama transmisi data.
- Memahami hubungan antara data asli, generator, label CRC, dan frame.
- Menelusuri pembagian XOR pada sisi pengirim dan penerima.
- Mengamati pengaruh perubahan bit terhadap sisa pemeriksaan.
- Memahami batas CRC: sisa nol tidak selalu menjamin data tidak berubah, dan CRC tidak memperbaiki kesalahan secara otomatis.

## Fitur Utama

| Fitur | Keterangan |
| --- | --- |
| Game terpandu | Mengikuti satu pengiriman melalui pembentukan CRC, transmisi frame, dan verifikasi CRC. |
| Eksperimen bebas | Mengubah data, label CRC, dan pola gangguan untuk membandingkan hasil pemeriksaan. |
| Penjelasan | Membahas konsep umum CRC terlebih dahulu, kemudian analoginya dengan pengiriman paket. |
| Kalkulator CRC | Menghitung label CRC atau memeriksa frame dengan langkah XOR lengkap ke bawah. |
| Kuis mandiri | Menguji pemahaman melalui beberapa jenis soal dengan penilaian otomatis. |
| Kuis live | Menyediakan sesi bersama, kode ruang, dan papan peringkat. |

## Game Terpandu

Pilih **Mulai terpandu** untuk mengikuti alur:

**Pembentukan CRC → Transmisi Frame → Verifikasi CRC**

1. Buat CRC dari data `110010` menggunakan generator `1101`. Label CRC `100` menghasilkan frame kirim `110010100`.
2. Kirim frame dan beri gangguan pada bit ke-6. Perubahan `0 → 1` menghasilkan frame tiba `110011100`, dengan label CRC tetap.
3. Bandingkan frame sebelum dan sesudah gangguan, lalu pilih prediksi hasil pemeriksaan. Kedua pilihan tetap menjalankan pemindaian.
4. Amati sisa pemeriksaan `101`. Karena sisanya bukan nol, kesalahan terdeteksi.
5. Jawab pertanyaan pemahaman, kemudian lanjutkan ke eksperimen bebas atau kuis.

Warna **biru** menunjukkan data, **emas** menunjukkan label CRC, dan **jingga bergaris** menunjukkan bit yang berubah. Tombol **Ulang dari awal** selalu tersedia, sedangkan **Lewati animasi** muncul saat animasi berjalan.

**Info kiriman** memuat generator, frame kirim, frame tiba, dan sisa CRC. Progres tersimpan di browser dengan pilihan melanjutkan atau memulai ulang saat halaman dimuat kembali. Animasi juga menyesuaikan preferensi pengurangan gerakan (*reduced motion*).

## Eksperimen Bebas

Pilih **Eksperimen bebas** untuk mencoba:

- Perubahan data asli dan label CRC dalam mode otomatis atau manual.
- Skenario **Normal**, **1 bit rusak**, **3 bit rusak**, dan **Pola generator**.
- Pengaturan gangguan pada bit tertentu.
- Pengujian ulang dan audit perbedaan frame.
- Penjelasan istilah melalui glosarium.

Progres eksperimen disimpan terpisah dari panduan.

## Kalkulator CRC dan Pembagian XOR

Tombol **Kalkulator CRC** tersedia di game terpandu dan eksperimen bebas. Data dan generator dapat diubah untuk mencoba perhitungan lain.

| Mode | Input | Proses |
| --- | --- | --- |
| Pengirim | Data asli 1–24 bit | Menambahkan nol sesuai derajat generator, menghitung CRC, lalu menyusun frame kirim. |
| Penerima | Frame 1–32 bit, dengan panjang minimal sama dengan generator | Membagi seluruh frame secara langsung tanpa menambahkan nol, lalu membaca sisa pemeriksaan. |

Generator harus terdiri dari **2–9 bit**, diawali dan diakhiri dengan `1`. Panjang label CRC adalah panjang generator dikurangi satu.

Melalui **Lihat hitungan XOR ke bawah**, setiap langkah menampilkan:

1. Blok bit yang sedang diproses.
2. Operand XOR yang sejajar dengan kolom aktif.
3. Garis operasi dan hasil XOR.
4. Penjelasan pergeseran blok ke kanan.
5. Sisa akhir pembagian.

Semua langkah ditampilkan, termasuk ketika bit awal blok bernilai `0`. Bagian **Penjelasan** juga memuat contoh lengkap pengirim dan penerima; perhitungan penerima mengikuti bit yang diubah pada contoh interaktif.

Kalkulator menggunakan salinan input. Untuk mengubah kiriman dalam game, gunakan kontrol eksperimen. Input yang tidak valid akan diberi pesan, dan hasil lama disembunyikan saat input berubah hingga dihitung kembali.

> **Model perhitungan:** pembagian polinomial modulo-2, MSB-first, register awal nol, tanpa refleksi bit dan XOR akhir.

## Kuis

### Kuis Mandiri

Kuis memuat pilihan ganda, benar/salah, isian bit, urutan langkah, dan identifikasi bit. Materinya mencakup konsep umum CRC, perhitungan pendek, interpretasi sisa, serta batas deteksi. Jawaban dinilai otomatis saat lengkap.

### Kuis Live

1. Buka **Kuis → Kuis live → Buat ruang kuis** pada website yang telah di-deploy ke Vercel.
2. Bagikan kode sesi enam karakter atau tautan undangan.
3. Peserta bergabung menggunakan nama panggilan.
4. Host memulai kuis dan memajukan soal.
5. Pantau hasil melalui papan peringkat yang diperbarui berkala.

Setiap jawaban benar mendapat **100 poin**. Satu sesi mendukung hingga **40 peserta**, dengan masa berlaku kode sesi **90 menit**.

## Menjalankan Secara Lokal

Jalankan perintah berikut dari folder proyek yang berisi `dist` dan `package.json`:

```sh
python -m http.server 8000 --directory dist
```

Buka **http://localhost:8000** untuk memainkan simulasi, membaca penjelasan, memakai kalkulator CRC, dan mencoba kuis mandiri.

Server statis Python tidak menjalankan endpoint kuis live. Gunakan deployment Vercel untuk fitur tersebut.

## Deployment Vercel

Vercel menyajikan halaman dari folder `dist` dan menjalankan endpoint kuis live pada `api/live.mjs`.

Untuk menyiapkan kuis live pada proyek Vercel lain:

1. Hubungkan **Private Vercel Blob** ke proyek.
2. Pastikan variabel lingkungan server `BLOB_READ_WRITE_TOKEN` tersedia.
3. Deploy proyek dengan konfigurasi pada `vercel.json`.

Simpan token sebagai variabel lingkungan server, bukan di kode frontend atau repository.

## Pengujian

Dengan Node.js dan npm tersedia, jalankan dari folder proyek:

```sh
npm test
```

Pengujian mencakup perhitungan CRC, perubahan bit, pola kesalahan yang lolos deteksi, alur simulasi, pemulihan progres, hasil audit, serta aturan kuis live. Pengujian kalkulator mencakup perbedaan mode pengirim dan penerima, validasi input, serta kesesuaian posisi operand dan hasil pada setiap langkah XOR.
