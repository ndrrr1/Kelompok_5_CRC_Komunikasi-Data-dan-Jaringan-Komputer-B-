import { isCorrect } from '../dist/content.js';
import { randomBytes, createHash } from 'node:crypto';

const previousQuestions=[
  {type:'choice',topic:'Dasar CRC',q:'CRC dirancang untuk melakukan apa setelah data dikirim?',opts:['Mendeteksi kesalahan','Mengamankan kerahasiaan','Menentukan penerima','Mengubah panjang pesan'],a:0,why:'Penerima memakai CRC untuk mendeteksi kesalahan pada frame.'},
  {type:'boolean',topic:'Generator',q:'Pengirim dan penerima boleh memakai generator yang berbeda untuk kiriman yang sama.',opts:['Benar','Salah'],a:1,why:'Kedua pihak harus menggunakan generator yang disepakati.'},
  {type:'binary',topic:'XOR',q:'Tulis hasil 1101 XOR 1011.',length:4,a:'0110',why:'XOR per kolom memberi urutan 0, 1, 1, 0.'},
  {type:'choice',topic:'Generator',q:'Berapakah derajat generator biner 10011?',opts:['3','4','5','6'],a:1,why:'Bit paling kiri mewakili x⁴, sehingga derajatnya 4.'},
  {type:'order',topic:'Pengirim',q:'Susun urutan perhitungan CRC di pengirim.',opts:['Bagi data yang dipanjangkan','Tempel sisa pada data asli','Tambahkan nol sesuai derajat'],a:[2,0,1],why:'Tambahkan nol, bagi modulo-2, lalu gabungkan data asli dan sisa.'},
  {type:'binary',topic:'Frame',q:'Data 1011 memiliki CRC 000. Tulis frame yang dikirim.',length:7,a:'1011000',why:'Bentuk frame dengan menggabungkan 1011 dan 000, termasuk nol di depan sisa.'},
  {type:'boolean',topic:'Penerima',q:'Penerima langsung membagi frame yang diterima dengan generator yang sama.',opts:['Benar','Salah'],a:0,why:'Penerima tidak menambahkan nol lagi saat memeriksa frame.'},
  {type:'spot',topic:'Perubahan bit',q:'Temukan bit yang berubah pada frame yang sampai.',original:'110010100',received:'100010100',a:1,why:'Posisi kedua dari kiri berubah dari 1 menjadi 0.'},
  {type:'choice',topic:'Hasil pemeriksaan',q:'Sisa pembagian di penerima adalah 010. Apa artinya?',opts:['Tidak ada kesalahan terdeteksi','Ada kesalahan terdeteksi','Dua bit pasti berubah','CRC memperbaiki frame'],a:1,why:'Sisa nonnol menunjukkan kesalahan terdeteksi, tanpa memberi jumlah pasti bit yang berubah.'},
  {type:'boolean',topic:'Batas CRC',q:'Jika pola kesalahan habis dibagi generator, ada kemungkinan sisa CRC tetap nol.',opts:['Benar','Salah'],a:0,why:'Pola kesalahan seperti itu dapat lolos meskipun frame berubah.'}
];
const generalQuestions=[
  {type:'choice',topic:'Fungsi CRC',q:'Saat CRC mendeteksi kesalahan, tindakan apa yang dapat diambil protokol penerima?',opts:['Buang frame atau minta dikirim ulang','Ubah setiap bit 1 menjadi 0','Baca jumlah pasti bit yang rusak dari sisa CRC','Pulihkan data asli hanya dari generator'],a:0,why:'CRC membantu mendeteksi kesalahan. Membuang frame atau meminta pengiriman ulang adalah tindakan protokol.'},
  {type:'boolean',topic:'Generator',q:'Agar pemeriksaan valid, pengirim dan penerima harus menggunakan pola generator yang sama.',opts:['Benar','Salah'],a:0,why:'Generator menentukan pembagian. Mengganti pola generator berarti mengganti aturan pemeriksaan.'},
  {type:'binary',topic:'Pembagian modulo-2',q:'Blok aktif 1101 di-XOR dengan generator 1011. Tulis hasil per kolom dalam empat bit.',length:4,a:'0110',why:'Bit yang sama menghasilkan 0 dan yang berbeda menghasilkan 1. Hasilnya 0110.'},
  {type:'choice',topic:'Panjang CRC',q:'Generator yang dipakai 10011. Pengirim punya 6 bit data asli. Berapa panjang frame setelah CRC ditambahkan?',opts:['9 bit','10 bit','11 bit','12 bit'],a:1,why:'Generator terdiri dari 5 bit dan berderajat 4. CRC-nya 4 bit, sehingga frame memiliki 6 + 4 = 10 bit.'},
  {type:'order',topic:'Proses pengirim',q:'Urutkan langkah pengirim sampai frame siap dikirim.',opts:['Bagi data yang sudah ditambah nol','Tempel sisa pada data asli','Tambahkan nol sebanyak derajat generator'],a:[2,0,1],why:'Tiga tahapnya adalah penambahan nol, pembagian modulo-2, lalu penggabungan data asli dan sisa.'},
  {type:'binary',topic:'Hitung sisa CRC',q:'Data 100 memakai generator 101. Mulai dari 10000 setelah dua nol ditambahkan. Berapa sisa dua bitnya?',length:2,a:'01',why:'XOR 100 dengan 101 di awal menghasilkan 00100. Geser ke 1 berikutnya dan lakukan XOR lagi sehingga hasilnya 00001. Sisanya 01.'},
  {type:'boolean',topic:'Proses penerima',q:'Sebelum memeriksa frame, penerima melakukan padding nol lagi seperti saat pengirim menghitung CRC.',opts:['Benar','Salah'],a:1,why:'Pada pemeriksaan, penerima membagi frame yang sudah membawa bit CRC secara langsung.'},
  {type:'spot',topic:'Perbandingan frame',q:'Dengan membandingkan frame asli dan frame yang diterima, tandai posisi bit yang berubah.',original:'10101010',received:'10101000',a:6,why:'Bit ketujuh dari kiri berubah dari 1 menjadi 0. Posisi ini terlihat dari perbandingan dua frame, bukan hanya dari sisa CRC.'},
  {type:'choice',topic:'Membaca sisa',q:'Pemeriksaan pada penerima menghasilkan sisa 010. Apa yang dapat diketahui dari hasil itu?',opts:['Bit kedua pasti berubah','Ada kesalahan terdeteksi','Ada tepat satu bit yang berubah','Frame pasti memiliki generator yang salah'],a:1,why:'Sisa nonnol menunjukkan ada kesalahan terdeteksi. Nilai sisanya tidak menentukan jumlah atau posisi kesalahan.'},
  {type:'choice',topic:'Batas deteksi',q:'Dua frame berbeda masing-masing menghasilkan sisa 000. Apa yang dapat disimpulkan?',opts:['CRC dapat melewatkan pola perubahan tertentu','Salah satu frame pasti dipulihkan oleh CRC','Generator kedua frame pasti berbeda','Sisa 000 menyatakan data pasti sama'],a:0,why:'Jika pola perubahan habis dibagi generator, sisa bisa tetap nol. Sisa nol berarti tidak ada kesalahan terdeteksi.'}
];
const currentBank='general-crc-v2';
const roomQuestions=room=>room.bank===currentBank?generalQuestions:previousQuestions;
const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const roomCode=()=>Array.from(randomBytes(6),byte=>alphabet[byte&31]).join('');
export const accessToken=()=>randomBytes(24).toString('hex');
const hash=token=>createHash('sha256').update(token).digest('hex');
const roomLifetime=90*60_000;
export class RoomError extends Error {
  constructor(message,status=400) {super(message);this.status=status;}
}

