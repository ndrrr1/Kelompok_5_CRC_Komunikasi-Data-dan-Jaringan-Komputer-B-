import {shiftView,initShift,attachShift,stopShift} from './shift.js';
import {guidedView,attachGuided,initGuided,stopGuided} from './guided.js';
let mode='guided';
export function gameView(){
  return mode==='guided'?guidedView():`<div class="experiment-heading"><div><b>Eksperimen bebas</b><span>Ubah input, uji pola gangguan, lalu bandingkan hasilnya.</span></div><button type="button" data-game-mode="guided">Kembali ke panduan</button></div>${shiftView()}`;
}
export function attachGame(){stopShift();stopGuided();if(mode==='guided') attachGuided();else attachShift();}
export function initGame(){
  initShift();initGuided();
  document.querySelector('main').addEventListener('click',event=>{
    const control=event.target.closest('[data-game-mode]');
    if(!control) return;
    mode=control.dataset.gameMode;
    const main=document.querySelector('main');main.innerHTML=gameView();attachGame();
    main.querySelector('h1,h2')?.focus({preventScroll:true});
  });
}
