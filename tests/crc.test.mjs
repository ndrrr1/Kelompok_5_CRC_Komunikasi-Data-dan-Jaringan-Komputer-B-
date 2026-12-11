import assert from 'node:assert/strict';
import {encode,divide,validate,polynomial} from '../dist/crc.js';
import {isCorrect,quizQuestions} from '../dist/content.js';
assert.equal(quizQuestions.length,10);
assert.equal(quizQuestions.find(q=>q.topic==='Hitung sisa CRC').a,encode('101','111').remainder);
assert.equal(new Set(quizQuestions.map(q=>q.type)).size,5);
for(const q of quizQuestions) assert.ok(isCorrect(q,q.a));
assert.equal(encode('110010','1101').remainder,'100');
assert.equal(encode('11010111','1101').remainder,'001');
assert.equal(divide('110011100','1101').remainder,'101');
assert.equal(divide('110011001','1101').remainder,'000');
assert.equal(polynomial('10011'),'x⁴ + x + 1');
for(const [d,g] of [['','11'],['10a','101'],['10','011'],['10','110'],['10','1'],['1'.repeat(25),'101']])assert.ok(validate(d,g));
function independent(bits,g){let d=BigInt('0b'+bits),p=BigInt('0b'+g);while(d!==0n&&d.toString(2).length>=g.length)d^=p<<BigInt(d.toString(2).length-g.length);return d.toString(2).padStart(g.length-1,'0');}
let checked=0;
for(let len=1;len<=8;len++)for(let v=0;v<2**len;v++)for(const g of ['11','101','111','1011','1101','10011','100000111']){
 const d=v.toString(2).padStart(len,'0'),r=encode(d,g);
 assert.equal(r.remainder,independent(r.padded,g));
 assert.equal(r.remainder.length,g.length-1);
 assert.equal(divide(r.frame,g).remainder,'0'.repeat(g.length-1));
 for(let bit=0;bit<r.frame.length;bit++){
  const damaged=[...r.frame];damaged[bit]=damaged[bit]==='0'?'1':'0';
  assert.match(divide(damaged.join(''),g).remainder,/1/);
 }
 const mask='0'.repeat(r.frame.length-g.length)+g;
 const undetected=[...r.frame].map((b,i)=>String(Number(b)^Number(mask[i]))).join('');
 assert.notEqual(undetected,r.frame);assert.equal(divide(undetected,g).remainder,'0'.repeat(g.length-1));
 checked++;
}
console.log(`PASS: ${checked} CRC data/generator combinations; independent BigInt comparison; all single-bit changes; undetected generator masks; question banks.`);
