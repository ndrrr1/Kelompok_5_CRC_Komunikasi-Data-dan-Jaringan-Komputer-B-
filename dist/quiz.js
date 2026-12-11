import { quizQuestions, typeNames, isCorrect, answerLabel } from './content.js';
import { answerUI, answerFeedback, updateAnswer } from './answer-ui.js';
import { liveView } from './live.js';
import { icon } from './icons.js';

const total=quizQuestions.length, scoreKey='crc-express-quiz-best';
let best=readBest(), quiz, mode='solo';

function readBest() {
  try {
    const value=JSON.parse(localStorage.getItem(scoreKey)??'null')??JSON.parse(localStorage.getItem('crc-express-progress-v2')??'null')?.bestQuiz;
    if(Number.isInteger(value)&&value>=0&&value<=total) return value;
  } catch { /* The quiz works for the current tab. */ }
  return null;
}
const correctCount=()=>quiz.answers.filter((answer,i)=>isCorrect(quizQuestions[i],answer)).length;

function introduction() {
  return `<div class="quiz-intro panel"><div class="quiz-intro-copy"><div class="page-caption">${icon('quiz')} LATIHAN MANDIRI</div><h1>Seberapa paham<br>kamu soal <em>CRC?</em></h1><p>Uji konsep CRC, lakukan hitungan singkat, lalu baca hasil pemeriksaan frame. Setiap jawaban langsung mendapat pembahasan.</p>
    <div class="button-row"><button class="btn primary" data-quiz-action="start">${icon('play')} Mulai kuis</button><a class="btn ghost" href="#penjelasan">Baca penjelasan</a></div>${best===null?'':`<p class="quiz-best">Skor terbaik <strong>${Math.round(best/total*100)} / 100</strong></p>`}</div>
    <div class="quiz-ticket"><span>${icon('scan')} PEMERIKSAAN CRC</span><strong>${total}</strong><b>PERTANYAAN</b><div class="ticket-barcode" aria-hidden="true"></div><small>Tanpa batas waktu</small></div></div>`;
}

function question() {
  const item=quizQuestions[quiz.index];
  const result=quiz.answers.length>quiz.index?{correct:isCorrect(item,quiz.answers[quiz.index]),correctAnswer:item.a,why:item.why}:null;
  return `<header class="quiz-status"><div><div class="page-caption">${icon('quiz')} LATIHAN MANDIRI</div><h1>Soal ${quiz.index+1} <small>/ ${total}</small></h1></div><span>${correctCount()} jawaban benar</span></header>
    <div class="quiz-meter" role="progressbar" aria-label="Soal terjawab" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="${quiz.answers.length}">${quizQuestions.map((q,i)=>`<i class="${i<quiz.answers.length?(isCorrect(q,quiz.answers[i])?'correct':'incorrect'):i===quiz.index?'current':''}"></i>`).join('')}</div>
    <article class="panel question-card"><div class="page-caption">${item.topic} · ${typeNames[item.type]}</div><h2 tabindex="-1">${item.q}</h2>
      ${answerUI(item,{mode:'quiz',draft:quiz.draft,answer:quiz.answers[quiz.index],result})}
      ${result?`${answerFeedback(result)}<div class="button-row"><button class="btn primary" data-quiz-action="next">${quiz.index===total-1?'Lihat hasil':'Soal berikutnya'} ${icon('chevron')}</button></div>`:''}</article>`;
}

function results() {
  const correct=correctCount(), score=Math.round(correct/total*100);
  return `<article class="panel quiz-result"><div class="page-caption">${icon('trophy')} HASIL KUIS</div><h1 tabindex="-1">${score}<small> / 100</small></h1><p>${correct} dari ${total} jawaban benar.</p><div class="button-row"><button class="btn primary" data-quiz-action="start">${icon('refresh')} Ulangi kuis</button><a class="btn ghost" href="#penjelasan">Buka penjelasan</a></div></article>
  <section class="quiz-review" aria-label="Pembahasan kuis"><h2>Pembahasan</h2>${quizQuestions.map((q,i)=>{const right=isCorrect(q,quiz.answers[i]);return `<details class="panel review-item"><summary><span class="review-mark ${right?'correct':'incorrect'}">${icon(right?'check':'close')}</span><span>${i+1}. ${q.q}</span></summary><div><p><strong>Jawabanmu</strong> ${answerLabel(q,quiz.answers[i])}</p><p><strong>Jawaban benar</strong> ${answerLabel(q,q.a)}</p><p>${q.why}</p><a href="#penjelasan" data-review-lesson="${q.lesson}">Pelajari topik ini ${icon('chevron')}</a></div></details>`;}).join('')}</section>`;
}

export function quizView() {
  return `<section class="quiz-page"><div class="quiz-switch" aria-label="Mode kuis"><button data-quiz-action="solo" aria-pressed="${mode==='solo'}">${icon('quiz')} Mandiri</button><button data-quiz-action="live" aria-pressed="${mode==='live'}"><i></i> Kuis live</button></div>${mode==='live'?liveView():!quiz?introduction():quiz.index===total?results():question()}</section>`;
}
export function chooseLive() {mode='live';}
export function showingLive() {return mode==='live';}

export function quizAction(control,draw) {
  const action=control.dataset.quizAction;
  if(action==='solo'||action==='live') {mode=action;draw(`[data-quiz-action="${mode}"]`);return;}
  if(action==='start') {quiz={index:0,answers:[],draft:''};draw('.question-card h2');return;}
  if(!quiz||quiz.index>=total) return;
  if(control.dataset.quizAnswer&&quiz.answers.length===quiz.index) {
    const edit=updateAnswer(quizQuestions[quiz.index],quiz.draft,control.dataset.quizAnswer,control.dataset.value);
    if(Object.hasOwn(edit,'answer')) {quiz.answers.push(edit.answer);draw('[data-quiz-action="next"]');}
    else {quiz.draft=edit.draft;draw(`[data-quiz-answer="${control.dataset.quizAnswer}"][data-value="${control.dataset.value}"]:not(:disabled)`);}
  }
  if(action==='next'&&quiz.answers.length>quiz.index) {
    quiz.index++;
    quiz.draft='';
    if(quiz.index===total) {
      best=Math.max(best??0,correctCount());
      try { localStorage.setItem(scoreKey,String(best)); } catch { /* Keep the result in memory. */ }
      draw('.quiz-result h1');
    } else draw('.question-card h2');
  }
}
