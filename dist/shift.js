import {calculatorButton} from './crc-calculation.js';
import { icon } from './icons.js';
import { generator, generatorMask, frameLength, blankMask, phases, scenarios, freshShift, restoreShift, shift, results, activeBits, rejected, scoreAudit } from './shift-engine.js';
import { shiftWorld } from './shift-world.js';

const areas=[
  {id:'print',name:'Pembentukan CRC',place:'Meja Cetak Label'},
  {id:'tunnel',name:'Transmisi Frame',place:'Terowongan Pengiriman'},
  {id:'audit',name:'Verifikasi CRC',place:'Ruang Audit Paket'}
];
const key='crc-express-editable-shift-v1';
let state=freshShift();
try { state=restoreShift(JSON.parse(localStorage.getItem(key))); } catch { /* Start at the first stage if storage is unavailable. */ }
let resumePending=JSON.stringify(state)!==JSON.stringify(freshShift());
let mountWorld,drawScene,observer,raf,divisionIndex=0;

const glossary={
  Frame:'Rangkaian bit yang dikirim, berisi data asli dan label CRC.',
  'Label CRC':'Bit pemeriksa yang ditambahkan pengirim ke data asli.',
  Generator:'Pola bit yang dipakai pengirim dan penerima sebagai pembagi. Di sini nilainya 1101.',
  Sisa:'Hasil akhir pembagian XOR. Sisa nonnol menunjukkan ada kesalahan yang terdeteksi.',
  XOR:'Hasilnya 0 jika kedua bit sama dan 1 jika kedua bit berbeda.'
};

function runControls() {
  return Object.entries(scenarios).map(([id,{label}])=>`<button type="button" data-shift="scenario" data-value="${id}" aria-pressed="${state.scenario===id}">${label}</button>`).join('');
}

function telemetry() {
  const {phase}=state;
  const {sent,received,retry}=results(state);
  let reading=null, arrived=null;
  if(['firstSort','detected'].includes(phase)) reading=received;
  else if(phases[phase].area===2&&!['auditSetup','resend','predictRetry'].includes(phase)) reading=retry;
  if(phase==='predictFirst') arrived=received;
  else if(phase==='predictRetry') arrived=retry;
  const inbound=(reading||arrived)?.frame||'—';
  const remainder=reading?.remainder||'—';
  return `<dl class="telemetry"><div><dt>Generator</dt><dd>${generator}</dd></div><div><dt>Frame kirim</dt><dd>${sent.frame}</dd></div><div><dt>Frame tiba</dt><dd>${inbound}</dd></div><div><dt>Sisa CRC</dt><dd>${remainder}</dd></div></dl>
    <div class="crc-glossary" aria-label="Arti istilah">${Object.entries(glossary).map(([label,description])=>`<details name="crc-glossary"><summary aria-label="Arti ${label}">${label}<span aria-hidden="true">?</span></summary><p>${description}</p></details>`).join('')}</div>`;
}

function cells(value,{marks=[],split=Infinity,edit,feedback}={}) {
  return `<div class="frame-bits"${edit?'':` role="img" aria-label="${value}"`}>${[...value].map((bit,i)=>{
    const verdict=feedback&&Object.keys(feedback).find(key=>feedback[key].includes(i));
    const css=`${marks.includes(i)?'marked ':''}${i>=split?'crc ':''}${verdict?'audit-'+verdict:''}`;
    if(!edit) return `<span class="${css}">${bit}</span>`;
    const pressed=['mask','auditMask','marked'].includes(edit)?` aria-pressed="${marks.includes(i)}"`:'';
    const label={data:'Data asli',label:'Label CRC',mask:'Gangguan',auditMask:'Uji ulang',marked:'Tandai perbedaan'}[edit];
    return `<button class="${css}" type="button" data-shift="${edit}" data-bit="${i}"${pressed} aria-label="${label}, bit ${i+1}, nilai ${bit}">${bit}</button>`;
  }).join('')}</div>`;
}
const row=(label,value,options)=>`<div class="frame-row"><b>${label}</b>${cells(value,options)}</div>`;
const bitNumbers=`<div class="frame-row bit-number-row" aria-hidden="true"><b>Posisi bit</b><div class="frame-bits">${Array.from({length:frameLength},(_,i)=>`<span>${i+1}</span>`).join('')}</div></div>`;
const split=options=>({...options,split:state.data.length});
const tool=(action,text,value,active=false)=>`<button type="button" class="observ-tool${active?' is-selected':''}" data-shift="${action}"${value!==undefined?` data-value="${value}"`:''}${action==='preset'?` aria-pressed="${active}"`:''}>${text}</button>`;
const reading=(record,label='Sisa CRC')=>`<div class="crc-reading${rejected(record)?' detected':''}"><span>${label}</span><strong>${record.remainder}</strong></div>`;
const unit=n=>`${n} bit`;
function scanResult(record,changed) {
  const detected=rejected(record);
  return `<div class="scan-result ${detected?'is-detected':changed?'is-undetected':'is-clear'}"><div><span>HASIL SCAN</span><strong>${detected?'TERDETEKSI':'LOLOS'}</strong></div><div><span>SISA CRC</span><b>${record.remainder}</b></div></div>${calculatorButton({input:record.frame,generator,mode:'receiver',label:'Hitung frame ini'})}`;
}

