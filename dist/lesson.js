import {calculateCRC,calculationResult,calculatorButton} from './crc-calculation.js';
import { divide, encode } from './crc.js';
import { icon } from './icons.js';

const generator='1101';
const worked=encode('110010',generator);
const anchors=['konsep-crc','aturan-xor','pengirim','penerima'];
let nextFocus, xorInputs=[1,0], flipped=-1;

export function selectLesson(index) {nextFocus=anchors[index];}
export function focusLesson() {
  if(!nextFocus) return;
  const section=document.getElementById(nextFocus);
  nextFocus=undefined;
  if(section) {section.focus({preventScroll:true});section.scrollIntoView({block:'start'});}
}

function bitStrip(bits,highlight=()=>false) {
  return `<span class="bit-strip">${[...bits].map((bit,i)=>`<span class="digit${highlight(i)?' lit':''}">${bit}</span>`).join('')}</span>`;
}

function workedDivision() {
  return `<div class="panel lesson-copy lesson-full-calculation"><h3>Contoh lengkap: hitung label CRC</h3>
    <p>Data <code>110010</code>, generator <code>1101</code>. Generator terdiri dari 4 bit, sehingga derajatnya 3 dan panjang CRC-nya 3 bit.</p>
    <p class="lesson-xor-note">Yang digeser adalah <b>posisi blok pembagian dan pembaginya</b>, bukan angka 1 pada data. Proses selesai ketika blok 4 bit tidak lagi muat; tiga kolom paling kanan adalah sisa.</p>
    ${calculatorButton({label:'Coba data atau generator lain'})}
    ${calculationResult(calculateCRC('110010',generator))}</div>`;
}
function receiverDivision(){
  const frame=[...worked.frame];if(flipped>=0)frame[flipped]=frame[flipped]==='1'?'0':'1';
  return `<div class="panel lesson-copy lesson-full-calculation"><h3>Contoh lengkap: pemeriksaan di penerima</h3><p>${flipped<0?'Frame tiba sama dengan frame kirim.':'Bit '+(flipped+1)+' sudah dibalik pada contoh di atas.'} Perhitungan di bawah mengikuti frame yang sedang dipilih.</p><div class="lesson-calculator-links">${calculatorButton({input:frame.join(''),generator,mode:'receiver',label:'Buka frame ini di kalkulator'})}</div>${calculationResult(calculateCRC(frame.join(''),generator,'receiver'))}</div>`;
}

function flipCheck() {
  const bits=[...worked.frame];
  if(flipped>=0) bits[flipped]=bits[flipped]==='1'?'0':'1';
  const remainder=divide(bits.join(''),generator).remainder;
  return `<aside class="panel concept-panel"><header>${icon('scan')}<h3>Uji perubahan satu bit</h3></header><div class="concept-inner">
    <p>Pilih satu bit pada frame. Perhatikan bagaimana sisa CRC berubah.</p><div class="bit-strip">
    ${bits.map((bit,i)=>`<button type="button" class="digit${i===flipped?' damaged':''}" data-lesson-action="flip" data-index="${i}" aria-label="Bit ${i+1}, nilai ${bit}. Balik bit." aria-pressed="${i===flipped}">${bit}</button>`).join('')}
    </div><div class="readout ${flipped>=0?'detected':''}" role="status"><code>${remainder}</code><span>${flipped>=0?'Kesalahan terdeteksi':'Tidak ada kesalahan terdeteksi'}</span></div></div></aside>`;
}

const analogy=[['Data asli','Isi paket','110010','box'],['Generator','Aturan mesin yang disepakati kedua gudang','1101','xor'],['Bit CRC','Label hasil perhitungan pengirim','100','label'],['Frame','Isi paket dan label yang dikirim bersama','110010100','truck'],['Sisa pemeriksaan','Hasil pemeriksaan di gudang tujuan','000','scan']];

