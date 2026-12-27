import { readFileSync } from 'node:fs';
let data = readFileSync(process.argv[2]);
if (data.length >= 3 && data[0]===0xef && data[1]===0xbb && data[2]===0xbf) data = data.subarray(3);
const decoder = new TextDecoder('utf-8', { fatal: true });
let start = 0; const out = [];
for (let i = 0; i <= data.length; i++) {
  if (i === data.length || data[i] === 0x0a) {
    let line = data.subarray(start, i);
    if (line.length > 0 && line[line.length-1] === 0x0d) line = line.subarray(0, line.length-1);
    if (line.length > 0) {
      try {
        const v = JSON.parse(decoder.decode(line));
        if (v !== null && typeof v === 'object' && !Array.isArray(v)) {
          out.push(line); out.push(Buffer.from('\n'));
        }
      } catch {}
    }
    start = i + 1;
  }
}
process.stdout.write(Buffer.concat(out));