function predictionControls() {
  return `<div class="prediction-options" aria-label="Prediksi hasil CRC"><button type="button" data-shift="predict" data-value="detected" aria-pressed="${state.prediction===true}">Terdeteksi</button><button type="button" data-shift="predict" data-value="clear" aria-pressed="${state.prediction===false}">Lolos</button></div>`;
}

function predictionFeedback(detected) {
  if(state.prediction===null) return '';
  return `<p class="prior-scan">${state.prediction===detected?'Tebakan tepat':'Tebakanmu berbeda dari hasil'} · Kamu memilih ${state.prediction?'terdeteksi':'lolos'}.</p>`;
}

function missedDetection(maskRemainder,initialRemainder) {
  if(initialRemainder==='000'&&maskRemainder==='000') return 'Bit berubah, tetapi pola gangguannya habis dibagi generator 1101. Karena itu, sisa CRC tetap 000.';
  return 'Perubahan bit membuat frame tiba bersisa 000. Bandingkan dengan frame arsip untuk melihat perbedaannya.';
}
const verification=(step)=>`<ol class="verification-flow" aria-label="Urutan verifikasi"><li${step==='scan'?' aria-current="step"':''}><span>${step==='scan'?'1':'✓'}</span> Pindai CRC</li><li${step==='archive'?' aria-current="step"':''}><span>2</span> Cocokkan dengan arsip</li></ol>`;
function maskControls(field,sent,received) {
  const value=state[field];
  const selected=activeBits(value);
  const presets=field==='mask'?[[blankMask,'Tanpa gangguan'],['000001000','1 bit'],['001110000','3 bit berurutan']]:[[blankMask,'Tanpa gangguan'],[generatorMask,'Pola generator']];
  return `<div class="frame-compare">${bitNumbers}${row('Frame kirim',sent.frame,split())}${row('Pratinjau frame tiba',received.frame,split({marks:selected,edit:field}))}</div>
    <div class="observ-tools" aria-label="Contoh gangguan">${presets.map(([mask,label])=>tool('preset',label,mask,mask===value)).join('')}<span class="observation-count">${unit(selected.length)} berubah</span></div>`;
}

function division(expected,open) {
  const current=expected.steps[divisionIndex];
  const marks=Array.from({length:generator.length},(_,i)=>current.position+i);
  return `${calculatorButton({input:state.data,generator,label:'Pembagian XOR lengkap'})}<details class="xor-inspector" ${open?'open':''}><summary>Telusuri pembagian XOR</summary><div class="xor-body">
    <div class="xor-heading"><span>Langkah ${divisionIndex+1}/${expected.steps.length} · ${current.active?'XOR dengan '+generator:'Geser, bit awal 0'}</span><div>${tool('xor-prev','‹ Sebelumnya')}${tool('xor-next','Berikutnya ›')}</div></div>
    ${row('Sebelum',current.before,{marks})}${row('Sesudah',current.after,{marks})}
  </div></details>`;
}

function compareFrames(sent,retry,{edit=false,reveal=[],feedback}={}) {
  return `<div class="frame-compare">${bitNumbers}${row('Frame arsip',sent.frame,split())}${row('Frame tiba',retry.frame,split({marks:reveal,edit:edit?'marked':undefined,feedback}))}</div>`;
}

