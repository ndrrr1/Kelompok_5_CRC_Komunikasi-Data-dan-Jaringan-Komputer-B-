// Educational MSB-first polynomial CRC: zero initial register, no reflection or final XOR.
export function validate(data, generator) {
  if (!/^[01]{1,24}$/.test(data)) return 'Data harus berisi 1–24 bit, hanya angka 0 dan 1.';
  if (!/^[01]{2,9}$/.test(generator)) return 'Generator harus berisi 2–9 bit, hanya angka 0 dan 1.';
  if (generator[0] !== '1' || generator.at(-1) !== '1') return 'Generator harus diawali dan diakhiri dengan 1.';
  return '';
}
export function divide(bits, generator) {
  if (!/^[01]+$/.test(bits) || !/^1[01]*1$/.test(generator)) throw new Error('Bit atau generator tidak valid.');
  const buffer = [...bits].map(Number), divisor = [...generator].map(Number), steps = [];
  for (let i = 0; i <= buffer.length - divisor.length; i++) {
    const before = buffer.join(''), active = buffer[i] === 1;
    if (active) for (let j = 0; j < divisor.length; j++) buffer[i + j] ^= divisor[j];
    steps.push({position: i, before, after: buffer.join(''), active, operand: active ? generator : '0'.repeat(generator.length)});
  }
  return { remainder: buffer.join('').slice(-(generator.length - 1)).padStart(generator.length - 1, '0'), steps, result: buffer.join('') };
}
export function encode(data, generator) {
  const error = validate(data, generator);
  if (error) throw new Error(error);
  const padded = data + '0'.repeat(generator.length - 1), division = divide(padded, generator);
  return {...division, padded, frame: data + division.remainder};
}
export function polynomial(bits) {
  return [...bits].map((bit,i)=>bit==='1' ? (bits.length-i-1===0?'1':bits.length-i-1===1?'x':`x${superscript(bits.length-i-1)}`):null).filter(Boolean).join(' + ') || '0';
}
function superscript(n) { return String(n).split('').map(x=>'⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(x)]).join(''); }
