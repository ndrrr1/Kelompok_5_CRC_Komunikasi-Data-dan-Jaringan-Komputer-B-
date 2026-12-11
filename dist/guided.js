import {icon} from './icons.js';
import {shiftWorld} from './shift-world.js';
import {calculatorButton} from './crc-calculation.js';
import {freshGuide,restoreGuide,guideAction,guideSteps,guideWorldState,guideWorldAge,guideResults} from './guided-engine.js';

const key='crc-express-guided-v1';
let state=freshGuide();
try{state=restoreGuide(JSON.parse(localStorage.getItem(key)));}catch{}
let resumePending=state.step!=='intro',raf,observer,mountWorld;
const areas=['Pembentukan CRC','Transmisi Frame','Verifikasi CRC'];
const places=['Pengirim · mesin CRC','Jaringan · jalur pengiriman','Penerima · pemindai CRC'];
const primary=(action,label)=>`<button class="guide-primary" type="button" data-guide="${action}">${label}</button>`;
const bits=(value,{changed=false,split=6}={})=>`<span class="guide-bits" role="img" aria-label="${value}">${[...value].map((b,i)=>`<span class="${i>=split?'crc-bit':'data-bit'}${changed&&i===5?' changed-bit':''}" ${changed&&i===5?'title="Bit 6 berubah dari 0 menjadi 1"':''}>${b}</span>`).join('')}</span>`;
const bitRow=(label,value,options)=>`<div class="guide-bit-row"><span>${label}</span>${bits(value,options)}</div>`;
const legend=()=>'<div class="guide-legend"><span>Data asli</span><span>Label CRC</span><span>Bit berubah</span></div>';
const worldMarkup=()=>'<div class="wall-sign" hidden aria-hidden="true"></div><div class="scan-glow" hidden aria-hidden="true"></div><div class="world-instrument" hidden aria-hidden="true"></div><span class="world-package" hidden aria-hidden="true"></span><span class="world-package held-parcel" hidden aria-hidden="true"></span>';
function calculation(received=false){
  const {received:inbound}=guideResults(state);
  return calculatorButton({input:received?inbound.frame:'110010',mode:received?'receiver':'sender',label:'Lihat hitungan XOR ke bawah'});
}
function copy(){
  const {expected,sent,received}=guideResults(state);
  const compare=()=>`${bitRow('Frame kirim',sent.frame)}${bitRow('Frame tiba',received.frame,{changed:true})}${legend()}`;
  switch(state.step){
    case 'intro':return {eyebrow:'SATU PENGIRIMAN · TIGA TAHAP',title:'Kalau bit berubah, siapa yang tahu?',description:'Ikuti satu paket data dari pengirim ke penerima. Kamu akan membuat CRC, memberi gangguan, lalu melihat bagaimana kesalahan terdeteksi.',visual:`<ol class="guide-intro-route"><li><b>Buat CRC</b><span>Tambahkan bit pemeriksa.</span></li><li><b>Beri gangguan</b><span>Lihat bit berubah di perjalanan.</span></li><li><b>Periksa frame</b><span>Baca hasil dan pahami artinya.</span></li></ol>`,controls:primary('start','Mulai terpandu')+'<button class="guide-secondary" type="button" data-game-mode="experiment">Eksperimen bebas</button>'};
    case 'data':return {eyebrow:'TUJUAN · TAMBAHKAN BIT PEMERIKSA',title:'Ini data yang akan dikirim.',description:'CRC adalah bit tambahan untuk membantu mendeteksi perubahan. Klik Buat CRC; mesin akan menghitungnya dari enam bit data ini.',visual:`${bitRow('Data asli','110010')}<p class="guide-note">Pembagi yang disepakati: <strong>1101</strong> (generator).</p>`,controls:primary('encode','Buat CRC')};
    case 'encoding':return {eyebrow:'MESIN PENGIRIM BEKERJA',title:'Menghitung, lalu menempelkan CRC.',description:'Mesin membagi data yang sudah ditambah tiga nol dengan generator 1101. Tiga bit sisanya menjadi label CRC.',visual:`<div class="assembly"><div>${bits('110010')}<small>DATA ASLI</small></div><span>+</span><div class="new-label">${bits(expected.remainder,{split:0})}<small>LABEL CRC</small></div></div>`};
    case 'packed':return {eyebrow:'FRAME SIAP DIKIRIM',title:'Data + CRC = satu frame.',description:'Data aslinya tetap 110010. Label 100 ditambahkan di belakangnya. Keduanya akan ikut dikirim ke penerima.',visual:`${bitRow('Frame kirim',sent.frame)}${legend()}${calculation()}`,controls:primary('send','Kirim frame')};
    case 'travel':return {eyebrow:'PENGIRIM → JARINGAN',title:'Frame berangkat.',description:'Kamera mengikuti kiriman yang sama. Data dan CRC melewati jalur pengiriman bersama-sama.',visual:bitRow('Sedang dikirim',sent.frame)};
    case 'noise':return {eyebrow:'TUJUAN · LIHAT EFEK GANGGUAN',title:'Coba ganggu jalurnya.',description:'Tekan tombol di bawah untuk membalik bit ke-6. Ini mewakili gangguan yang dapat terjadi saat data melewati jaringan.',visual:`${bitRow('Sebelum gangguan',sent.frame)}<p class="guide-note">Perhatikan bit terakhir di bagian biru: <strong>0</strong>.</p>`,controls:primary('noise','Beri gangguan pada bit 6')};
    case 'glitch':return {eyebrow:'GANGGUAN TERJADI',title:'Satu bit terbalik.',description:'Bit ke-6 berubah dari 0 menjadi 1. Label CRC yang dikirim tetap 100; gangguan ini hanya mengubah satu bit data.',visual:`<div class="bit-flip"><span>BIT 6</span><b>0</b><span>→</span><b class="flipped">1</b></div>${bitRow('Frame sekarang',received.frame,{changed:true})}`};
    case 'changed':return {eyebrow:'AMATI PERUBAHANNYA',title:'Kiriman yang sama, satu bit berbeda.',description:'Baris atas adalah frame saat dikirim. Baris bawah adalah frame setelah gangguan. Bit yang berubah diberi garis dan warna jingga.',visual:compare(),controls:primary('continue','Lanjut ke penerima')};
    case 'arrival':return {eyebrow:'JARINGAN → PENERIMA',title:'Frame berubah mendekati pemindai.',description:'Penerima akan memeriksa seluruh frame yang tiba dengan generator yang sama: 1101.',visual:bitRow('Menuju penerima',received.frame,{changed:true})};
    case 'guess':return {eyebrow:'TEBAK DULU · TIDAK ADA HUKUMAN',title:'Apakah perubahan ini akan terdeteksi?',description:'Satu bit data berubah, sedangkan label CRC tetap. Pilih prediksimu untuk menjalankan pemindaian.',visual:compare(),controls:'<div class="guide-choices"><button type="button" data-guide="predict" data-value="detected">Terdeteksi</button><button type="button" data-guide="predict" data-value="clear">Lolos</button></div>'};
    case 'scanning':return {eyebrow:'PEMERIKSAAN DI PENERIMA',title:'Membagi frame tiba dengan 1101.',description:'Pemindai membaca sisa pembagian XOR. Sisa bukan nol menunjukkan ada kesalahan yang terdeteksi.',visual:`<div class="scanner-equation"><code>${received.frame}</code><span>÷ 1101</span><b class="scan-pending">…</b></div>`};
    case 'sorting':return {eyebrow:'HASIL PEMERIKSAAN',title:'Kesalahan terdeteksi. Kiriman ditahan.',description:'Sisa 101 bukan nol. Jalur pemeriksaan menahan kiriman ini.',visual:resultBanner(received.remainder)};
    case 'result':return {eyebrow:'SEBAB → AKIBAT',title:'Satu bit berubah. Sisa menjadi 101.',description:`${state.prediction==='detected'?'Prediksimu tepat.':'Kamu memilih lolos. Pada contoh ini, perubahan justru terdeteksi.'} Frame kirim bersisa 000; setelah satu bit berubah, frame tiba bersisa 101. CRC mendeteksi kesalahan, tetapi tidak memperbaiki datanya.`,visual:`${resultBanner(received.remainder)}${compare()}${calculation(true)}`,controls:primary('understand','Cek pemahamanku')};
    case 'reflection':return {eyebrow:'SATU PERTANYAAN SEBELUM SELESAI',title:'Apa arti sisa CRC 101 tadi?',description:'Pilih satu jawaban. Penjelasannya langsung muncul, dan kamu tetap bisa melanjutkan.',visual:'',controls:`<div class="guide-choices stacked"><button type="button" data-guide="answer" data-value="detect">Ada kesalahan yang terdeteksi.</button><button type="button" data-guide="answer" data-value="repair">Data yang rusak sudah diperbaiki.</button><button type="button" data-guide="answer" data-value="certain">Bit yang rusak pasti berada di posisi 101.</button></div>`};
    case 'done':return {eyebrow:'SATU PENGIRIMAN SELESAI',title:state.answer==='detect'?'Betul. CRC membantu mendeteksi.':'Sisa CRC adalah tanda kesalahan.',description:state.answer==='detect'?'Sisa bukan nol menunjukkan kesalahan terdeteksi. CRC sendiri tidak memperbaiki data dan tidak memberi tahu posisi bit yang rusak.':state.answer==='repair'?'CRC mendeteksi kesalahan, tetapi tidak memperbaiki bit. Sistem jaringan dapat memakai mekanisme lain, misalnya meminta pengiriman ulang.':'101 adalah sisa pembagian, bukan nomor posisi bit yang rusak. Sisa bukan nol berarti kesalahan terdeteksi.',visual:`<div class="guide-takeaway"><b>Bagaimana kalau sisanya 000?</b><p>Artinya kesalahan tidak terdeteksi—belum tentu frame tidak berubah. Di eksperimen bebas, coba skenario <strong>Pola generator</strong> untuk melihat kasusnya.</p></div>`,controls:'<button type="button" class="guide-primary" data-game-mode="experiment">Coba eksperimen bebas</button><a class="guide-secondary" href="#kuis">Lanjut ke kuis</a>'};
  }
}
function resultBanner(remainder){return `<div class="scan-result is-detected"><div><span>HASIL SCAN</span><strong>TERDETEKSI</strong></div><div><span>SISA CRC</span><b>${remainder}</b></div></div>`;}
function stageUI(){
  const {area,duration}=guideSteps[state.step],c=copy();
  const intro=state.step==='intro';
  const showReceived=['guess','scanning','sorting','result','reflection','done'].includes(state.step);
  const showResult=['sorting','result','reflection','done'].includes(state.step);
  const packed=!['intro','data','encoding'].includes(state.step);
  const {sent,received}=guideResults(state);
  return `<header class="guide-hud"><div><span class="guide-mode">CRC EXPRESS / PANDUAN</span><ol class="guide-progress" aria-label="Tahap pengiriman">${areas.map((a,i)=>`<li ${i===area?'aria-current="step"':''} class="${i<area?'passed':''}"><span>${i<area?'✓':i+1}</span><b>${a}</b></li>`).join('')}</ol></div><div class="guide-tools">${calculatorButton()}${duration?'<button type="button" data-guide="skip">Lewati animasi</button>':''}<button type="button" data-guide="restart">Ulang dari awal</button><button type="button" data-guide="fullscreen" aria-label="Layar penuh">${icon('fullscreen')}</button></div></header>
    ${!intro?`<div class="guide-scene-label"><span>TAHAP ${area+1} / 3</span><b>${places[area]}</b></div>`:''}
    <section class="guide-deck ${intro?'intro-deck':''}" aria-label="Panduan simulasi"><div class="guide-copy"><span class="guide-eyebrow">${c.eyebrow}</span><h1 tabindex="-1">${c.title}</h1><p>${c.description}</p></div><div class="guide-data">${c.visual}</div>${c.controls?`<div class="guide-actions">${c.controls}</div>`:'<p class="guide-moving" role="status">Simulasi berjalan otomatis…</p>'}</section>
    <footer class="guide-footer"><details class="guide-facts"><summary>Info kiriman <span>· generator 1101</span></summary><dl><div><dt>Generator</dt><dd>1101</dd></div><div><dt>Frame kirim</dt><dd>${packed?sent.frame:'Belum dirakit'}</dd></div><div><dt>Frame tiba</dt><dd>${showReceived?received.frame:'Belum tiba'}</dd></div><div><dt>Sisa CRC</dt><dd>${showResult?received.remainder:'Belum diperiksa'}</dd></div></dl></details><span class="guide-pov">Sudut pandang orang pertama</span></footer>`;
}
export function guidedView(){
  const {area,world}=guideSteps[state.step];
  return `<section class="shift-stage guided-stage" data-scene="${world}" data-area="${['print','tunnel','audit'][area]}" data-guide-step="${state.step}" aria-label="Simulasi CRC terpandu">${worldMarkup()}<div class="guide-ui">${stageUI()}</div><dialog class="guide-resume" aria-labelledby="guide-resume-title"><h2 id="guide-resume-title">Lanjutkan panduan?</h2><p>Kamu terakhir berada di tahap ${areas[area]}. Lanjutkan dari sana atau mulai satu pengiriman baru.</p><div>${primary('resume','Lanjutkan')}<button type="button" data-guide="restart">Mulai ulang</button></div></dialog></section>`;
}
function save(){try{localStorage.setItem(key,JSON.stringify(state));}catch{}}
function apply(scene,action,value){
  if(action==='resume'||action==='restart'){
    resumePending=false;scene.querySelector('dialog').close();
    if(action==='resume'){animate(scene);return;}
  }
  if(action==='skip') action='arrive';
  const next=guideAction(state,action,value);if(next===state)return;
  state=next;save();
  const {world,area}=guideSteps[state.step];
  scene.dataset.scene=world;scene.dataset.area=['print','tunnel','audit'][area];scene.dataset.guideStep=state.step;
  scene.querySelector('.guide-ui').innerHTML=stageUI();
  // Timed transitions never steal keyboard focus. Focus the next instruction after a deliberate action.
  if(action!=='arrive') scene.querySelector('h1')?.focus({preventScroll:true});
  animate(scene);
}
export function stopGuided(){cancelAnimationFrame(raf);observer?.disconnect();}
function animate(scene,paused=false){
  stopGuided();mountWorld??=shiftWorld();const draw=mountWorld(scene);
  const current=state,world=guideWorldState(current),step=guideSteps[current.step];
  scene.querySelector('.wall-sign').textContent=areas[step.area];
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const duration=step.duration?(reduced?350:step.duration):0;
  const start=performance.now();let age=0,last=-Infinity;
  const redraw=()=>draw(world,guideWorldAge(current.step,age));
  const frame=now=>{
    if(!scene.isConnected||current!==state)return;
    age=paused?0:duration?Math.min(1,(now-start)/duration)*step.duration:0;
    if(now-last>30||age===step.duration){redraw();last=now;}
    if(duration&&!paused&&now-start>=duration){apply(scene,'arrive');return;}
    if(duration&&!paused)raf=requestAnimationFrame(frame);
  };
  observer=new ResizeObserver(redraw);observer.observe(scene);raf=requestAnimationFrame(frame);
}
export function attachGuided(){
  const scene=document.querySelector('.guided-stage');if(!scene)return;
  if(resumePending){const dialog=scene.querySelector('dialog');dialog.addEventListener('cancel',e=>{e.preventDefault();apply(scene,'resume');});dialog.showModal();}
  animate(scene,resumePending);
}
export function initGuided(){document.querySelector('main').addEventListener('click',e=>{
  const button=e.target.closest('[data-guide]'),scene=button?.closest('.guided-stage');if(!scene)return;
  if(button.dataset.guide==='fullscreen'){
    (document.fullscreenElement?document.exitFullscreen?.():scene.requestFullscreen?.())?.catch(()=>{});return;
  }
  apply(scene,button.dataset.guide,button.dataset.value);
});}
