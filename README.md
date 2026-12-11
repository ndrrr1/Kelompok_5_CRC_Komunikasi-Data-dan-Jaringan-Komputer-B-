# kelompok5CRC — CRC Express

[Simulasi 3D first-person untuk belajar Cyclic Redundancy Check. Halaman game membuka pilihan **Mulai terpandu** dan **Eksperimen bebas**.](https://kelompok5crc.vercel.app/)

## Panduan satu pengiriman

Pembentukan CRC → Transmisi Frame → Verifikasi CRC. Pemain mengikuti satu frame yang sama tanpa uji ulang atau audit wajib di tengah perjalanan:

1. Buat CRC dari data `110010`, menggunakan generator `1101`. Label `100` menghasilkan frame `110010100`.
2. Kirim frame, lalu beri gangguan pada bit 6. Perubahan `0 → 1` menghasilkan frame `110011100` dengan label tetap.
3. Bandingkan frame sebelum dan sesudah gangguan, lanjutkan ke penerima, lalu pilih prediksi. Kedua jawaban tetap menjalankan pemindaian.
4. Sisa `101` menunjukkan kesalahan terdeteksi. Hasil menjelaskan perbedaan deteksi dan koreksi; pertanyaan penutup memberi umpan balik langsung untuk setiap jawaban.
5. Setelah memahami dasar, masuk eksperimen bebas untuk mengubah data, label, pola gangguan, atau mencoba kasus lolos deteksi.

Warna biru menunjukkan data, emas menunjukkan label CRC, dan jingga bergaris menunjukkan bit berubah. Perhitungan XOR tersedia lewat **Lihat perhitungan XOR**. **Info kiriman** memuat generator, frame kirim, frame tiba dan sisa; nilai yang belum diketahui ditandai jelas. Reset tersedia setiap saat; animasi bisa dilewati dan menghormati reduced motion. Progres panduan disimpan terpisah dari eksperimen, dengan pilihan lanjutkan/mulai ulang setelah memuat ulang halaman.

## Eksperimen bebas

Fitur pengaturan data, label manual/otomatis, skenario Normal / 1 bit rusak / 3 bit rusak / Pola generator, uji ulang, audit perbedaan frame, glossary, dan hasil scan besar tetap tersedia. Eksperimen memiliki progres sendiri. Penjelasan dan kuis ada di tab masing-masing.

## Jalankan halaman secara lokal

```sh
python -m http.server 8000 --directory dist
```

Buka http://localhost:8000 untuk memainkan game, membaca penjelasan, dan mencoba kuis mandiri. Kuis berisi pilihan ganda, benar/salah, isian bit, urutan langkah, dan identifikasi bit. Soal menguji konsep umum CRC, perhitungan pendek, serta interpretasi sisa dan batas deteksi. Jawaban dinilai otomatis saat lengkap.

## Kuis live

Di deployment Vercel, buka **Kuis → Kuis live → Buat ruang kuis**. Bagikan kode sesi enam karakter atau tautan undangan. Peserta masuk dengan nama panggilan, lalu host memulai dan memajukan soal. Setiap jawaban benar mendapat 100 poin dan tiap sesi mendukung sampai 40 peserta. Papan peringkat diperbarui berkala. Kode sesi berlaku 90 menit.

Untuk menyiapkan backend pada proyek Vercel lain, hubungkan Private Vercel Blob ke proyek agar `BLOB_READ_WRITE_TOKEN` tersedia bagi `api/live.mjs`. Vercel menyajikan `dist` dan menjalankan endpoint kuis. Simpan token di variabel lingkungan server. Berkas ZIP berisi sumber aplikasi dan pengujian.

## Pengujian

```sh
npm test
```

Tes mencakup perhitungan CRC, perubahan bit, pola error yang lolos, urutan tiga area gudang dan hasil audit, dan aturan kuis live termasuk penilaian, hak host, jawaban ganda, peringkat, serta kedaluwarsa.

Tes panduan mencakup progres tiga tahap, jawaban benar/salah, pembatasan aksi per tahap, reset/skip, pemulihan progres, aritmetika contoh, dan kesinambungan posisi kiriman saat berhenti untuk membaca.

## Kalkulator CRC dan pembagian ke bawah

Tombol **Kalkulator CRC** tersedia di game terpandu dan eksperimen bebas. Kalkulator dapat mengubah data/generator dan beralih antara pengirim (data 1–24 bit, nol ditambahkan otomatis) dan penerima (frame 1–32 bit, tanpa nol tambahan). Generator 2–9 bit harus diawali dan diakhiri 1. Input tidak valid diberi pesan; hasil lama disembunyikan saat input berubah.

**Lihat hitungan XOR ke bawah** memakai data atau frame dari tahap yang dibuka. Setiap langkah menampilkan blok aktif, operand yang sejajar kolom, garis XOR, hasil, dan alasan menggeser blok. Semua langkah, termasuk bit awal 0, ditampilkan hingga sisa akhir. Di Penjelasan, contoh pengirim dan penerima ditampilkan lengkap; perhitungan penerima mengikuti bit yang diubah pada contoh interaktif.

Kalkulator mengolah salinan input sehingga bebas dipakai untuk hitungan mandiri. Untuk mengubah kiriman game, gunakan kontrol eksperimen. Panel mendukung keyboard, tombol Escape untuk menutup, dan gulir mendatar untuk data panjang.