function auditLegend(feedback) {
  const descriptions=[['correct','Tepat'],['missed','Terlewat'],['extra','Berlebih']];
  return `<ul class="audit-legend" aria-label="Hasil tanda audit">${descriptions.map(([key,label])=>{
    const positions=feedback[key];
    return `<li class="audit-${key}"><b>${label}</b><span>${positions.length?'Bit '+positions.map(i=>i+1).join(', '):'Tidak ada'}</span></li>`;
  }).join('')}</ul>`;
}

function content(open=false) {
  const {expected,sent,received,retry,pattern,firstPattern,previous}=results(state);
  const firstChanges=activeBits(state.mask);
  const auditChanges=activeBits(state.auditMask);
  const firstDetected=rejected(received);
  const auditDetected=rejected(retry);
  const held=auditChanges.length>0||auditDetected;
  switch(state.phase) {
    case 'label': return {
      title:'Rakit frame kirim',description:'Ketuk angka untuk mengubah data asli atau label. Jalankan pembagian XOR jika ingin menelusuri CRC yang dihitung mesin.',
      visual:`${row('Data asli',state.data,{edit:'data'})}${row('Label CRC',state.label,{edit:'label',split:0})}<div class="observ-tools">
        <span class="label-mode${state.manualLabel?' manual':''}">Mode ${state.manualLabel?'manual':'otomatis'}</span><span class="calc-note">Hasil mesin <b>${expected.remainder}</b></span>${tool('sync-label','Pakai hasil mesin')}</div>
        <p class="label-note${rejected(sent)?' mismatch':''}">${rejected(sent)?'Label kirim berbeda dari hasil mesin. Frame ini sudah bersisa '+sent.remainder+' sebelum gangguan.':state.manualLabel?'Label manual akan tetap sama saat data asli diubah.':'Label otomatis mengikuti setiap perubahan data asli.'}</p>${division(expected,open)}`,
      button:'Cetak dan kirim',kind:'print'
    };
    case 'printing': return {title:'Label sedang ditempel',description:'Mesin mencetak tiga bit pilihanmu.',visual:row('Label CRC',state.label,{split:0})};
    case 'dispatch': return {title:'Paket masuk conveyor',description:'Data dan label berangkat sebagai satu frame.',visual:row('Frame kirim',sent.frame,split())};
    case 'tunnel': return {
      title:'Atur gangguan jalur',description:'Tekan bit di baris pratinjau untuk membalik nilainya, lalu jalankan conveyor.',
      visual:maskControls('mask',sent,received)+(previous?`<p class="prior-scan">Uji sebelumnya · ${unit(activeBits(state.previousMask).length)} berubah · sisa <b>${previous.remainder}</b></p>`:''),button:'Jalankan conveyor',kind:'bolt'
    };
    case 'interference': return {
      title:firstChanges.length?'Gangguan mengubah paket':'Jalur berjalan normal',description:'Paket bergerak sampai ke pemindai.',visual:row('Frame tiba',received.frame,split({marks:firstChanges}))
    };
    case 'predictFirst':
    case 'predictRetry': return {
      title:'Tebak dulu',description:'Menurut kalian, CRC akan mendeteksi kesalahan pada frame ini?',
      visual:predictionControls(),button:'Buka hasil scan',kind:'scan',verificationStep:state.phase==='predictRetry'?'scan':undefined
    };
    case 'firstSort': return {
      title:firstDetected?'Paket menuju jalur tahan':'Paket diteruskan',description:'Conveyor mengikuti hasil pemindaian.',
      visual:scanResult(received,firstChanges.length)
    };
    case 'detected': return {
      title:firstDetected?'Pemindai menahan paket':firstChanges.length?'Bit berubah, CRC lolos':'Paket lolos pemindai',
      description:!firstDetected&&firstChanges.length?missedDetection(firstPattern.remainder,sent.remainder):rejected(sent)?`Label pilihanmu menghasilkan sisa ${sent.remainder} sebelum gangguan. ${!firstChanges.length?'Frame tiba tetap sama.':'Pemindai menerima frame yang berubah dan membaca sisa nonnol.'}`:firstDetected?`Frame kirim bersisa 000. Setelah ${unit(firstChanges.length)} berubah, pemindai membaca sisa nonnol.`:'Frame tetap sama dan sisa CRC adalah 000.',
      visual:scanResult(received,firstChanges.length)+predictionFeedback(firstDetected)+(previous?`<p class="prior-scan">Uji sebelumnya · ${unit(activeBits(state.previousMask).length)} berubah · sisa <b>${previous.remainder}</b></p>`:''),button:'Lanjut ke verifikasi',kind:'scan',repeat:true
    };
    case 'auditSetup': return {
      title:'Siapkan pemindaian CRC',description:'Pakai frame kirim yang sama. Coba pola generator 1101, hapus gangguan, atau susun polamu sendiri.',
      visual:maskControls('auditMask',sent,retry),button:'Pindai CRC',kind:'scan',verificationStep:'scan'
    };
    case 'resend': return {
      title:'Pemindai memeriksa frame tiba',description:'Pemindai membagi frame tiba dengan generator 1101 dan membaca sisanya.',visual:row('Pola gangguan',state.auditMask,{marks:auditChanges}),verificationStep:'scan'
    };
    case 'undetected': return {
      title:auditDetected?'CRC mendeteksi kesalahan':auditChanges.length?'Bit berubah, CRC lolos':'Kiriman lolos CRC',
      description:!auditDetected&&auditChanges.length?missedDetection(pattern.remainder,sent.remainder):'Pemindai memakai frame tiba dan generator. Meja audit memakai salinan dari pengirim untuk mencari posisi bit yang berubah.',
      visual:scanResult(retry,auditChanges.length)+predictionFeedback(auditDetected),button:'Cocokkan dengan arsip',kind:'notes',verificationStep:'scan'
    };
    case 'toAudit': return {title:'Paket masuk ruang audit',description:'Meja audit mengambil frame asli dari arsip.',visual:reading(retry),verificationStep:'archive'};
    case 'audit': return {
      title:'Temukan bit yang berubah',description:'Bandingkan kedua baris. Tandai kolom yang berbeda pada baris Frame tiba, lalu cocokkan pilihanmu.',
      visual:`${compareFrames(sent,retry,{edit:true,reveal:activeBits(state.marked)})}<span class="observation-count">${unit(activeBits(state.marked).length)} ditandai</span>`,
      button:'Periksa tandaku',kind:'search',verificationStep:'archive'
    };
    case 'comparing': return {title:'Menyandingkan kedua frame',description:'Meja audit memeriksa setiap kolom yang kamu tandai.',visual:compareFrames(sent,retry,{reveal:auditChanges}),verificationStep:'archive'};
    case 'confirmed': {
      const feedback=scoreAudit(state.auditMask,state.marked);
      return {
      title:!feedback.missed.length&&!feedback.extra.length?'Tandamu tepat':'Hasil tanda audit',
      description:auditChanges.length?`Bit yang berubah: ${auditChanges.map(i=>i+1).join(', ')}. ${pattern.remainder==='000'?'Pola gangguan bersisa 000, jadi sisa frame tidak berubah.':`Pola gangguan mengubah sisa dari ${sent.remainder} ke ${retry.remainder}.`}`:'Kedua frame identik. Jika sisanya nonnol, sumbernya adalah label CRC yang dipilih saat pengiriman.',
      visual:`${compareFrames(sent,retry,{feedback})}${auditLegend(feedback)}`,button:held?'Alihkan ke karantina':'Loloskan paket',kind:held?'shield':'check',verificationStep:'archive'
      };
    }
    case 'quarantine': return {
      title:held?'Jalur karantina terbuka':'Jalur keluar terbuka',description:held?'Paket disisihkan berdasarkan hasil pemeriksaan.':'Frame tiba sesuai dengan arsip dan lolos pemeriksaan CRC.',visual:reading(retry)
    };
    case 'complete': return {
      title:'Audit selesai',description:'Sisa nonnol berarti pemeriksaan mendeteksi kesalahan. Sisa 000 masih bisa muncul pada frame yang berubah.',
      visual:`<div class="mission-results"><div><b>${sent.remainder}</b><span>Sisa sebelum gangguan</span></div><div><b>${received.remainder}</b><span>Uji pertama · ${unit(firstChanges.length)} berubah</span></div><div><b>${retry.remainder}</b><span>Uji ulang · ${unit(auditChanges.length)} berubah</span></div></div>`
    };
  }
}

