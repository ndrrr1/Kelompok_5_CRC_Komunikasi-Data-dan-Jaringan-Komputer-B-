import { icon } from './icons.js';

const control=(mode,key,value,label,extra='')=>`<button type="button" data-${mode}-answer="${key}" data-value="${value}" ${extra}>${label}</button>`;

export function answerUI(q,{mode,draft='',answer,result,locked=false}) {
  const done=Boolean(result);
  const disabled=locked||done?'disabled':'';
  if(q.type==='binary') {
    const bits=done?answer:draft;
    return `<div class="answer-builder"><p>Isi ${q.length} bit. Jawaban diperiksa saat semua kotak terisi.</p>
      <div class="answer-slots" aria-label="${bits.length} dari ${q.length} bit terisi">${Array.from({length:q.length},(_,i)=>`<span class="digit${i===bits.length?' waiting':''}">${bits[i]??'·'}</span>`).join('')}</div>
      ${done?'':`<div class="binary-keys">${[0,1].map(n=>control(mode,'bit',n,n,`class="btn ghost" aria-label="Masukkan bit ${n}" ${disabled}`)).join('')}${control(mode,'erase','','Hapus',`class="btn ghost" ${bits.length?disabled:'disabled'}`)}</div>`}</div>`;
  }
  if(q.type==='order') {
    const sequence=done?answer:Array.isArray(draft)?draft:[];
    return `<div class="answer-builder"><p>Ketuk langkah sesuai urutan. Hasil muncul setelah langkah terakhir.</p><ol class="answer-sequence">
      ${sequence.map(i=>`<li>${q.opts[i]}</li>`).join('')}${Array.from({length:q.opts.length-sequence.length},()=>'<li class="waiting">Pilih langkah</li>').join('')}</ol>
      ${done?'':`<div class="quiz-options">${q.opts.map((option,i)=>control(mode,'step',i,option,`class="quiz-option" ${sequence.includes(i)?'disabled hidden':disabled}`)).join('')}</div>${sequence.length?control(mode,'erase','','Batalkan langkah terakhir',`class="btn ghost" ${disabled}`):''}`}</div>`;
  }
  if(q.type==='spot') {
    return `<div class="answer-builder"><p>Posisi bit dihitung dari kiri.</p><span class="bit-row-caption">Frame asli</span><div class="answer-slots">${[...q.original].map(bit=>`<span class="digit">${bit}</span>`).join('')}</div>
      <span class="bit-row-caption">Frame diterima</span><div class="answer-slots">${[...q.received].map((bit,i)=>control(mode,'choice',i,bit,`class="digit ${done&&i===result.correctAnswer?'lit':done&&i===answer?'damaged':''}" aria-label="Bit ${i+1}, nilai ${bit}" ${disabled}`)).join('')}</div></div>`;
  }
  return `<div class="quiz-options ${q.type==='boolean'?'true-false':''}">${q.opts.map((choice,i)=>{
    const status=done?(i===result.correctAnswer?'correct':i===answer?'incorrect':''):'';
    const sign=q.type==='boolean'?icon(i===0?'check':'close'):'ABCD'[i];
    return control(mode,'choice',i,`<span>${sign}</span>${choice}${status?`<span class="option-mark">${icon(status==='correct'?'check':'close')}</span>`:''}`,`class="quiz-option ${status}" ${disabled}`);
  }).join('')}</div>`;
}

export function updateAnswer(q,draft,key,value) {
  if(key==='choice') return {answer:Number(value)};
  if(q.type==='binary') {
    const bits=key==='erase'?draft.slice(0,-1):draft+value;
    return bits.length===q.length?{answer:bits}:{draft:bits};
  }
  const steps=Array.isArray(draft)?draft:[];
  const sequence=key==='erase'?steps.slice(0,-1):[...steps,Number(value)];
  return sequence.length===q.opts.length?{answer:sequence}:{draft:sequence};
}

export function answerFeedback(result) {
  return `<div class="answer-feedback ${result.correct?'correct':'incorrect'}" role="status"><strong>${icon(result.correct?'check':'close')} ${result.correct?'Benar!':'Belum tepat'}</strong><p>${result.why}</p></div>`;
}