export function createRoom(code,token,now=Date.now()) {
  return {code,host:hash(token),bank:currentBank,round:-1,status:'lobby',players:[],expiresAt:now+roomLifetime};
}
export function joinRoom(room,alias,token) {
  if(room.status!=='lobby') throw new RoomError('Sesi sudah dimulai.',409);
  const nick=typeof alias==='string'?alias.trim().replace(/\s+/g,' '):'';
  if(!/^[\p{L}\p{N} _-]{2,18}$/u.test(nick)) throw new RoomError('Isi nama panggilan 2–18 karakter.');
  if(room.players.length>=40) throw new RoomError('Ruang sudah penuh.',409);
  if(room.players.some(player=>player.alias.toLowerCase()===nick.toLowerCase())) throw new RoomError('Nama panggilan sudah dipakai di sesi ini.',409);
  room.players.push({id:hash(token),alias:nick,score:0,answers:{}});
}

function validAnswer(q,answer) {
  if(q.type==='binary') return typeof answer==='string'&&answer.length===q.length&&/^[01]+$/.test(answer);
  if(q.type==='order') return Array.isArray(answer)&&answer.length===q.opts.length&&new Set(answer).size===answer.length&&answer.every(i=>Number.isInteger(i)&&i>=0&&i<q.opts.length);
  return Number.isInteger(answer)&&answer>=0&&answer<(q.type==='spot'?q.received.length:q.opts.length);
}

