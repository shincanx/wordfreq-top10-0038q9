// Fastest top-10 word frequency (Node, standard library only).
//
// Words are lowercase a-z separated by whitespace (every byte <= 32).
// A word of at most 11 letters packs exactly into one float64 as a
// base-27 number (digits 1..26, value < 27^11 < 2^53), so counting
// needs no per-word strings: scan the bytes two at a time through a
// 65536-entry pair table, collect the packed codes, then count them
// in an open-addressing table whose key and count sit side by side
// in one Float64Array. Words longer than 11 letters (rare) fall
// back to a string Map. Only the top-10 candidates are decoded.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';

const inDir = process.env.MAKEFUN_INPUT_DIR || '/input';
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
const name = readdirSync(inDir).find((f) => f.endsWith('.in')) || readdirSync(inDir)[0];
const buf = readFileSync(inDir + '/' + name);
const b = new Uint8Array(buf.buffer, buf.byteOffset, buf.length);

// Pair table: raw uint16 of two letters -> (x-96)*27 + (y-96), else -1.
const pair = new Int32Array(65536).fill(-1);
const le = new Uint16Array(new Uint8Array([1, 0]).buffer)[0] === 1;
for (let x = 97; x < 123; x++)
  for (let y = 97; y < 123; y++)
    pair[le ? (y << 8) | x : (x << 8) | y] = (x - 96) * 27 + (y - 96);

let codes = new Float64Array((b.length >> 2) + 16);
let nw = 0;
const long = new Map();
let code = 0;

// Scan: pair-at-a-time fast path, byte fallback around whitespace.
// The emit step is inlined at each word boundary: a packed code
// below 27^11 is at most 11 letters and exact; anything larger is
// a longer word and goes to the string Map by rescanning backwards.
let start = 0;
if (buf.byteOffset & 1) { // keep the uint16 view aligned
  const c = b[0];
  if (c > 32) code = c - 96;
  start = 1;
}
const u16 = new Uint16Array(buf.buffer, buf.byteOffset + start, (b.length - start) >> 1);
for (let j = 0; j < u16.length; j++) {
  const v = pair[u16[j]];
  if (v >= 0) {
    code = code * 729 + v;
    continue;
  }
  const i = start + j * 2;
  for (let k = 0; k < 2; k++) {
    const c = b[i + k];
    if (c > 32) code = code * 27 + (c - 96);
    else if (code) {
      if (code < 5559060566555523) {
        if (nw === codes.length) {
          const next = new Float64Array(codes.length * 2);
          next.set(codes);
          codes = next;
        }
        codes[nw++] = code;
      } else {
        let s = i + k - 1;
        while (s > 0 && b[s - 1] > 32) s--;
        const w = buf.toString('latin1', s, i + k);
        long.set(w, (long.get(w) || 0) + 1);
      }
      code = 0;
    }
  }
}
if ((b.length - start) & 1) {
  const c = b[b.length - 1];
  if (c > 32) code = code * 27 + (c - 96);
  else if (code) {
    if (code < 5559060566555523) {
      if (nw === codes.length) {
        const next = new Float64Array(codes.length * 2);
        next.set(codes);
        codes = next;
      }
      codes[nw++] = code;
    } else {
      let s = b.length - 2;
      while (s > 0 && b[s - 1] > 32) s--;
      const w = buf.toString('latin1', s, b.length - 1);
      long.set(w, (long.get(w) || 0) + 1);
    }
    code = 0;
  }
}
if (code) {
  if (code < 5559060566555523) {
    if (nw === codes.length) {
      const next = new Float64Array(codes.length * 2);
      next.set(codes);
      codes = next;
    }
    codes[nw++] = code;
  } else {
    let s = b.length - 1;
    while (s > 0 && b[s - 1] > 32) s--;
    const w = buf.toString('latin1', s, b.length);
    long.set(w, (long.get(w) || 0) + 1);
  }
}

// Count packed codes in an interleaved open-addressing table.
let size = 1 << 15;
while (size < (b.length >> 4) && size < (1 << 19)) size <<= 1;
let mask2 = size * 2 - 1;
let shift = 32 - Math.log2(size);
let tab = new Float64Array(size * 2); // [key, count, key, count, ...]
let occ = new Int32Array(size);
let nocc = 0;

function grow() {
  const oldTab = tab, oldOcc = occ, oldN = nocc;
  size <<= 1;
  mask2 = size * 2 - 1;
  shift = 32 - Math.log2(size);
  tab = new Float64Array(size * 2);
  occ = new Int32Array(size);
  nocc = 0;
  for (let i = 0; i < oldN; i++) {
    const oh = oldOcc[i], cd = oldTab[oh];
    let h = (Math.imul(cd | 0, 0x9e3779b1) >>> shift) * 2;
    while (tab[h] !== 0) h = (h + 2) & mask2;
    tab[h] = cd;
    tab[h + 1] = oldTab[oh + 1];
    occ[nocc++] = h;
  }
}

for (let q = 0; q < nw; q++) {
  const cd = codes[q];
  let h = (Math.imul(cd | 0, 0x9e3779b1) >>> shift) * 2;
  while (true) {
    const k = tab[h];
    if (k === cd) { tab[h + 1]++; break; }
    if (k === 0) {
      tab[h] = cd;
      tab[h + 1] = 1;
      occ[nocc++] = h;
      if (nocc > size * 0.7) grow();
      break;
    }
    h = (h + 2) & mask2;
  }
}

// Find the 10th-largest count, decode only candidates at or above it.
// `top` stays sorted ascending via insertion (at most 10 elements,
// so this beats calling sort on every qualifying distinct word).
const top = [];
function offer(n) {
  if (top.length < 10) {
    let i = top.length;
    top.push(n);
    while (i > 0 && top[i - 1] > n) { top[i] = top[i - 1]; i--; }
    top[i] = n;
  } else if (n > top[0]) {
    let i = 0;
    while (i < 9 && top[i + 1] < n) { top[i] = top[i + 1]; i++; }
    top[i] = n;
  }
}
for (let i = 0; i < nocc; i++) offer(tab[occ[i] + 1]);
for (const n of long.values()) offer(n);
const cut = top.length === 10 ? top[0] : 0;

function decode(c) {
  let s = '';
  while (c > 0) {
    const d = c % 27;
    s = String.fromCharCode(96 + d) + s;
    c = (c - d) / 27;
  }
  return s;
}

const cand = [];
for (let i = 0; i < nocc; i++) {
  const h = occ[i];
  if (tab[h + 1] >= cut) cand.push([decode(tab[h]), tab[h + 1]]);
}
for (const e of long) if (e[1] >= cut) cand.push(e);
cand.sort((x, y) => y[1] - x[1] || (x[0] < y[0] ? -1 : 1));

const out = cand.slice(0, 10).map((e) => e[0] + ' ' + e[1]).join('\n');
writeFileSync(outDir + '/' + name.replace(/\.in$/, '.out'), out ? out + '\n' : '');