function status() {
  const current=phases[state.phase].area;
  const area=areas[current];
  return `<span class="mission-id">${icon('box')} TAHAP ${current+1}/${areas.length}</span><div class="mission-location"><span>${area.place}</span><h1>${area.name}</h1></div><div class="mission-progress" aria-hidden="true">${areas.map((_,i)=>`<i${i<=current?' class="filled"':''}></i>`).join('')}</div>`;
}

function panelContent(open) {
  const {title,description,visual,button,kind,repeat,verificationStep}=content(open);
  const {action,duration}=phases[state.phase];
  let control='';
  if(button) control=`<button type="button" class="mission-action" data-shift="${action}">${icon(kind)}<span>${button}</span>${icon('chevron')}</button>`;
  else if(state.phase==='complete') control=`<a class="mission-action" href="#kuis">${icon('quiz')}<span>Lanjut ke kuis</span>${icon('chevron')}</a>`;
  return `<div class="deck-copy">${verificationStep?verification(verificationStep):''}<h2 tabindex="-1">${title}</h2><p>${description}</p></div><div class="deck-data" aria-label="Panel data">${visual}</div>${control?`<div class="deck-action">${control}${repeat?tool('repeat-test',icon('refresh')+' Ulangi uji'):''}</div>`:''}${duration?`<div class="mission-time" style="--travel-time:${duration}ms" aria-hidden="true"><i></i></div>`:''}`;
}

