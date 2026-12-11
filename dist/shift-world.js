import { createRenderer } from './warehouse-renderer.js';
import { phases, results, activeBits, rejected as detectsError } from './shift-engine.js';

const ink='#1e2633', iron='#374354', rim='#677381', pale='#e3ebec';
const warm='#ffac6c', ice='#87dfff', green='#aeeec6', danger='#ed7257';
const segmentColors=[warm,ice,green];
const hardware=[];
const add=(...args)=>hardware.push(args);
const clamp=n=>Math.max(0,Math.min(1,n));
const mix=(a,b,s)=>a+(b-a)*s;
const point=(a,b,s)=>a.map((value,i)=>mix(value,b[i],s));
const ease=n=>clamp(n)**2*(3-2*clamp(n));
const onBelt=x=>[x,-.45];

const printer=onBelt(-9.4), tunnel=onBelt(-3.95), firstScan=onBelt(2.68);
const inspectionTray=[4.62,1.69], firstClear=onBelt(4.62), secondStart=onBelt(2.02), auditScan=onBelt(7.29);
const desk=[10.40,.14], quarantined=[12.55,1.73], exit=onBelt(13.28);

// Warehouse shell and overhead lights.
for(let x=-16;x<=18;x+=2.2) for(let z=-4.25;z<=5.5;z+=2.15) {
  add(x,-.12,z,2.19,.19,2.139,Math.round((x+z)*.45)%2?'#38414a':'#434c55');
}
add(.4,2.3,-4.96,37,4.63,.22,'#364151');
add(.4,.46,-4.81,37,.99,.12,'#222e3b');
add(.4,4.46,-1.27,37,.15,7.36,'#282f38');
for(let x=-15.5;x<19;x+=3.1) {
  add(x,2.14,-4.82,.23,4.29,.27,rim);
  add(x,4.27,-.45,.19,.29,8.5,iron);
  const light=x<-5?warm:x<6?ice:green;
  add(x+.85,4.13,-.32,1.66,.15,.39,'#313641');
  add(x+.85,4.045,-.32,1.46,.027,.24,pale,0,1);
  add(x+.85,4.066,-.13,1.49,.027,.04,light,0,1);
}
for(let x=-9.7;x<14;x+=.52) {
  add(x,.008,2.82,.25,.014,.065,x<-.8?'#f4a656':x<7?'#80b9d1':'#a5bbab',-.31,.78);
}

// Main conveyor bed and inspection branches.
add(-.75,.58,-.45,29.2,.25,1.7,ink);
for(const z of [-1.28,.37]) {
  add(-.75,.77,z,29.25,.16,.123,iron);
  add(-.75,.84,z,29.25,.034,.126,rim);
  for(let x=-14;x<14;x+=2.0) {
    add(x,.31,z,.143,.62,.123,iron);
    add(x,.76,z+.065,.31,.058,.027,x<-4.0?warm:x<6.5?ice:green,0,.88);
  }
}
for(const [x,z] of [inspectionTray,quarantined]) {
  add(x,.50,z,2.3,.23,1.63,'#762f2c');
  add(x,.63,z,2.25,.06,1.59,'#a74f43');
  add(x+1.13,.70,z,.121,.29,1.62,danger,0,.5);
  for(const side of [-.77,.77]) add(x,.72,z+side,2.30,.25,.065,danger,0,.65);
}

// Packing shelves and label machine.
for(const x of [-13.0,-10.50,-7.80]) {
  for(const dx of [-.93,.93]) add(x+dx,1.53,-3.57,.16,3.05,.79,'#745846');
  for(const y of [.28,1.12,1.98,2.92]) add(x,y,-3.54,2.05,.10,.82,'#9f7960');
  for(const [u,y,w,h] of [[-.46,1.43,.64,.52],[.34,.62,.80,.60],[.38,2.35,.66,.58]]) {
    add(x+u,y,-3.52,w,h,.55,'#bc8860');
    add(x+u,y+.015,-3.232,w*.50,.11,.02,'#f0d6b2');
  }
}
add(-9.45,1.15,-1.65,1.32,1.26,.83,'#966255');
add(-9.45,1.70,-1.63,1.26,.16,.86,'#ed9d61');
add(-9.45,1.44,-1.213,.81,.10,.027,'#121a20');
add(-9.45,1.49,-1.192,.76,.027,.020,warm,0,.95);

