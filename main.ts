// JSONL object filter: keep only lines that parse as a single top-level
// JSON object, writing the original bytes unchanged followed by \n.
// Handles a leading UTF-8 BOM, CRLF line endings, a final line without
// a trailing newline, and drops invalid UTF-8 or malformed JSON lines.
// Grader I/O: no argument, read the only /input/<id>.in and write
// /output/<id>.out (MAKEFUN_INPUT_DIR / MAKEFUN_OUTPUT_DIR override),
// and write nothing to stdout: the grader does not read it, so a large
// answer written there fills the pipe and blocks the run to its cap.
// With a path argument, read it and write the result to stdout.
import { readFileSync, readdirSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
let inName = null;
let data;
if (process.argv[2]) {
  data = readFileSync(process.argv[2]);
} else {
  const inputDir = process.env.MAKEFUN_INPUT_DIR ?? '/input';
  const files = readdirSync(inputDir).filter((f) => f.endsWith('.in')).sort();
  inName = files[0];
  data = readFileSync(join(inputDir, inName));
}
if (data.length >= 3 && data[0] === 0xef && data[1] === 0xbb && data[2] === 0xbf) {
  data = data.subarray(3);
}
const decoder = new TextDecoder('utf-8', { fatal: true });
const newline = Buffer.from('\n');
const out = [];
let start = 0;
while (start <= data.length) {
  let end = data.indexOf(0x0a, start);
  if (end === -1) end = data.length;
  const line = data.subarray(start, end);
  // Only a line whose first non-whitespace byte is '{' can be an object;
  // JSON whitespace is space, tab and CR here (LF ends the line).
  let i = 0;
  while (i < line.length && (line[i] === 0x20 || line[i] === 0x09 || line[i] === 0x0d)) i++;
  if (i < line.length && line[i] === 0x7b) {
    try {
      const v = JSON.parse(decoder.decode(line));
      if (v !== null && typeof v === 'object' && !Array.isArray(v)) {
        out.push(line); out.push(newline);
      }
    } catch {}
  }
  if (end === data.length) break;
  start = end + 1;
}
const result = Buffer.concat(out);
if (inName) {
  const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
  mkdirSync(outputDir, { recursive: true });
  writeFileSync(join(outputDir, inName.slice(0, -3) + '.out'), result);
} else {
  process.stdout.write(result);
}