export function lessonView() {
  return `<article class="study-page" aria-labelledby="learn-title">
    <header class="page-head"><div class="page-caption">${icon('book')} PENJELASAN</div><h1 id="learn-title">Cara kerja <em>CRC</em></h1><p>Bagaimana pengirim menambahkan bit pemeriksa dan bagaimana penerima mendeteksi perubahan saat transmisi.</p></header>
    <nav class="lesson-tabs" aria-label="Topik CRC">${['Dasar CRC','Operasi XOR','Pengirim','Penerima'].map((name,i)=>`<button type="button" data-lesson-action="anchor" data-index="${i}">${icon(['shield','xor','label','scan'][i])} ${name}</button>`).join('')}</nav>
    <section class="panel lesson-copy lesson-block" id="konsep-crc" tabindex="-1"><h2>Apa itu Cyclic Redundancy Check?</h2><p>CRC adalah metode untuk <b>mendeteksi kesalahan bit</b> pada data. Di jaringan komputer, pengirim menghitung bit pemeriksa dari data asli. Penerima memakai bit pemeriksa itu untuk memeriksa frame yang sampai.</p><p>Pengirim dan penerima menyepakati <b>generator</b> yang sama. Deretan <code>1101</code> mewakili polinomial <code>x³ + x² + 1</code>. Derajatnya <strong>3</strong>, jadi sisa CRC ditulis dalam tiga bit.</p>
      <ol class="lesson-pipeline" aria-label="Alur CRC"><li><span>Pengirim</span><strong>Hitung CRC</strong></li><li><span>Transmisi</span><strong>Kirim data + CRC</strong></li><li><span>Penerima</span><strong>Bagi dan baca sisanya</strong></li></ol></section>
    <section class="study-grid lesson-block" id="aturan-xor" tabindex="-1"><div class="panel lesson-copy"><h2>Dasar pembagiannya adalah XOR</h2><p>Pembagian CRC memakai aritmetika modulo-2. Pengurangannya dilakukan dengan XOR per kolom tanpa meminjam. Bit yang sama menghasilkan 0 dan bit yang berbeda menghasilkan 1.</p><div class="xor-table"><div><span>0 ⊕ 0</span><b>0</b></div><div><span>0 ⊕ 1</span><b>1</b></div><div><span>1 ⊕ 0</span><b>1</b></div><div><span>1 ⊕ 1</span><b>0</b></div></div></div>
      <aside class="panel concept-panel"><header>${icon('xor')}<h3>Coba dua bit</h3></header><div class="concept-inner"><p>Ketuk salah satu input untuk membaliknya.</p><div class="xor-example">${xorInputs.map((bit,i)=>`${i?'<span aria-hidden="true">⊕</span>':''}<button class="digit" type="button" data-lesson-action="xor" data-index="${i}" aria-label="Input ${i+1}, bit ${bit}. Balik bit.">${bit}</button>`).join('')}<span aria-hidden="true">=</span><output class="digit lit" aria-label="Hasil XOR">${xorInputs[0]^xorInputs[1]}</output></div><p class="concept-note" role="status">${xorInputs[0]===xorInputs[1]?'Kedua bit sama, jadi hasilnya 0.':'Kedua bit berbeda, jadi hasilnya 1.'}</p></div></aside></section>
    <section class="lesson-block" id="pengirim" tabindex="-1"><div class="panel lesson-copy"><h2>Di sisi pengirim</h2><ol class="lesson-steps"><li>Tambahkan nol di akhir data sebanyak derajat generator. <code>110010 → 110010000</code></li><li>Bagi data tersebut dengan <code>1101</code>. Pada setiap posisi, lakukan XOR jika bit paling kiri 1. Jika 0, geser satu posisi.</li><li>Ambil sisa tiga bit <code>100</code> dan gabungkan ke data asli. Frame yang dikirim adalah <code>110010100</code>.</li></ol></div>${workedDivision()}</section>
    <section class="study-grid lesson-block" id="penerima" tabindex="-1"><div class="panel lesson-copy"><h2>Di sisi penerima</h2><p>Penerima membagi <b>seluruh frame yang tiba</b> dengan generator yang sama, tanpa menambah nol.</p><p><code>110010100 ÷ 1101 → 000</code>. Sisa nol berarti tidak ada kesalahan terdeteksi. Sisa nonnol berarti ada kesalahan terdeteksi.</p><div class="callout warning"><b>Batas CRC.</b> Pola kesalahan yang habis dibagi generator bisa lolos. Frame <code>110011001</code> berbeda tiga bit dari frame asli, tetapi keduanya bersisa <code>000</code> dengan generator <code>1101</code>. CRC mendeteksi kesalahan, dan perbaikan atau pengiriman ulang ditangani oleh mekanisme lain.</div></div>${flipCheck()}</section>
    ${receiverDivision()}
    <section class="panel lesson-copy analogy-section" id="analogi-paket"><div class="page-caption">${icon('box')} ANALOGI CRC EXPRESS</div><h2>Dari bit ke paket ekspedisi</h2><p>Bayangkan dua gudang memakai mesin pemeriksa dengan aturan yang sama. Gudang asal menghitung label dari isi paket. Setelah paket bergerak lewat conveyor, gudang tujuan membaca kiriman lengkap dan memakai sisanya untuk menentukan apakah paket perlu ditahan.</p>
      <div class="analogy-table"><table><thead><tr><th scope="col">Konsep CRC</th><th scope="col">Padanan di game</th><th scope="col">Contoh</th></tr></thead><tbody>${analogy.map(([concept,pair,example,kind])=>`<tr><th scope="row">${icon(kind)} ${concept}</th><td>${pair}</td><td><code>${example}</code></td></tr>`).join('')}</tbody></table></div>
      <div class="button-row lesson-next"><a class="btn primary" href="#game">${icon('game')} Coba di gudang</a><a class="btn ghost" href="#kuis">Buka kuis</a></div></section>
    <details class="references"><summary>Referensi dan model perhitungan</summary><p>Contoh memakai pembagian polinomial modulo-2, MSB-first, register awal nol, tanpa refleksi bit dan XOR akhir.</p><p><a href="https://www.ece.unb.ca/tervo/ece4253/crc.shtml" target="_blank" rel="noreferrer">University of New Brunswick</a> · <a href="https://www.cs.williams.edu/~tom/courses/336/outlines/lect7_2.html" target="_blank" rel="noreferrer">Williams College</a></p></details>
  </article>`;
}

export function lessonAction(control,draw) {
  const action=control.dataset.lessonAction,index=Number(control.dataset.index);
  if(action==='anchor') {selectLesson(index);focusLesson();return;}
  if(action==='xor') xorInputs[index]^=1;
  if(action==='flip') flipped=flipped===index?-1:index;
  let selector=`[data-lesson-action="${action}"]${control.hasAttribute('data-index')?`[data-index="${index}"]`:''}`;
  draw(selector);
}