// Transmission enclosure, inspection scanners, and the archive cabinet wall.
function scannerModel(x,tone) {
  for(const z of [-1.26,.37]) {
    add(x,1.48,z,.31,1.61,.22,iron);
    add(x-.152,1.49,z-.018,.038,1.14,.067,tone,0,.91);
  }
  add(x,2.27,-.45,.34,.23,1.83,iron);
  add(x,2.13,-.45,.14,.031,1.51,tone,0,1);
}
for(const x of [-4.3,-1.49,.75]) {
  for(const z of [-2.02,.67]) {
    add(x,1.72,z,.22,3.40,.25,'#324453');
    add(x-.114,1.87,z,.021,2.21,.085,'#6989a1',0,.61);
  }
  add(x,3.37,-.66,.26,.18,2.95,'#324453');
  add(x,3.265,-.66,.072,.034,2.45,ice,0,.87);
}
scannerModel(firstScan[0],ice);
scannerModel(auditScan[0],green);
for(const x of [8.75,10.54,12.33,14.12]) {
  add(x,1.52,-3.76,1.59,3.04,.81,'#435357');
  for(let i=0;i<6;i++) {
    const y=.30+i*.44;
    add(x,y,-3.327,1.44,.38,.074,i%2?'#536968':'#495f61');
    add(x,y+.057,-3.274,.49,.058,.027,'#a4bfb5',0,.66);
  }
}
add(10.1,.61,.10,2.63,.60,1.57,'#344f51');
add(10.1,.849,.10,2.59,.09,1.51,'#73938c');
add(10.44,1.35,-1.64,2.89,1.23,.36,'#263c42');
for(const dx of [-.72,.72]) {
  add(10.44+dx,1.42,-1.449,1.23,.81,.039,'#3d7b74',0,.61);
  for(let i=0;i<5;i++) add(10.18+dx,1.66-i*.09,-1.414,.39+i%3*.16,.022,.020,green,0,.79);
}

function packageModel(box,[x,z],{label=true,hop=0}={}) {
  const y=mix(1.21,.99,ease((z-.50)/1.0))+hop;
  box(x,y,z,1.05,.75,.89,'#bc8959');
  box(x,y+.379,z,.13,.021,.89,'#e0b380');
  box(x,y-.21,z+.450,.96,.045,.018,'#956042');
  if(label) {
    box(x,y+.08,z+.455,.57,.29,.026,'#fff0ce',0,.91);
    for(let i=0;i<8;i++) box(x-.18+i*.047,y+.10,z+.475,i%3?.015:.024,.115,.014,'#29383d');
  }
  return [x,y+.62,z+.05];
}

function route(phase,t,firstStop,lastStop) {
  switch(phase) {
    case 'label': case 'printing': return printer;
    case 'dispatch': return point(printer,tunnel,t);
    case 'tunnel': return tunnel;
    case 'interference': return point(tunnel,firstScan,t);
    case 'predictFirst': return firstScan;
    case 'firstSort': return point(firstScan,firstStop,t);
    case 'detected': case 'auditSetup': return firstStop;
    case 'resend': return point(secondStart,auditScan,t);
    case 'predictRetry': case 'undetected': return auditScan;
    case 'toAudit': return point(auditScan,desk,t);
    case 'audit': case 'comparing': case 'confirmed': return desk;
    case 'quarantine': return point(desk,lastStop,t);
    case 'complete': return lastStop;
  }
}

