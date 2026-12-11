import {test} from 'node:test';
import assert from 'node:assert/strict';
import {freshGuide,restoreGuide,guideSteps,guideAction,guideWorldState,guideWorldAge,guideResults} from '../dist/guided-engine.js';
const act=(s,...actions)=>actions.reduce((state,a)=>guideAction(state,...(Array.isArray(a)?a:[a])),s);
const atGuess=()=>act(freshGuide(),'start','encode','arrive','send','arrive','noise','arrive','continue','arrive');
test('guided mode follows one shipment through three stages for either prediction and every answer',()=>{
  for(const prediction of ['detected','clear'])for(const answer of ['detect','repair','certain']){
    let state=freshGuide();const visited=[];
    while(state.step!=='done'){
      visited.push(state.step);assert.equal(guideAction(state,'invalid'),state);
      assert.deepEqual(restoreGuide(JSON.parse(JSON.stringify(state))),state);
      const step=guideSteps[state.step];
      const action=state.step==='intro'?'start':state.step==='guess'?'predict':state.step==='reflection'?'answer':step.duration?'arrive':step.action;
      state=guideAction(state,action,state.step==='guess'?prediction:answer);
      assert.ok(visited.length<20);
    }
    assert.deepEqual(visited,['intro','data','encoding','packed','travel','noise','glitch','changed','arrival','guess','scanning','sorting','result','reflection']);
    assert.deepEqual([...new Set(visited.map(s=>guideSteps[s].area))],[0,1,2]);
    assert.equal(state.prediction,prediction);assert.equal(state.answer,answer);
    assert.deepEqual(restoreGuide(state),state);
  }
});
test('prediction is an explicit gate and shortcuts cannot skip teaching steps',()=>{
  const guess=atGuess();assert.equal(guess.step,'guess');
  for(const action of ['arrive','send','answer','noise']) assert.equal(guideAction(guess,action,'detect'),guess);
  assert.equal(guideAction(guess,'predict','bad'),guess);
  const initial=freshGuide();assert.equal(guideAction(initial,'noise'),initial);
});
test('guided CRC arithmetic keeps one frame and changes only the selected bit',()=>{
  const before=guideResults({step:'noise'}),after=guideResults(atGuess());
  assert.equal(before.sent.frame,'110010100');assert.equal(before.received.frame,before.sent.frame);
  assert.equal(after.sent.frame,before.sent.frame);assert.equal(after.received.frame,'110011100');
  assert.equal(after.expected.remainder,'100');assert.equal(after.sent.remainder,'000');assert.equal(after.received.remainder,'101');
  assert.equal(guideWorldState(atGuess()).worldArea,2);
});
test('camera holds its position for reading and continues from the same point',()=>{
  assert.equal(guideWorldAge('glitch',1300),guideWorldAge('changed',0));
  assert.equal(guideWorldAge('changed',0),guideWorldAge('arrival',0));
  assert.equal(guideWorldAge('arrival',2300),2300);
  for(const step of ['glitch','arrival']){let last=-1;for(let t=0;t<=guideSteps[step].duration;t+=10){const age=guideWorldAge(step,t);assert.ok(age>=last);last=age;}}
});
test('reset works at every step and malformed saves safely start at the beginning',()=>{
  for(const step of Object.keys(guideSteps))assert.deepEqual(guideAction({step,prediction:'clear',answer:'repair'},'restart'),freshGuide());
  for(const saved of [null,{}, {step:'guess'}, {step:'not-real',prediction:null,answer:null}, {step:'result',prediction:null,answer:null},{step:'done',prediction:'clear',answer:null}])assert.deepEqual(restoreGuide(saved),freshGuide());
});