export function roomAction(room,token,request) {
  const id=hash(token);
  const questions=roomQuestions(room);
  if(request.type==='next') {
    if(id!==room.host) throw new RoomError('Hanya host yang bisa memindahkan soal.',403);
    if(room.status==='finished') return false;
    if(request.round!==room.round) throw new RoomError('Soal sudah berganti. Coba lagi.',409);
    if(room.status==='lobby'&&!room.players.length) throw new RoomError('Tunggu peserta bergabung sebelum memulai.',409);
    room.round++;
    room.status=room.round===questions.length?'finished':'playing';
    return true;
  }
  if(request.type!=='answer') throw new RoomError('Aksi kuis tidak dikenal.');
  const player=room.players.find(player=>player.id===id);
  if(!player) throw new RoomError('Kamu belum bergabung sebagai peserta.',403);
  if(room.status!=='playing'||request.round!==room.round) throw new RoomError('Soal sudah berganti.',409);
  if(Object.hasOwn(player.answers,room.round)) return false;
  const q=questions[room.round];
  if(!validAnswer(q,request.answer)) throw new RoomError('Isi jawaban sesuai format soal.');
  const correct=isCorrect(q,request.answer);
  player.answers[room.round]={value:request.answer,correct};
  if(correct) player.score+=100;
  return true;
}

export function roomView(room,token,now=Date.now()) {
  if(room.expiresAt<=now) throw new RoomError('Sesi ini sudah kedaluwarsa.',404);
  const id=hash(token);
  const host=id===room.host;
  const own=room.players.find(player=>player.id===id);
  if(!host&&!own) throw new RoomError('Gabung dengan kode untuk melihat sesi ini.',403);
  const questions=roomQuestions(room);
  const source=room.status==='playing'?questions[room.round]:null;
  const recorded=own?.answers[room.round];
  let rank=0,previous=-1;
  const leaderboard=[...room.players].sort((a,b)=>b.score-a.score||a.alias.localeCompare(b.alias,'id'))
    .map((player,i)=>{if(player.score!==previous) rank=i+1;previous=player.score;return {alias:player.alias,score:player.score,rank,you:player.id===id};});
  const answer=source&&recorded?{value:recorded.value,correct:recorded.correct,correctAnswer:source.a,why:source.why}:null;
  let question=null;
  if(source) {
    const {a,why,...publicQuestion}=source;
    question=publicQuestion;
  }
  return {code:room.code,host,status:room.status,round:room.round,total:questions.length,you:own?.alias,
    answered:room.players.filter(player=>Object.hasOwn(player.answers,room.round)).length,leaderboard,question,answer};
}
