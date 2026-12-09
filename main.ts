import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";

// Fastest word-length histogram in Node 22.
// Reads the single case file from /input, writes the histogram to /output.
// A word is a maximal run of ASCII letters (A-Z, a-z); every other byte
// is a separator. Output: one "length count" line per length that occurs,
// ascending by length; empty file when there is no word.
//
// Speed: one branchless pass over the bytes. IS[b] is 1 for a letter,
// 0 otherwise, so per byte the run length and the histogram update are
// pure arithmetic -- no branch on letter/separator, and the count for
// the length that just ended is folded in at the same time (length 0
// absorbs the spurious increments from consecutive separators and is
// never printed). The histogram grows only at 64 KiB block boundaries,
// where the current run plus the next block is guaranteed to fit, so
// the hot loop carries no growth check at all.
const IS = new Uint8Array(256);
for (let c = 65; c <= 90; c++) IS[c] = 1;
for (let c = 97; c <= 122; c++) IS[c] = 1;
const files = readdirSync("/input");
const buf = readFileSync("/input/" + files[0]);
const n = buf.length;
let counts = new Uint32Array(1024);
let len = 0;
const BLOCK = 65536;
for (let base = 0; base < n; base += BLOCK) {
  const end = base + BLOCK < n ? base + BLOCK : n;
  if (len + (end - base) >= counts.length) {
    const grown = new Uint32Array((len + (end - base)) * 2 + 16);
    grown.set(counts);
    counts = grown;
  }
  for (let i = base; i < end; i++) {
    const is = IS[buf[i]];
    counts[len] += 1 - is;
    len = len * is + is;
  }
}
counts[len] += 1; // flush a word that ends at the last byte (len 0: no-op, length 0 is never printed)
let maxLen = counts.length - 1;
while (maxLen > 0 && counts[maxLen] === 0) maxLen--;
let out = "";
for (let l = 1; l <= maxLen; l++) {
  const c = counts[l];
  if (c) out += l + " " + c + "\n";
}
mkdirSync("/output", { recursive: true });
writeFileSync("/output/" + files[0].replace(/\.in$/, ".out"), out);
