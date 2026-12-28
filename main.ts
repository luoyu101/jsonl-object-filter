// JSONL object filter: keep only lines that parse as a single top-level
// JSON object, writing the original bytes unchanged followed by \n.
// Handles a leading UTF-8 BOM, CRLF line endings, a final line without
// a trailing newline, and drops invalid UTF-8 or malformed JSON lines.
// Input: the file path argument when given; otherwise the .in file in
// MAKEFUN_INPUT_DIR (or /input); otherwise stdin. Output: stdout, and
// when MAKEFUN_OUTPUT_DIR is set, the same bytes to a .out file there.
import { readFileSync, readdirSync, writeFileSync, existsSync } from 'node:fs';
import { join, basename } from 'node:path';

function readInput() {
  if (process.argv[2]) return { data: readFileSync(process.argv[2]), name: basename(process.argv[2]) };
  const dir = process.env.MAKEFUN_INPUT_DIR || '/input';
  try {
    const files = readdirSync(dir).filter((f) => f.endsWith('.in')).sort();
    if (files.length > 0) return { data: readFileSync(join(dir, files[0])), name: files[0] };
    const any = readdirSync(dir).sort();
    if (any.length > 0) return { data: readFileSync(join(dir, any[0])), name: any[0] };
  } catch {}
  return { data: readFileSync(0), name: 'input.in' };
}

const input = readInput();
let data = input.data;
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
const result = Buffer.concat(out);
process.stdout.write(result);
const outDir = process.env.MAKEFUN_OUTPUT_DIR;
if (outDir && existsSync(outDir)) {
  const outName = input.name.replace(/\.[^.]*$/, '') + '.out';
  try { writeFileSync(join(outDir, outName), result); } catch {}
}
