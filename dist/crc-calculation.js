import {divide,encode,validate} from './crc.js';
export const escapeHTML=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function calculateCRC(raw,rawGenerator,mode='sender'){
  const input=String(raw).replace(/\s/g,''),generator=String(rawGenerator).replace(/\s/g,'');
  const generatorError=validate('1',generator);
  if(generatorError) return {error:generatorError};
  if(!['sender','receiver'].includes(mode))return {error:'Pilih mode pengirim atau penerima.'};
  if(mode==='sender'){
    const error=validate(input,generator);if(error)return {error};
    const record=encode(input,generator);
    return {input,generator,mode,degree:generator.length-1,dividend:record.padded,...record};
  }
  if(!/^[01]{1,32}$/.test(input))return {error:'Frame harus berisi 1–32 bit, hanya angka 0 dan 1.'};
  if(input.length<generator.length)return {error:`Frame minimal ${generator.length} bit untuk generator ini.`};
  return {input,generator,mode,degree:generator.length-1,dividend:input,...divide(input,generator)};
}
export function divisionRows(record){
  return record.steps.map(s=>({...s,operandFull:'0'.repeat(s.position)+s.operand+'0'.repeat(record.dividend.length-s.position-record.generator.length)}));
}
function gridRow(value,{position=-1,width=0,operand=false,remainder=0,label=''}={}){
  return `<div class="xor-long-row${operand?' xor-operand':''}" aria-label="${escapeHTML(label)}"><span class="xor-row-label">${escapeHTML(label)}</span><div class="xor-columns" style="--digits:${value.length}">${[...value].map((bit,i)=>{
    const active=i>=position&&i<position+width;
    const classes=[active?'xor-active':'',i<position?'xor-processed':'',remainder&&i>=value.length-remainder?'xor-remainder':'',operand&&!active?'xor-blank':''].filter(Boolean).join(' ');
    return `<span class="${classes}"${operand&&!active?' aria-hidden="true"':''}>${operand&&!active?'':bit}</span>`;
  }).join('')}</div></div>`;
}
export function verticalDivision(record){
  if(record.error)return '';
  const {generator,dividend,degree,remainder}=record;
  return `<figure class="xor-long" aria-label="Pembagian XOR lengkap ke bawah">
    <figcaption><b>Pembagian XOR ke bawah</b><span>Pembagi tetap <code>${generator}</code> · baca dari atas ke bawah</span></figcaption>
    <p class="xor-rule">Bit paling kiri pada blok <b>1</b>: XOR dengan <code>${generator}</code>. Jika <b>0</b>: gunakan <code>${'0'.repeat(generator.length)}</code> (hasil tetap), lalu geser satu kolom ke kanan.</p>
    <div class="xor-long-scroll" tabindex="0" role="region" aria-label="Langkah pembagian; geser mendatar jika diperlukan"><div class="xor-paper" style="--digits:${dividend.length}">
      ${gridRow(dividend,{label:'Yang dibagi'})}
      ${divisionRows(record).map((s,index)=>`<div class="xor-step${s.active?'':' xor-skip'}"><p class="xor-step-caption"><b>Langkah ${index+1}</b><span>Kolom ${s.position+1}–${s.position+generator.length} · ${s.active?'bit awal 1':'bit awal 0, lewati'}</span></p>
        ${gridRow(s.before,{position:s.position,width:generator.length,label:'Blok sekarang'})}
        ${gridRow(s.operandFull,{position:s.position,width:generator.length,operand:true,label:'⊕ XOR'})}
        ${gridRow(s.after,{position:s.position,width:generator.length,label:'Hasil'})}
        <p class="xor-next">${index===record.steps.length-1?`Selesai. Ambil ${degree} bit paling kanan sebagai sisa.`:`Kolom ${s.position+1} sudah 0. Geser blok ke kolom ${s.position+2}; bit datanya tidak dipindah.`}</p></div>`).join('')}
      ${gridRow(record.result,{remainder:degree,label:'Sisa akhir'})}
    </div></div><p class="xor-final">Sisa = <strong>${remainder}</strong> (${degree} bit). ${record.mode==='sender'?'Sisa ini menjadi label CRC.':'Ini hasil pemeriksaan frame tiba.'}</p>
  </figure>`;
}
export function calculationResult(record){
  if(record.error)return `<p class="crc-error" role="alert">${escapeHTML(record.error)}</p>`;
  const sender=record.mode==='sender',nonzero=/1/.test(record.remainder);
  return `<div class="crc-answer">
    <div class="crc-result-summary"><div><span>${sender?'LABEL CRC':'SISA PEMERIKSAAN'}</span><strong>${record.remainder}</strong></div><p>${sender?`Generator memiliki ${record.generator.length} bit, jadi derajatnya ${record.degree}. Tambahkan ${record.degree} nol sebelum membagi.`:nonzero?'Sisa bukan nol: kesalahan terdeteksi. CRC tidak memperbaiki bit.':'Sisa nol: tidak ada kesalahan terdeteksi. Ini belum menjamin frame tidak berubah.'}</p></div>
    <ol class="crc-equations">${sender?`<li><span>Tambahkan nol</span><code>${record.input}<mark>${'0'.repeat(record.degree)}</mark> = ${record.dividend}</code></li><li><span>Susun frame kirim</span><code>${record.input} + ${record.remainder} = ${record.frame}</code></li>`:`<li><span>Frame diperiksa langsung</span><code>${record.input}</code><small>Penerima tidak menambahkan nol lagi.</small></li>`}</ol>
    ${verticalDivision(record)}
    <p class="crc-model">Model pembelajaran: pembagian modulo-2, MSB-first, register awal nol, tanpa refleksi dan XOR akhir.</p>
  </div>`;
}
export function calculatorButton({input='110010',generator='1101',mode='sender',label='Kalkulator CRC'}={}){
  return `<button type="button" class="crc-open" data-crc-open data-crc-input="${escapeHTML(input)}" data-crc-generator="${escapeHTML(generator)}" data-crc-mode="${mode==='receiver'?'receiver':'sender'}">${escapeHTML(label)}</button>`;
}
