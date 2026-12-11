import {test} from 'node:test';
import assert from 'node:assert/strict';
import {calculateCRC,divisionRows,verticalDivision,calculationResult,calculatorButton} from '../dist/crc-calculation.js';
test('calculator distinguishes sender padding from receiver verification',()=>{
  const sender=calculateCRC('110010','1101');
  assert.equal(sender.dividend,'110010000');assert.equal(sender.remainder,'100');assert.equal(sender.frame,'110010100');
  const receiver=calculateCRC(sender.frame,'1101','receiver');
  assert.equal(receiver.dividend,sender.frame);assert.equal(receiver.remainder,'000');
  assert.equal(calculateCRC('110011100','1101','receiver').remainder,'101');
  assert.equal(calculateCRC('110011001','1101','receiver').remainder,'000');
});
test('vertical operands are aligned to their column and each shown XOR yields the next line',()=>{
  for(const data of ['1','0','110010','1011101','111111111111111111111111'])for(const gen of ['11','101','1101','100000111']){
    const record=calculateCRC(data,gen);let previous=record.dividend;
    for(const row of divisionRows(record)){
      assert.equal(row.before,previous);assert.equal(row.operandFull.length,previous.length);
      assert.equal(row.operandFull.slice(row.position,row.position+gen.length),row.active?gen:'0'.repeat(gen.length));
      const expected=(BigInt('0b'+previous)^BigInt('0b'+row.operandFull)).toString(2).padStart(previous.length,'0');
      assert.equal(row.after,expected);previous=row.after;
    }
    assert.equal(previous.slice(-record.degree),record.remainder);
    assert.equal(calculateCRC(record.frame,gen,'receiver').remainder,'0'.repeat(record.degree));
  }
});
test('invalid input never computes a stale result; whitespace is accepted and leading zeros are preserved',()=>{
  for(const [data,gen,mode] of [['','1101'],['11002','1101'],['1'.repeat(25),'1101'],['1','01'],['1','1100'],['1','1'],['1','1111111111'],['101','1101','receiver'],['1'.repeat(33),'1101','receiver'],['101','1101','other']])assert.ok(calculateCRC(data,gen,mode).error);
  const r=calculateCRC(' 00 110010 ',' 1101 ');assert.equal(r.input,'00110010');assert.equal(r.dividend,'00110010000');
});
test('render includes zero-leading skip steps, a full vertical trace, and safe editable input attributes',()=>{
  const record=calculateCRC('110010','1101');const html=verticalDivision(record);
  assert.equal((html.match(/class="xor-step(?: xor-skip)?"/g)||[]).length,record.steps.length);
  assert.ok(html.includes('bit awal 0, lewati'));assert.ok(html.includes('Sisa akhir'));assert.ok(html.includes('bit datanya tidak dipindah'));
  assert.ok(calculationResult(calculateCRC('110010100','1101','receiver')).includes('tidak menambahkan nol lagi'));
  assert.ok(!calculatorButton({input:'"><script>alert(1)</script>'}).includes('<script>'));
});
