import {initCalculator} from './crc-calculator.js';
import { gameView, initGame, attachGame } from './game.js';
import { icon } from './icons.js';
import { lessonView, lessonAction, selectLesson, focusLesson } from './lesson.js';
import { quizView, quizAction, chooseLive, showingLive } from './quiz.js';

import { initLive, syncLive, isQuizInvite, liveAction, joinLive } from './live.js';

const main = document.querySelector('#content');
const nav = document.querySelector('#nav');
const pages = {
  game: { label:'Game', icon:'game', view:gameView },
  penjelasan: { label:'Penjelasan', icon:'book', view:lessonView },
  kuis: { label:'Kuis', icon:'quiz', view:quizView }
};
let page;

document.querySelector('[data-brand-icon]').innerHTML=icon('box');
nav.innerHTML=Object.entries(pages).map(([id,{label,icon:kind}]) =>
  `<a href="#${id}" data-page="${id}">${icon(kind)}<span>${label}</span></a>`).join('');

function redraw(focusSelector) {
  main.innerHTML=pages[page].view();
  document.body.dataset.page=page;
  attachGame();
  if (typeof focusSelector==='string') main.querySelector(focusSelector)?.focus({preventScroll:true});
}

function navigate() {
  const hash=location.hash.slice(1);
  if(hash==='content') return;
  if(hash==='akademi') history.replaceState(null,'','#penjelasan');
  else if(hash && !Object.hasOwn(pages,hash)) history.replaceState(null,'','#game');
  const destination=location.hash.slice(1)||'game';
  if(destination===page) return;
  const initial=!page;
  page=destination;
  for(const link of nav.querySelectorAll('a')) {
    if(link.dataset.page===page) link.setAttribute('aria-current','page');
    else link.removeAttribute('aria-current');
  }
  redraw();
  if(!initial) {
    window.scrollTo(0,0);
    main.focus({preventScroll:true});
  }
  if(page==='penjelasan') focusLesson();
  syncLive();
}

main.addEventListener('click',event => {
  const control=event.target.closest('[data-lesson-action],[data-quiz-action],[data-quiz-answer],[data-live-action],[data-live-answer],[data-review-lesson]');
  if(!control || control.disabled) return;
  if(control.hasAttribute('data-review-lesson')) selectLesson(Number(control.dataset.reviewLesson));
  else if(control.hasAttribute('data-lesson-action')) lessonAction(control,redraw);
  else if(control.hasAttribute('data-live-action')||control.hasAttribute('data-live-answer')) liveAction(control);
  else {quizAction(control,redraw);syncLive();}
});
main.addEventListener('submit',event=>{
  if(event.target.id!=='join-live') return;
  event.preventDefault();
  joinLive(event.target);
});
window.addEventListener('hashchange',navigate);
initCalculator();
initGame();
initLive(redraw,()=>page==='kuis'&&showingLive());
if(isQuizInvite()) {chooseLive(); if(location.hash!=='#kuis') history.replaceState(null,'','#kuis');}
navigate();