const transfers=new Set(['dispatch','interference','firstSort','resend','toAudit','quarantine']);
const afterRetry=new Set(['resend','predictRetry','undetected','toAudit','audit','comparing','confirmed','quarantine','complete']);
const signs=[[-8.3,3.11,-3.07],[-1.42,3.33,-4.75],[9.47,3.16,-3.22]];

function instrumentContent(phase,progress,state,records) {
  if(state.guided&&phase==='label') return {label:'Data menunggu dihitung',value:state.data,at:[-9.45,2.10,-1.19]};
  if(state.guideStep==='packed') return {label:'CRC sudah ditempel',value:state.label,at:[-9.45,2.10,-1.19]};
  if(phase==='label'||phase==='printing') return {label:phase==='label'?'Label siap cetak':'Label dicetak',value:state.label,at:[-9.45,2.10,-1.19]};
  if(phase==='interference'&&records.changes.length&&progress>=.10&&progress<.56) {
    const bits=records.changes;
    const value=bits.map(i=>`${i+1}·${records.sent.frame[i]}→${records.received.frame[i]}`).join('  ');
    return {label:'Posisi bit yang berubah',value};
  }
  if(phase==='predictFirst'||phase==='predictRetry') return {label:state.scanning?'Memeriksa frame':'Penerima siap memeriksa',value:state.scanning?'XOR · 1101':'?'};
  if(phase==='firstSort'||phase==='detected') return {label:'Pemindai CRC',value:records.received.remainder,alert:records.firstDetected};
  if(phase==='undetected') return {label:'Pemindai CRC',value:records.retry.remainder,alert:records.auditDetected};
  return null;
}

function place(node,spot,width,height) {
  node.hidden=!spot||spot[0]<.065||spot[0]>.935||spot[1]<.14||spot[1]>.78;
  if(!node.hidden) {
    node.style.left=`${spot[0]*width}px`;
    node.style.top=`${spot[1]*height}px`;
  }
}

