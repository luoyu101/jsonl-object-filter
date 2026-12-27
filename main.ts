// JSONL object filter: keep only lines that parse as a single top-level
// JSON object, writing the original bytes unchanged followed by \n.
// Handles a leading UTF-8 BOM, CRLF line endings, a final line without
// a trailing newline, and drops invalid UTF-8 or malformed JSON lines.
import { readFileSync } from 'node:fs';
let data = readFileSync(process.argv[2]);
if (data.length >= 3 && data[0]===0xef && data[1]===0xbb && data[2]===0xbf) data = data.subarray(3);
const decoder = new TextDecoder('utf-8', { fatal: true });
const newline = Buffer.from('\n');
let start = 0; const out = [];
for (let i = 0; i <= data.length; i++) {
  if (i === data.length || data[i] === 0x0a) {
    let line = data.subarray(start, i);
    if (line.length > 0 && line[line.length-1] === 0x0d) line = line.subarray(0, line.length-1);
    if (line.length > 0) {
      try {
        const v = JSON.parse(decoder.decode(line));
        if (v !== null && typeof v === 'object' && !Array.isArray(v)) {
          out.push(line); out.push(newline);
        }
      } catch {}
    }
    start = i + 1;
  }
}
process.stdout.write(Buffer.concat(out));
