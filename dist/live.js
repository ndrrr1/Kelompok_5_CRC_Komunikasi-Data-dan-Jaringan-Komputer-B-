import { typeNames } from './content.js';
import { answerUI, answerFeedback, updateAnswer } from './answer-ui.js';
import { icon } from './icons.js';

const sessionKey='crc-quiz-live-session';
const invite=new URL(location.href).searchParams.get('sesi')?.toUpperCase().replace(/[^A-Z2-9]/g,'').slice(0,6)??'';
const escapeHTML=value=>String(value??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
let session=readSession(), room, draft='', alias='', code=invite, error='', pending=false, pollTimer, redraw, isVisible=()=>false;
let issued=0, applied=0, refreshing=false, pendingAnswer;

function readSession() {
  try {
    const saved=JSON.parse(sessionStorage.getItem(sessionKey)??'null');
    return saved&&(!invite||invite===saved.code)?saved:null;
  } catch {return null;}
}
function storeSession(next) {
  session=next;
  try {
    if(next) sessionStorage.setItem(sessionKey,JSON.stringify(next));
    else sessionStorage.removeItem(sessionKey);
  } catch { /* Retain the session in memory for this tab. */ }
}
export const isQuizInvite=()=>Boolean(invite);

async function request(type, fields={}) {
  const credentials=session;
  const stateRead=type==='state';
  const headers=credentials?{Authorization:`Bearer ${credentials.token}`}:{ };
  if(!stateRead) headers['Content-Type']='application/json';
  const result=await fetch(stateRead?`/api/live?code=${encodeURIComponent(credentials.code)}`:'/api/live',{
    method:stateRead?'GET':'POST',headers,cache:'no-store',
    body:stateRead?undefined:JSON.stringify({type,code:credentials?.code,...fields})
  });
  const data=await result.json().catch(()=>({}));
  if(!result.ok) {
    const message=new Error(data.error||'Kuis live belum bisa terhubung. Coba lagi.');
    message.status=result.status;
    throw message;
  }
  return data;
}

function adopt(data,revision) {
  if(revision<applied) return false;
  const changed=JSON.stringify(room)!==JSON.stringify(data.room);
  applied=revision;
  if(!data.room) return false;
  if(data.token) storeSession({code:data.room.code,token:data.token});
  if(room?.round!==data.room.round) {draft='';pendingAnswer=undefined;}
  room=data.room;
  return changed;
}

function repaint(selector) {if(isVisible()) redraw(selector);}

export function initLive(draw,visible) {
  redraw=draw;
  isVisible=visible;
  document.addEventListener('visibilitychange',()=>{if(!document.hidden) syncLive();});
}

export function syncLive() {
  clearTimeout(pollTimer);
  if(!isVisible()||!session||room?.status==='finished') return;
  const delay=!room&&!error?150:document.hidden?5800:room?.host?2200:3000;
  pollTimer=setTimeout(poll,delay);
}

async function poll() {
  if(refreshing||pending) {pollTimer=setTimeout(poll,2300);return;}
  if(!isVisible()||!session) return;
  refreshing=true;
  const revision=++issued;
  const before=room?.round;
  try {
    const data=await request('state');
    if(adopt(data,revision)) {
      if(before===undefined) error='';
      const focus=document.activeElement;
      const restore=focus?.closest('[data-live-answer]:not(:disabled)');
      const control=restore?`[data-live-answer="${restore.dataset.liveAnswer}"][data-value="${restore.dataset.value}"]`:null;
      repaint(before===room.round?control:'.live-question h2');
    }
  } catch(problem) {
    if((problem.status===403||problem.status===404)&&revision>=applied) {
      error=problem.message;
      room=null;
      storeSession(null);
      repaint();
    } else if(!room&&revision>=applied) {
      error='Koneksi ke sesi terputus. Mencoba menghubungkan kembali…';
      repaint();
    }
  } finally {refreshing=false;syncLive();}
}

function lobbyForm() {
  return `<div class="live-intro"><div><div class="page-caption"><i class="live-dot"></i> KUIS LIVE</div><h1>Ruang kuis <em>CRC</em></h1><p>Host memandu 10 soal. Peserta masuk dengan kode sesi dan papan peringkat bergerak mengikuti jawaban yang masuk.</p></div></div>
    <div class="live-entry-grid"><section class="panel live-entry"><span class="live-entry-icon">${icon('game')}</span><h2>Buat sesi</h2><p>Bagikan kode sesi ke kelas dan pindahkan soal saat semua siap.</p><button type="button" class="btn primary" data-live-action="create" ${pending?'disabled':''}>Buat ruang kuis</button></section>
    <form class="panel live-entry" id="join-live"><span class="live-entry-icon">${icon('box')}</span><h2>Gabung sebagai peserta</h2><label>Kode sesi<input name="code" value="${escapeHTML(code)}" maxlength="6" autocomplete="off" spellcheck="false" required></label><label>Nama panggilan<input name="alias" value="${escapeHTML(alias)}" maxlength="18" autocomplete="off" required></label><button class="btn primary" type="submit" ${pending?'disabled':''}>Gabung sesi ${icon('chevron')}</button></form></div>`;
}

function leaderboard() {
  const score=room.status!=='lobby';
  return `<aside class="panel live-leaderboard"><header><span class="live-entry-icon">${icon(score?'trophy':'game')}</span><div><h2>${score?'Papan peringkat':'Peserta'}</h2><p>${room.leaderboard.length} peserta</p></div></header>
    ${room.leaderboard.length?`<ol>${room.leaderboard.map((player,i)=>`<li class="${player.you?'is-you':''} ${score&&i===0?'top-score':''}"><b>${score?player.rank:i+1}</b><span>${escapeHTML(player.alias)}${player.you?' <small>(kamu)</small>':''}</span>${score?`<strong>${player.score}</strong>`:''}</li>`).join('')}</ol>`:`<p class="live-empty">Belum ada peserta.</p>`}
  </aside>`;
}

function roomHeader() {
  return `<header class="live-room-head"><div><div class="page-caption"><i class="live-dot"></i> KUIS LIVE · ${room.host?'HOST':'PESERTA'}</div><h1>${room.status==='lobby'?'Ruang tunggu':room.status==='finished'?'Hasil sesi':`Soal ${room.round+1} <small>/ ${room.total}</small>`}</h1></div>
    <div class="live-room-actions"><button type="button" class="btn ghost" data-live-action="copy-code" aria-label="Salin tautan undangan sesi ${room.code}">${icon('label')} ${room.code}</button><button type="button" class="btn ghost" data-live-action="leave">Keluar</button></div></header>`;
}

function roomBody() {
  if(room.status==='lobby') return `<section class="panel live-question room-lobby"><div class="live-entry-icon">${icon('scan')}</div>
    <h2 tabindex="-1">${room.host?'Undang peserta':'Menunggu host'}</h2>
    ${room.host?`<p>Bagikan kode atau salin tautan undangan.</p><span class="room-code">${room.code}</span><div class="button-row"><button class="btn ghost" type="button" data-live-action="copy-code">Salin tautan undangan</button><button class="btn primary" type="button" data-live-action="next" ${pending||!room.leaderboard.length?'disabled':''}>${icon('play')} Mulai sesi</button></div>`:`<p>Kamu bergabung sebagai <b>${escapeHTML(room.you)}</b>. Soal pertama akan muncul saat host memulai sesi.</p>`}</section>`;
  if(room.status==='finished') {
    const first=room.leaderboard[0];
    return `<section class="panel live-question live-finish"><div class="live-entry-icon">${icon('trophy')}</div><h2 tabindex="-1">Sesi selesai!</h2>
      ${first?`<p>Skor tertinggi</p><strong class="winner-score">${first.score} <small>poin</small></strong>`:'<p>Sesi ini belum memiliki jawaban.</p>'}
      <p>${room.leaderboard.length} peserta · ${room.total} soal</p><button class="btn ghost" type="button" data-live-action="leave">Kembali ke menu kuis</button><div class="celebration" aria-hidden="true">${Array.from({length:18},(_,i)=>`<i style="--i:${i}"></i>`).join('')}</div></section>`;
  }
  const question=room.question;
  return `<section class="panel question-card live-question"><div class="page-caption">${question.topic} · ${typeNames[question.type]}</div><h2 tabindex="-1">${question.q}</h2>
    ${room.host?`<div class="host-readout"><div><strong>${room.answered} / ${room.leaderboard.length}</strong><span>peserta sudah menjawab</span></div><progress max="${room.leaderboard.length}" value="${room.answered}"></progress></div>
      <div class="button-row"><button class="btn primary" type="button" data-live-action="next" ${pending?'disabled':''}>${room.round===room.total-1?'Akhiri sesi':'Soal berikutnya'} ${icon('chevron')}</button></div>`:
      `${answerUI(question,{mode:'live',draft:pendingAnswer??draft,answer:room.answer?.value,result:room.answer,locked:pending||pendingAnswer!==undefined})}
      ${room.answer?`${answerFeedback(room.answer)}<p class="waiting-host" tabindex="-1">${room.answer.correct?'+100 poin · ':''}Menunggu soal berikutnya dari host.</p>`:pending?'<p class="waiting-host" role="status">Mengirim jawaban…</p>':pendingAnswer!==undefined?'<button type="button" class="btn primary" data-live-action="retry-answer">Kirim ulang jawaban</button>':''}`}</section>`;
}

export function liveView() {
  const body=room?`${roomHeader()}<div class="live-layout">${roomBody()}${leaderboard()}</div>`:session?'<div class="panel live-entry" role="status">Memuat ruang kuis…</div>':lobbyForm();
  return `<div class="live-view">${body}<p class="live-message" role="status">${escapeHTML(error)}</p></div>`;
}

async function send(type,fields) {
  if(pending) return;
  pending=true;
  error='';
  repaint();
  const revision=++issued;
  try {adopt(await request(type,fields),revision);}
  catch(problem) {error=problem.message;}
  finally {
    pending=false;
    repaint(type==='answer'&&room?.answer?'.waiting-host':'.live-question h2');
    syncLive();
  }
}

export function joinLive(form) {
  const fields=new FormData(form);
  alias=String(fields.get('alias')??'');
  code=String(fields.get('code')??'').trim().toUpperCase();
  void send('join',{alias,code});
}

export function liveAction(control) {
  const action=control.dataset.liveAction;
  if(action==='leave') {
    applied=++issued;
    storeSession(null);
    room=null;
    pendingAnswer=undefined;
    draft='';
    error='';
    clearTimeout(pollTimer);
    const url=new URL(location.href);
    url.searchParams.delete('sesi');
    history.replaceState(null,'',url);
    code='';
    repaint('[data-live-action="create"]');
    return;
  }
  if(action==='copy-code'&&room) {
    const link=new URL(location.href);
    link.hash='kuis';
    link.searchParams.set('sesi',room.code);
    navigator.clipboard.writeText(link.href).then(()=>{error='Tautan undangan disalin.';repaint();}).catch(()=>{error=`Kode sesi ${room.code}. Bagikan kode ini ke peserta.`;repaint();});
    return;
  }
  if(action==='create') {void send('create',{});return;}
  if(action==='next'&&room?.host) {void send('next',{round:room.round});return;}
  if(!room?.question||room.answer||pending) return;
  if(action==='retry-answer'&&pendingAnswer!==undefined) {void send('answer',{round:room.round,answer:pendingAnswer});return;}
  if(control.dataset.liveAnswer&&pendingAnswer===undefined) {
    const edit=updateAnswer(room.question,draft,control.dataset.liveAnswer,control.dataset.value);
    if(Object.hasOwn(edit,'answer')) {
      pendingAnswer=edit.answer;
      void send('answer',{round:room.round,answer:edit.answer});
    } else {
      draft=edit.draft;
      repaint(`[data-live-answer="${control.dataset.liveAnswer}"][data-value="${control.dataset.value}"]:not(:disabled)`);
    }
  }
}
