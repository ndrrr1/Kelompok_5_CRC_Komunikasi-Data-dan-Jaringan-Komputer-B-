import {freshShift,results} from './shift-engine.js';

export const guideSteps={
  intro:{area:0,world:'label'},
  data:{area:0,world:'label',action:'encode',next:'encoding'},
  encoding:{area:0,world:'printing',duration:2000,next:'packed'},
  packed:{area:0,world:'printing',action:'send',next:'travel'},
  travel:{area:1,world:'dispatch',duration:2300,next:'noise'},
  noise:{area:1,world:'tunnel',action:'noise',next:'glitch'},
  glitch:{area:1,world:'interference',duration:1300,next:'changed'},
  changed:{area:1,world:'interference',action:'continue',next:'arrival'},
  arrival:{area:1,world:'interference',duration:2300,next:'guess'},
  guess:{area:2,world:'predictFirst'},
  scanning:{area:2,world:'predictFirst',duration:1800,next:'sorting'},
  sorting:{area:2,world:'firstSort',duration:1250,next:'result'},
  result:{area:2,world:'detected',action:'understand',next:'reflection'},
  reflection:{area:2,world:'detected'},
  done:{area:2,world:'detected'}
};
export const freshGuide=()=>({step:'intro',prediction:null,answer:null});
export function restoreGuide(saved){
  if(!saved||!Object.hasOwn(guideSteps,saved.step)) return freshGuide();
  if(![null,'detected','clear'].includes(saved.prediction)||![null,'detect','repair','certain'].includes(saved.answer)) return freshGuide();
  if(['scanning','sorting','result','reflection','done'].includes(saved.step)&&saved.prediction===null) return freshGuide();
  if(saved.step==='done'&&saved.answer===null) return freshGuide();
  return {step:saved.step,prediction:saved.prediction,answer:saved.answer};
}
export function guideAction(state,action,value){
  if(action==='restart') return freshGuide();
  if(state.step==='intro'&&action==='start') return {...freshGuide(),step:'data'};
  if(state.step==='guess'&&action==='predict'&&['detected','clear'].includes(value)) return {...state,prediction:value,step:'scanning'};
  if(state.step==='reflection'&&action==='answer'&&['detect','repair','certain'].includes(value)) return {...state,answer:value,step:'done'};
  const step=guideSteps[state.step];
  if(step.next&&action===(step.duration?'arrive':step.action)) return {...state,step:step.next};
  return state;
}
export function guideWorldState(state){
  const step=guideSteps[state.step];
  const disturbed=Object.keys(guideSteps).indexOf(state.step)>=Object.keys(guideSteps).indexOf('glitch');
  return {...freshShift(),phase:step.world,mask:disturbed?'000001000':'000000000',worldArea:step.area,guideStep:state.step,scanning:state.step==='scanning',guided:true};
}
export const guideResults=state=>results(guideWorldState(state));
// Keep the camera moving forward on the SAME route; a reading pause never resets the parcel.
export function guideWorldAge(step,elapsed){
  const fraction=Math.min(1,Math.max(0,elapsed/(guideSteps[step].duration||1)));
  if(step==='encoding') return fraction*1200;
  if(step==='packed') return 1200;
  if(step==='travel') return fraction*2050;
  if(step==='glitch') return fraction*.3*2300;
  if(step==='changed') return .3*2300;
  if(step==='arrival') return (.3+.7*fraction)*2300;
  return elapsed;
}
