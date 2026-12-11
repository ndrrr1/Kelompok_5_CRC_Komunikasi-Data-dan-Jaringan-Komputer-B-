export const quizQuestions=[
  {type:'choice',topic:'Fungsi CRC',lesson:0,q:'Frame terdeteksi berubah saat diterima. Informasi apa yang diberikan CRC?',opts:['Posisi pasti bit yang berubah','Tanda bahwa ada kesalahan pada frame','Jumlah pasti bit yang berubah','Salinan data asli untuk memperbaiki frame'],a:1,why:'CRC memberi tanda bahwa ada kesalahan. Protokol bisa meminta pengiriman ulang, tetapi nilai CRC sendiri tidak menunjukkan posisi atau jumlah bit yang berubah.'},
  {type:'boolean',topic:'Generator',lesson:0,q:'Pengirim memakai generator 1101 dan penerima memakai 1011. Pemeriksaan tetap sesuai karena keduanya sama-sama 4 bit.',opts:['Benar','Salah'],a:1,why:'Panjang generator saja tidak cukup. Pengirim dan penerima harus memakai pola generator yang sama.'},
  {type:'binary',topic:'Pembagian modulo-2',lesson:1,q:'Pada satu langkah pembagian, blok aktif 1011 di-XOR dengan generator 1101. Berapa hasil untuk blok itu?',length:4,a:'0110',why:'Pada XOR, bit yang sama menjadi 0 dan bit yang berbeda menjadi 1. Hasil empat kolomnya adalah 0110.'},
  {type:'choice',topic:'Panjang CRC',lesson:2,q:'Data asli panjangnya 8 bit. Frame menjadi 12 bit setelah CRC ditambahkan. Berapa derajat generatornya?',opts:['3','4','5','8'],a:1,why:'Ada 12 − 8 = 4 bit CRC. Pada model dasar, panjang CRC sama dengan derajat generator. Generator lengkapnya terdiri dari 5 bit.'},
  {type:'order',topic:'Proses pengirim',lesson:2,q:'Susun proses pembentukan frame pada sisi pengirim.',opts:['Gabungkan data asli dengan sisa','Bagi hasil penambahan nol dengan generator','Tambahkan nol sesuai derajat generator'],a:[2,1,0],why:'Tambahkan nol, lakukan pembagian modulo-2, lalu gabungkan data asli dengan sisa pembagian.'},
  {type:'binary',topic:'Hitung sisa CRC',lesson:2,q:'Data 101 memakai generator 111. Setelah ditambah dua nol, hasil awalnya 10100. Hitung sisa CRC dalam dua bit.',length:2,a:'01',why:'XOR dari kiri menghasilkan 10100 → 01000 → 00110 → 00001. Dua bit terakhir adalah 01.'},
  {type:'boolean',topic:'Proses penerima',lesson:3,q:'Untuk memeriksa frame yang tiba, penerima menggunakan generator yang sama lalu membagi seluruh frame tanpa menambah nol.',opts:['Benar','Salah'],a:0,why:'Frame yang diterima sudah memuat data dan CRC. Penambahan nol dilakukan saat pengirim menghitung CRC pertama kali.'},
  {type:'spot',topic:'Perbandingan frame',lesson:3,q:'Sisa CRC pada penerima nonnol. Dengan membandingkan dua frame ini, tandai bit yang berubah pada frame diterima.',original:'110010100',received:'110011100',a:5,why:'Bit ke-6 berubah dari 0 menjadi 1. Posisinya diketahui karena dua frame dibandingkan secara langsung.'},
  {type:'choice',topic:'Membaca sisa',lesson:3,q:'Penerima mendapat sisa 101. Kesimpulan mana yang dapat ditarik dari sisa itu saja?',opts:['Tepat dua bit berubah','Bit terakhir pasti berubah','Kesalahan terdeteksi, tetapi jumlah bit yang berubah belum diketahui','Frame dapat langsung dikirim ke aplikasi karena sisanya memiliki angka 0'],a:2,why:'Setiap sisa nonnol menandakan ada kesalahan terdeteksi. Pola sisa 101 bukan jumlah bit rusak atau penunjuk posisi.'},
  {type:'choice',topic:'Batas deteksi',lesson:3,q:'Dua frame berbeda sama-sama menyisakan 000 dengan generator yang sama. Apa maknanya bagi hasil pemeriksaan CRC?',opts:['CRC dapat melewatkan pola perubahan tertentu','CRC selalu salah jika frame terdiri atas 9 bit','Kedua frame pasti memiliki data asli yang sama','Penerima dapat memperbaiki frame hanya dari sisa 000'],a:0,why:'Pola kesalahan tertentu bisa lolos, misalnya yang merupakan kelipatan generator. Sisa 000 berarti tidak ada kesalahan yang terdeteksi.'}
];

export const typeNames={choice:'Pilihan ganda',boolean:'Benar atau salah',binary:'Isi bit',order:'Susun langkah',spot:'Temukan bit'};
export function isCorrect(question,answer) {
  if(question.type==='order') return Array.isArray(answer)&&answer.length===question.a.length&&answer.every((value,i)=>value===question.a[i]);
  return question.a===answer;
}

export function answerLabel(question,answer) {
  if(question.type==='order') return answer.map(i=>question.opts[i]).join(' → ');
  if(question.type==='spot') return `Bit ke-${answer+1}`;
  return question.opts?.[answer]??answer;
}