export function shiftView() {
  const {phase}=state;
  const {area,duration}=phases[phase];
  return `<section class="shift-stage${duration?' in-motion':''}" data-scene="${phase}" data-area="${areas[area].id}" aria-label="Simulasi perjalanan paket data">
    <header class="mission-hud"><div class="mission-status">${status()}</div><div class="mission-tools">${calculatorButton({input:state.data,generator})}
      <button type="button" class="screen-button" data-shift="skip" hidden>${icon('chevron')} <span>Lewati animasi</span></button>
      <button type="button" class="screen-button reset-button" data-shift="restart">${icon('refresh')} <span>Ulang dari awal</span></button>
      <button type="button" class="screen-button" data-shift="fullscreen" aria-label="Layar penuh" title="Layar penuh">${icon('fullscreen')}</button>
    </div></header>
    <section class="demo-scenarios" aria-label="Skenario siap pakai"><span>Skenario cepat</span><div>${runControls()}</div></section>
    <div class="wall-sign" hidden aria-hidden="true">${areas[area].place}</div><div class="scan-glow" hidden aria-hidden="true"></div>
    <div class="world-instrument" hidden aria-hidden="true"></div>
    <span class="world-package" hidden aria-hidden="true">PAKET DATA</span><span class="world-package held-parcel" hidden aria-hidden="true">DITAHAN</span>
    <div class="mission-deck" aria-label="Kontrol simulasi">${panelContent()}</div>
    <div class="mission-reference">${telemetry()}</div>
    <dialog class="resume-dialog" aria-labelledby="resume-title"><div>
      <h2 id="resume-title">Lanjutkan progres?</h2><p>Progres terakhir tersimpan di tahap <strong>${areas[area].name}</strong>.</p>
      <div class="resume-actions"><button type="button" class="observ-tool" data-shift="restart">Mulai ulang</button><button type="button" class="observ-tool" data-shift="resume" autofocus>Lanjutkan</button></div>
    </div></dialog>
  </section>`;
}

function updateScene(scene) {
  const {phase}=state;
  const {area,duration}=phases[phase];
  scene.dataset.scene=phase;
  scene.dataset.area=areas[area].id;
  scene.classList.toggle('in-motion',Boolean(duration));
  scene.querySelector('.mission-status').innerHTML=status();
  scene.querySelector('.wall-sign').textContent=areas[area].place;
  scene.querySelector('[data-shift="skip"]').hidden=!duration;
  scene.querySelector('.demo-scenarios>div').innerHTML=runControls();
  scene.querySelector('.mission-reference').innerHTML=telemetry();
  scene.querySelector('.mission-tools [data-crc-open]').dataset.crcInput=state.data;
  scene.querySelector('.mission-deck').innerHTML=panelContent();
}

function refreshControls(deck,control) {
  const open=deck.querySelector('details')?.open;
  const focus=document.activeElement===control;
  deck.innerHTML=panelContent(open);
  if(!focus) return;
  const {shift:action,bit,value}=control.dataset;
  const controls=[...deck.querySelectorAll(`[data-shift="${action}"]`)];
  controls.find(button=>button.dataset.bit===bit&&button.dataset.value===value)?.focus({preventScroll:true});
}