export function shiftWorld() {
  let canvas=document.createElement('canvas');
  canvas.setAttribute('aria-hidden','true');
  let render;
  try { render=createRenderer(canvas); } catch {
    const fallback=canvas.cloneNode();
    try {render=createRenderer(fallback,true); canvas=fallback;} catch {return scene=>{scene.classList.add('no-3d');return ()=>{};};}
  }
  return scene=>{
    if(canvas.parentElement!==scene) scene.prepend(canvas);
    const tag=scene.querySelector('.world-package');
    const holdTag=scene.querySelector('.held-parcel');
    const sign=scene.querySelector('.wall-sign');
    const glow=scene.querySelector('.scan-glow');
    const instrument=scene.querySelector('.world-instrument');
    const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
    let previous, outcome, instrumentText;
    return (state,age)=>{
      if(state!==previous) {
        previous=state;
        const {sent,received,retry}=results(state);
        outcome={sent,received,retry,firstDetected:detectsError(received),auditDetected:detectsError(retry),changes:activeBits(state.mask),held:detectsError(retry)||state.auditMask.includes('1')};
      }
      const {phase}=state;
      const {firstDetected,auditDetected,changes,held}=outcome;
      const firstStop=firstDetected?inspectionTray:firstClear;
      const lastStop=held?quarantined:exit;
      const width=scene.clientWidth,height=canvas.clientHeight;
      if(!width||!height) return;
      const {duration}=phases[phase];
      const area=state.worldArea??phases[phase].area;
      const progress=reduced?1:clamp(age/(duration||1));
      const pace=ease(progress);
      const [x,z]=route(phase,pace,firstStop,lastStop);
      const mobile=matchMedia('(max-width: 700px)').matches;
      const cameraX=phase==='resend'?mix(firstStop[0],auditScan[0],pace):x;
      const cameraZ=phase==='resend'?mix(firstStop[1],auditScan[1],pace):z;
      const detail=['printing','comparing'].includes(phase)?Math.sin(progress*Math.PI):0;
      const move=transfers.has(phase)&&!reduced;
      const sway=move?Math.sin(progress*Math.PI)*Math.sin(age/85)*.022:0;
      render.begin({width,height,eye:[cameraX-3.13+detail*.28,2.06+sway,(mobile?3.74:4.33)+cameraZ*.45-detail*.34],target:[cameraX+.88,state.guided?.72:1.51,(mobile?-.51:-.30)+cameraZ*.27]});
      const {box,project}=render;
      for(const model of hardware) box(...model);
      const tone=segmentColors[area];
      for(let i=0;i<103;i++) {
        const roll=-15.0+i*.286+(move?(age*.0016)%.286:0);
        const lit=move&&Math.abs(roll-x)<2.7&&i%9===Math.floor(age/97)%9;
        box(roll,.747,-.45,.15,.115,1.53,lit?tone:i%2?'#677684':'#556372',0,lit?.65:0);
      }
      const flag=['firstSort','detected','auditSetup'].includes(phase)&&firstDetected||phase==='undetected'&&auditDetected||['quarantine','complete'].includes(phase)&&held;
      const light=flag?danger:tone;
      const scanLift=auditDetected?0:.67;
      let gateLift=0;
      if(phase==='undetected') gateLift=scanLift;
      if(phase==='toAudit') gateLift=mix(scanLift,.67,ease(progress*2.3));
      if(['audit','comparing','confirmed','quarantine','complete'].includes(phase)) gateLift=.67;
      box(8.40,1.48,-1.38,.16,1.37,.18,iron);
      box(8.40,2.15,-1.38,.26,.17,.24,light,0,.95);
      box(8.40,1.21+gateLift,-.42,.09,.13,1.91,light,0,.70);
      const seesRetry=afterRetry.has(phase);
      const parked=seesRetry&&firstDetected&&Math.abs(x-firstStop[0])<4.5?packageModel(box,firstStop):null;
      const hop=phase==='interference'&&changes.length&&progress<.29?Math.sin(progress/.29*Math.PI)*.085:0;
      const anchor=packageModel(box,[x,z],{label:phase!=='label'&&(phase!=='printing'||progress>.67),hop});
      if(phase==='printing'&&progress<=.72) {
        const s=ease(progress/.72);
        box(mix(-9.45,x,s),mix(1.44,1.30,s)+Math.sin(s*Math.PI)*.07,mix(-1.16,z+.457,s),.57,.29,.024,'#fff0ce',0,1);
      }
      const scanning=state.scanning||phase==='interference'&&pace>.78||phase==='resend'&&pace>.76||phase==='comparing';
      if(scanning) {
        const sweep=mix(-.49,.49,(age%620)/620);
        box(x+sweep,1.594,z,.027,.022,.875,tone,0,1);
        box(x+sweep,1.18,z+.455,.026,.70,.022,tone,0,1);
      }
      render.end();
      place(sign,project(...signs[area]),width,height);
      place(glow,scanning?project(x,1.42,z+.44):null,width,height);
      tag.textContent=['detected','auditSetup'].includes(phase)?firstDetected?'DITAHAN':'LOLOS PEMINDAI':phase==='complete'?held?'DI KARANTINA':'DITERUSKAN':seesRetry?'KIRIMAN ULANG':'PAKET DATA';
      tag.classList.toggle('is-held',flag);
      const display=instrumentContent(phase,progress,state,outcome);
      if(display) {
        const text=`${display.label}\n${display.value}`;
        if(text!==instrumentText) {
          instrumentText=text;
          instrument.textContent=text;
        }
        instrument.classList.toggle('is-held',Boolean(display.alert));
      }
      const packageSpot=project(...anchor);
      const displaySpot=display?display.at?project(...display.at):packageSpot:null;
      place(instrument,displaySpot,width,height);
      place(tag,(!display||display.at)?packageSpot:null,width,height);
      place(holdTag,parked?project(...parked):null,width,height);
    };
  };
}
