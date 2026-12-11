import {calculateCRC,calculationResult,escapeHTML} from './crc-calculation.js';
let activeDialog;
function openCalculator(control){
  activeDialog?.close();
  const dialog=document.createElement('dialog');activeDialog=dialog;
  dialog.className='crc-calculator';dialog.setAttribute('aria-labelledby','crc-calculator-title');
  const mode=control.dataset.crcMode==='receiver'?'receiver':'sender';
  dialog.innerHTML=`<header><div><span>DATA → XOR → SISA</span><h2 id="crc-calculator-title">Kalkulator CRC</h2></div><button type="button" class="crc-close" aria-label="Tutup kalkulator">Tutup</button></header><div class="crc-calculator-body"><p class="crc-intro">Input awal diambil dari contoh yang kamu buka. Ubah data atau generator untuk mencoba hitungan lain di kalkulator.</p><form class="crc-form" novalidate><label>Mode<select name="mode" aria-label="Mode"><option value="sender" ${mode==='sender'?'selected':''}>Pengirim — buat label CRC</option><option value="receiver" ${mode==='receiver'?'selected':''}>Penerima — periksa frame</option></select></label><label><span data-input-label>${mode==='sender'?'Data asli':'Frame tiba'}</span><input name="bits" value="${escapeHTML(control.dataset.crcInput||'110010')}" type="text" inputmode="numeric" maxlength="64" autocomplete="off" spellcheck="false" aria-describedby="crc-input-help"></label><label>Generator<input name="generator" value="${escapeHTML(control.dataset.crcGenerator||'1101')}" type="text" inputmode="numeric" maxlength="16" autocomplete="off" spellcheck="false"></label><button class="crc-compute" type="submit">Hitung CRC</button><p id="crc-input-help">${mode==='sender'?'Data asli 1–24 bit. Nol tambahan dihitung otomatis.':'Masukkan seluruh frame, termasuk CRC; tanpa menambah nol.'} Generator 2–9 bit, diawali dan diakhiri 1.</p></form><p class="crc-calc-status" role="status" aria-live="polite"></p><div class="crc-calc-output"></div></div>`;
  // A child of the active fullscreen element remains visible in fullscreen mode.
  (document.fullscreenElement||document.querySelector('main')).append(dialog);
  const form=dialog.querySelector('form'),status=dialog.querySelector('.crc-calc-status'),output=dialog.querySelector('.crc-calc-output');
  function compute(){
    const data=new FormData(form),record=calculateCRC(data.get('bits'),data.get('generator'),data.get('mode'));
    output.innerHTML=calculationResult(record);output.hidden=false;
    status.textContent=record.error?'Perbaiki input di atas.':`Perhitungan selesai. ${record.mode==='sender'?'Label CRC':'Sisa pemeriksaan'} ${record.remainder}.`;
    status.classList.toggle('is-error',Boolean(record.error));
  }
  form.addEventListener('submit',e=>{e.preventDefault();compute();});
  form.addEventListener('input',()=>{output.hidden=true;status.textContent='Input berubah. Tekan Hitung CRC untuk memperbarui langkahnya.';status.classList.remove('is-error');});
  form.elements.mode.addEventListener('change',()=>{
    const sender=form.elements.mode.value==='sender';
    form.querySelector('[data-input-label]').textContent=sender?'Data asli':'Frame tiba';
    form.querySelector('#crc-input-help').textContent=(sender?'Data asli 1–24 bit. Nol tambahan dihitung otomatis.':'Masukkan seluruh frame, termasuk CRC; tanpa menambah nol.')+' Generator 2–9 bit, diawali dan diakhiri 1.';
  });
  dialog.querySelector('.crc-close').addEventListener('click',()=>dialog.close());
  dialog.addEventListener('close',()=>{dialog.remove();if(activeDialog===dialog)activeDialog=null;if(control.isConnected)control.focus({preventScroll:true});},{once:true});
  dialog.showModal();compute();
}
export function initCalculator(){
  document.addEventListener('click',event=>{const control=event.target.closest('[data-crc-open]');if(control)openCalculator(control);});
  window.addEventListener('hashchange',()=>activeDialog?.close());
}
