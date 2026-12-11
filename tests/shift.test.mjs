import assert from 'node:assert/strict';
import { test } from 'node:test';
import { encode } from '../dist/crc.js';
import { activeBits, blankMask, freshShift, generator, generatorMask, phases, rejected, restoreShift, results, scenarios, scoreAudit, shift } from '../dist/shift-engine.js';

const act=(start,...actions)=>actions.reduce((state,entry)=>shift(state,...(Array.isArray(entry)?entry:[entry])),start);
const atTunnel=state=>act(state,'print','arrive','arrive');

test('the game moves through one sequential view with only the current actions enabled',()=>{
  const order=['label','printing','dispatch','tunnel','interference','predictFirst','firstSort','detected','auditSetup','resend','predictRetry','undetected','toAudit','audit','comparing','confirmed','quarantine','complete'];
  let state=freshShift();
  for(const phase of order) {
    assert.equal(state.phase,phase);
    const {action,duration}=phases[phase];
    assert.equal(shift(state,'invalid'),state);
    if(!duration) assert.equal(shift(state,'arrive'),state);
    state=shift(state,duration?'arrive':action);
  }
  assert.deepEqual(state,freshShift());
  assert.deepEqual([...new Set(order.map(phase=>phases[phase].area))],[0,1,2]);
});

test('changing data follows the calculated label until a player chooses a manual label',()=>{
  let state=act(freshShift(),['data',0],['data',5]);
  assert.equal(state.data,'010011');
  assert.equal(state.label,encode(state.data,generator).remainder);
  state=act(state,['label',0]);
  const savedLabel=state.label;
  state=act(state,['data',3]);
  assert.equal(state.label,savedLabel);
  assert.equal(state.manualLabel,true);
  const synced=act(state,'sync-label');
  assert.equal(synced.manualLabel,false);
  assert.equal(results(synced).sent.remainder,'000');
  assert.equal(act(atTunnel(synced),['label',0]).label,synced.label);
});

test('tunnel supports any bit, including the CRC label, and can clear all faults',()=>{
  const tunnel=atTunnel(freshShift());
  assert.equal(tunnel.mask,blankMask);
  assert.deepEqual(results(tunnel).received,{frame:'110010100',remainder:'000'});
  assert.deepEqual(results(act(tunnel,['mask',5])).received,{frame:'110011100',remainder:'101'});
  const clean=act(tunnel,['preset',blankMask]);
  assert.deepEqual(results(clean).sent,results(clean).received);
  const changed=act(clean,['mask',0],['mask',8]);
  assert.equal(changed.mask,'100000001');
  assert.deepEqual(activeBits(changed.mask),[0,8]);
  assert.equal(results(changed).received.frame,'010010101');
  assert.equal(act(changed,['mask',9]),changed);
  assert.equal(rejected(results(act(clean,['mask',8])).received),true);
});

test('repeating transmission loads a clean mask and preserves the packed frame and previous result',()=>{
  const tunnel=atTunnel(act(freshShift(),['label',0]));
  const received=act(tunnel,['mask',5],'transmit','arrive','reveal','arrive');
  const repeated=act(received,'repeat-test');
  assert.equal(repeated.phase,'tunnel');
  assert.equal(repeated.mask,blankMask);
  assert.equal(repeated.previousMask,'000001000');
  assert.equal(repeated.label,tunnel.label);
  assert.equal(repeated.data,tunnel.data);
  assert.deepEqual(results(repeated).previous,results(received).received);
  const oldSave={...freshShift(),phase:'dispatch',mask:'000001000'};
  delete oldSave.previousMask;
  assert.equal(restoreShift(oldSave).previousMask,null);
  assert.equal(act(restoreShift(oldSave),'arrive').mask,blankMask);
});

test('a multiple of the generator preserves either a zero or a nonzero remainder',()=>{
  const standard=results(freshShift());
  assert.equal(standard.expected.remainder,'100');
  assert.deepEqual(standard.retry,{frame:'110011001',remainder:'000'});
  assert.deepEqual(activeBits(generatorMask),[5,6,8]);
  const manual=results(act(freshShift(),['label',0]));
  assert.equal(manual.sent.remainder,'100');
  assert.equal(manual.retry.remainder,manual.sent.remainder);
  assert.equal(manual.pattern.remainder,'000');
});

test('audit guesses and masks persist, incorrect guesses proceed, and invalid saves reset',()=>{
  const setup=act(atTunnel(freshShift()),'transmit','arrive','reveal','arrive','send-again');
  const state=act(setup,['preset',blankMask],['auditMask',3],'test-again','arrive','reveal','open-audit','arrive',['marked',2]);
  assert.equal(state.phase,'audit');
  assert.notEqual(state.marked,state.auditMask);
  assert.deepEqual(scoreAudit(generatorMask,'010001000'),{correct:[5],missed:[6,8],extra:[1]});
  assert.deepEqual(scoreAudit(blankMask,blankMask),{correct:[],missed:[],extra:[]});
  assert.deepEqual(restoreShift(JSON.parse(JSON.stringify(state))),state);
  assert.equal(act(state,'compare','arrive').phase,'confirmed');
  assert.deepEqual(restoreShift({...state,mask:'<invalid>'}),freshShift());
  assert.deepEqual(restoreShift({...state,data:110010}),freshShift());
  assert.deepEqual(restoreShift('audit'),freshShift());
});

test('demo scenarios run immediately with correct CRC and wait for an explicit reveal',()=>{
  const expected={normal:[0,false],single:[1,true],burst:[3,true],undetected:[3,false]};
  for(const [id,scenario] of Object.entries(scenarios)) {
    const state=act(freshShift(),['data',0],['label',0],['scenario',id]);
    assert.equal(state.phase,'interference');
    assert.equal(state.mask,scenario.mask);
    assert.equal(state.scenario,id);
    assert.equal(results(state).sent.remainder,'000');
    assert.deepEqual([activeBits(state.mask).length,rejected(results(state).received)],expected[id]);
    const awaiting=act(state,'arrive',['predict','clear']);
    assert.equal(awaiting.phase,'predictFirst');
    assert.equal(awaiting.prediction,false);
    assert.equal(shift(awaiting,'arrive'),awaiting);
    assert.deepEqual(restoreShift(JSON.parse(JSON.stringify(awaiting))),awaiting);
    assert.equal(act(awaiting,'reveal','arrive').phase,'detected');
    assert.deepEqual(shift(state,'restart'),freshShift());
  }
});
