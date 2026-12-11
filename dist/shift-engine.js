import { divide, encode } from './crc.js';

export const generator='1101';
export const frameLength=9;
export const generatorMask='000001101';
export const blankMask='0'.repeat(frameLength);
const initialData='110010';
const validMask=value=>typeof value==='string'&&/^[01]{9}$/.test(value);

export const scenarios={
  normal:{label:'Normal',mask:blankMask},
  single:{label:'1 bit rusak',mask:'000001000'},
  burst:{label:'3 bit rusak',mask:'001110000'},
  undetected:{label:'Pola generator',mask:generatorMask}
};

export const phases={
  label:{area:0,action:'print',next:'printing'},
  printing:{area:0,duration:1200,next:'dispatch'},
  dispatch:{area:0,duration:2050,next:'tunnel'},
  tunnel:{area:1,action:'transmit',next:'interference'},
  interference:{area:1,duration:2300,next:'predictFirst'},
  predictFirst:{area:1,action:'reveal',next:'firstSort'},
  firstSort:{area:1,duration:1250,next:'detected'},
  detected:{area:1,action:'send-again',next:'auditSetup'},
  auditSetup:{area:2,action:'test-again',next:'resend'},
  resend:{area:2,duration:2600,next:'predictRetry'},
  predictRetry:{area:2,action:'reveal',next:'undetected'},
  undetected:{area:2,action:'open-audit',next:'toAudit'},
  toAudit:{area:2,duration:1770,next:'audit'},
  audit:{area:2,action:'compare',next:'comparing'},
  comparing:{area:2,duration:1530,next:'confirmed'},
  confirmed:{area:2,action:'finish',next:'quarantine'},
  quarantine:{area:2,duration:1540,next:'complete'},
  complete:{area:2,action:'restart'}
};

export function freshShift() {
  return {phase:'label',data:initialData,label:encode(initialData,generator).remainder,manualLabel:false,mask:blankMask,auditMask:generatorMask,marked:blankMask,previousMask:null,prediction:null,scenario:null};
}

export function restoreShift(saved) {
  const initial=freshShift();
  if(!saved||!Object.hasOwn(phases,saved.phase)) return initial;
  const {phase,data,label,manualLabel,mask,auditMask,marked,previousMask,prediction,scenario}=saved;
  if(typeof data!=='string'||!/^[01]{6}$/.test(data)||typeof label!=='string'||!/^[01]{3}$/.test(label)) return initial;
  if(typeof manualLabel!=='boolean'||![mask,auditMask,marked].every(validMask)) return initial;
  return {phase,data,label,manualLabel,mask,auditMask,marked,previousMask:validMask(previousMask)?previousMask:null,prediction:typeof prediction==='boolean'?prediction:null,scenario:Object.hasOwn(scenarios,scenario)?scenario:null};
}

export const activeBits=mask=>[...mask].flatMap((bit,i)=>bit==='1'?[i]:[]);
const flip=(value,index)=>value.slice(0,index)+(value[index]==='0'?'1':'0')+value.slice(index+1);
const xor=(frame,mask)=>[...frame].map((bit,i)=>bit===mask[i]?'0':'1').join('');
const check=frame=>({frame,remainder:divide(frame,generator).remainder});
export const rejected=record=>record.remainder!=='000';

export function scoreAudit(mask,marked) {
  const correct=[], missed=[], extra=[];
  for(let i=0;i<mask.length;i++) {
    if(mask[i]==='1') (marked[i]==='1'?correct:missed).push(i);
    else if(marked[i]==='1') extra.push(i);
  }
  return {correct,missed,extra};
}

export function results(state) {
  const expected=encode(state.data,generator);
  const sent=check(state.data+state.label);
  const received=check(xor(sent.frame,state.mask));
  const retry=check(xor(sent.frame,state.auditMask));
  const pattern=check(state.auditMask);
  const firstPattern=check(state.mask);
  const previous=state.previousMask===null?null:check(xor(sent.frame,state.previousMask));
  return {expected,sent,received,retry,pattern,firstPattern,previous};
}

export function shift(state,action,value) {
  const {phase}=state;
  if(action==='restart') return freshShift();
  if(action==='scenario'&&Object.hasOwn(scenarios,value)) return {...freshShift(),phase:'interference',mask:scenarios[value].mask,scenario:value};
  if(action==='predict'&&['predictFirst','predictRetry'].includes(phase)&&['detected','clear'].includes(value)) return {...state,prediction:value==='detected'};
  if(phase==='detected'&&action==='repeat-test') return {...state,phase:'tunnel',previousMask:state.mask,mask:blankMask,prediction:null,scenario:null};
  if(phase==='dispatch'&&action==='arrive') return {...state,phase:phases.dispatch.next,mask:blankMask};
  if((phase==='tunnel'&&action==='transmit')||(phase==='auditSetup'&&action==='test-again')) return {...state,phase:phases[phase].next,prediction:null};
  const {duration,next,action:expected}=phases[phase];
  if(action===(duration?'arrive':expected)) return {...state,phase:next};
  const field={label:{data:'data',label:'label'},tunnel:{mask:'mask'},auditSetup:{auditMask:'auditMask'},audit:{marked:'marked'}}[phase]?.[action];
  if(field&&Number.isInteger(value)&&value>=0&&value<state[field].length) {
    const updated={...state,[field]:flip(state[field],value)};
    if(field==='label') updated.manualLabel=true;
    if(field==='data'&&!state.manualLabel) updated.label=encode(updated.data,generator).remainder;
    return updated;
  }
  if(phase==='label'&&action==='sync-label') return {...state,manualLabel:false,label:encode(state.data,generator).remainder};
  if((phase==='tunnel'||phase==='auditSetup')&&action==='preset'&&validMask(value)) {
    const target=phase==='tunnel'?'mask':'auditMask';
    return {...state,[target]:value};
  }
  return state;
}