function apply(scene,action,value,control) {
  const deck=scene.querySelector('.mission-deck');
  if(action==='resume'||(action==='restart'&&resumePending)) {
    resumePending=false;
    scene.querySelector('.resume-dialog').close();
    if(action==='resume') {
      scene.querySelector('[data-shift="skip"]').hidden=!phases[state.phase].duration;
      deck.querySelector('h2').focus({preventScroll:true});
      animateScene(scene);
      return;
    }
  }
  if(action==='skip') {
    if(!phases[state.phase].duration) return;
    action='arrive';
  }
  if(state.phase==='label'&&(action==='xor-prev'||action==='xor-next')) {
    const length=results(state).expected.steps.length;
    divisionIndex=(divisionIndex+(action==='xor-next'?1:-1)+length)%length;
    refreshControls(deck,control);
    return;
  }
  const next=shift(state,action,value);
  if(next===state) return;
  const newRun=action==='restart'||action==='scenario';
  const samePhase=next.phase===state.phase&&!newRun;
  const keyboardFocus=deck.contains(document.activeElement)||newRun||control?.dataset.shift==='skip';
  state=next;
  try { localStorage.setItem(key,JSON.stringify(state)); } catch { /* Keep the simulation playable. */ }
  if(samePhase) {
    refreshControls(deck,control);
    scene.querySelector('.mission-reference').innerHTML=telemetry();
  scene.querySelector('.mission-tools [data-crc-open]').dataset.crcInput=state.data;
    drawScene?.(state,0);
    return;
  }
  if(newRun) divisionIndex=0;
  updateScene(scene);
  if(keyboardFocus) deck.querySelector('h2').focus({preventScroll:true});
  animateScene(scene);
}

function animateScene(scene,paused=false) {
  observer?.disconnect();
  cancelAnimationFrame(raf);
  mountWorld??=shiftWorld();
  const draw=mountWorld(scene);
  drawScene=draw;
  const current=state;
  const timing=phases[current.phase].duration;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const duration=timing&&!paused?(reduced?340:timing):0;
  const start=performance.now();
  let last=-Infinity;
  const frame=now=>{
    if(!scene.isConnected) return;
    if(now-last>=23||now-start>=duration) {draw(current,Math.max(0,now-start));last=now;}
    if(duration&&now-start>=duration) apply(scene,'arrive');
    else if(duration) raf=requestAnimationFrame(frame);
  };
  observer=new ResizeObserver(()=>draw(state,performance.now()-start));
  observer.observe(scene);
  raf=requestAnimationFrame(frame);
}

export function attachShift() {
  observer?.disconnect();
  cancelAnimationFrame(raf);
  drawScene=undefined;
  const scene=document.querySelector('.shift-stage');
  if(!scene) return;
  if(resumePending) {
    const dialog=scene.querySelector('.resume-dialog');
    dialog.addEventListener('cancel',event=>{event.preventDefault();apply(scene,'resume');});
    dialog.showModal();
    animateScene(scene,true);
  } else {
    scene.querySelector('[data-shift="skip"]').hidden=!phases[state.phase].duration;
    animateScene(scene);
  }
}

export function initShift() {
  document.querySelector('main').addEventListener('click',event=>{
    const control=event.target.closest('[data-shift]');
    const scene=control?.closest('.shift-stage');
    if(!scene) return;
    const action=control.dataset.shift;
    if(action==='fullscreen') {
      const change=document.fullscreenElement?document.exitFullscreen?.():scene.requestFullscreen?.();
      change?.catch(()=>{});
      return;
    }
    if(action==='restart'&&document.fullscreenElement) document.exitFullscreen?.().catch(()=>{});
    apply(scene,action,control.dataset.bit===undefined?control.dataset.value:Number(control.dataset.bit),control);
  });
  document.addEventListener('fullscreenchange',()=>{
    const control=document.querySelector('[data-shift="fullscreen"]');
    if(!control) return;
    const label=document.fullscreenElement?'Keluar dari layar penuh':'Layar penuh';
    control.title=label;
    control.setAttribute('aria-label',label);
  });
}

export function stopShift(){observer?.disconnect();cancelAnimationFrame(raf);}
