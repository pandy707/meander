// Reads QR codes, from a list of rows or from a camera picture. Written on its own from the reading side of the standard: it shares no code or tables
// with the maker in qr.js, so each one also checks the other. It finds size and format in the picture and repairs damage.
(function (M) {
'use strict';
const EXP = new Uint8Array(512), LOG = new Uint8Array(256); { let x = 1; for (let i = 0; i < 255; i++) { EXP[i] = EXP[i + 255] = x; LOG[x] = i; x = x * 2 ^ (x > 127 ? 285 : 0); } }
const mul = (a, b) => (a && b ? EXP[LOG[a] + LOG[b]] : 0), inv = a => EXP[255 - LOG[a]];
// [correction words per block, [[blocks, data words], ...]] as printed in the standard's table, for the sizes a share can have.
const TABLE = {
  L: { 1: [7, [[1, 19]]], 2: [10, [[1, 34]]], 3: [15, [[1, 55]]], 4: [20, [[1, 80]]], 5: [26, [[1, 108]]], 6: [18, [[2, 68]]], 7: [20, [[2, 78]]], 8: [24, [[2, 97]]], 9: [30, [[2, 116]]], 10: [18, [[2, 68], [2, 69]]], 11: [20, [[4, 81]]], 12: [24, [[2, 92], [2, 93]]], 13: [26, [[4, 107]]], 14: [30, [[3, 115], [1, 116]]], 15: [22, [[5, 87], [1, 88]]], 16: [24, [[5, 98], [1, 99]]], 17: [28, [[1, 107], [5, 108]]], 18: [30, [[5, 120], [1, 121]]], 19: [28, [[3, 113], [4, 114]]], 20: [28, [[3, 107], [5, 108]]], 21: [28, [[4, 116], [4, 117]]], 22: [28, [[2, 111], [7, 112]]], 23: [30, [[4, 121], [5, 122]]], 24: [30, [[6, 117], [4, 118]]], 25: [26, [[8, 106], [4, 107]]] },
  M: { 1: [10, [[1, 16]]], 2: [16, [[1, 28]]], 3: [26, [[1, 44]]], 4: [18, [[2, 32]]], 5: [24, [[2, 43]]], 6: [16, [[4, 27]]], 7: [18, [[4, 31]]], 8: [22, [[2, 38], [2, 39]]], 9: [22, [[3, 36], [2, 37]]], 10: [26, [[4, 43], [1, 44]]], 11: [30, [[1, 50], [4, 51]]], 12: [22, [[6, 36], [2, 37]]], 13: [22, [[8, 37], [1, 38]]], 14: [24, [[4, 40], [5, 41]]], 15: [24, [[5, 41], [5, 42]]], 16: [28, [[7, 45], [3, 46]]], 17: [28, [[10, 46], [1, 47]]], 18: [26, [[9, 43], [4, 44]]], 19: [26, [[3, 44], [11, 45]]], 20: [26, [[3, 41], [13, 42]]], 21: [26, [[17, 42]]], 22: [28, [[17, 46]]], 23: [28, [[4, 47], [14, 48]]], 24: [28, [[6, 45], [14, 46]]], 25: [28, [[8, 47], [13, 48]]] },
};
const ALIGN = { 1: [], 2: [6, 18], 3: [6, 22], 4: [6, 26], 5: [6, 30], 6: [6, 34], 7: [6, 22, 38], 8: [6, 24, 42], 9: [6, 26, 46], 10: [6, 28, 50], 11: [6, 30, 54], 12: [6, 32, 58], 13: [6, 34, 62], 14: [6, 26, 46, 66], 15: [6, 26, 48, 70], 16: [6, 26, 50, 74], 17: [6, 30, 54, 78], 18: [6, 30, 56, 82], 19: [6, 30, 58, 86], 20: [6, 34, 62, 90], 21: [6, 28, 50, 72, 94], 22: [6, 26, 50, 74, 98], 23: [6, 30, 54, 78, 102], 24: [6, 28, 54, 80, 106], 25: [6, 32, 58, 84, 110] };
const evalAt = (poly, x) => poly.reduce((s, c) => mul(s, x) ^ c, 0); // highest power first

// Repairs one block (Berlekamp-Massey, Chien, Forney). Gives how many words were wrong, throws when it is too many.
function repair(block, ec) {
  const S = Array.from({ length: ec }, (_, i) => evalAt(block, EXP[i])); if (!S.some(Boolean)) return 0;
  let C = [1], B = [1], L = 0, m = 1, b = 1; // lowest power first
  for (let n = 0; n < ec; n++) { let d = S[n]; for (let i = 1; i <= L; i++) d ^= mul(C[i] || 0, S[n - i]); if (!d) { m++; continue; }
    const T = [...C], f = mul(d, inv(b)); B.forEach((c, i) => { C[i + m] = (C[i + m] || 0) ^ mul(f, c); }); if (2 * L <= n) { L = n + 1 - L; B = T; b = d; m = 1; } else m++; }
  C = Array.from(C, x => x || 0); const low = (p, x) => p.reduceRight((s, c) => mul(s, x) ^ c, 0), O = Array.from({ length: ec }, (_, i) => { let s = 0; for (let j = 0; j <= i; j++) s ^= mul(S[i - j], C[j] || 0); return s; });
  const der = C.map((c, i) => (i % 2 ? c : 0)).slice(1); let found = 0;
  for (let p = 0; p < block.length; p++) { const X = EXP[p], Xi = inv(X); if (low(C, Xi)) continue; found++; block[block.length - 1 - p] ^= mul(X, mul(low(O, Xi), inv(low(der, Xi)))); }
  if (found !== L || Array.from({ length: ec }, (_, i) => evalAt(block, EXP[i])).some(Boolean)) throw new Error('too damaged'); return found;
}
function read(m) {
  const n = m.length, v = (n - 17) / 4, dark = (row, col) => m[row][col]; if (!ALIGN[v]) throw new Error('size ' + v);
  // Format: 15 bits next to the top left corner square. Nearest of the 32 real patterns.
  const spots = [[8, 0], [8, 1], [8, 2], [8, 3], [8, 4], [8, 5], [8, 7], [8, 8], [7, 8], [5, 8], [4, 8], [3, 8], [2, 8], [1, 8], [0, 8]], got = spots.reduce((s, [r, c]) => s * 2 + dark(r, c), 0);
  let best = null; for (let d = 0; d < 32; d++) { let r = d << 10; for (let i = 14; i >= 10; i--) if (r >> i & 1) r ^= 0b10100110111 << i - 10; const code = (d << 10 | r) ^ 0b101010000010010, off = (code ^ got).toString(2).replace(/0/g, '').length; if (!best || off < best.off) best = { d, off }; }
  if (best.off > 3) throw new Error('format'); const level = { 1: 'L', 0: 'M', 3: 'Q', 2: 'H' }[best.d >> 3], mask = best.d & 7; if (!TABLE[level]) throw new Error('level');
  if (v >= 7) { let s = 0; for (let i = 17; i >= 0; i--) s = s * 2 + dark(Math.floor(i / 3), n - 11 + i % 3); if (s >> 12 !== v) throw new Error('version marks say ' + (s >> 12)); }
  const skip = (r, c) => (r < 9 && c < 9) || (r < 9 && c >= n - 8) || (r >= n - 8 && c < 9) || r === 6 || c === 6 || (v >= 7 && ((r < 6 && c >= n - 11) || (c < 6 && r >= n - 11)))
    || ALIGN[v].some(a => ALIGN[v].some(b => !((a === 6 && b === 6) || (a === 6 && b === n - 7) || (a === n - 7 && b === 6)) && Math.abs(r - a) <= 2 && Math.abs(c - b) <= 2));
  const masked = [(i, j) => (i + j) % 2 === 0, i => i % 2 === 0, (i, j) => j % 3 === 0, (i, j) => (i + j) % 3 === 0, (i, j) => ((i >> 1) + Math.floor(j / 3)) % 2 === 0, (i, j) => (i * j) % 2 + (i * j) % 3 === 0, (i, j) => ((i * j) % 2 + (i * j) % 3) % 2 === 0, (i, j) => ((i + j) % 2 + (i * j) % 3) % 2 === 0][mask];
  const bits = []; let up = true; for (let c = n - 1; c > 0; c -= 2) { if (c === 6) c--; for (let k = 0; k < n; k++) { const r = up ? n - 1 - k : k; for (const cc of [c, c - 1]) if (!skip(r, cc)) bits.push(dark(r, cc) ^ (masked(r, cc) ? 1 : 0)); } up = !up; }
  const words = []; for (let i = 0; i + 8 <= bits.length; i += 8) words.push(parseInt(bits.slice(i, i + 8).join(''), 2));
  const [ec, groups] = TABLE[level][v], sizes = groups.flatMap(([k, d]) => Array(k).fill(d)), blocks = sizes.map(() => []); let at = 0;
  if (words.length !== sizes.reduce((a, d) => a + d + ec, 0)) throw new Error('count');
  for (let i = 0; i < Math.max(...sizes); i++) sizes.forEach((d, b) => { if (i < d) blocks[b].push(words[at++]); }); for (let i = 0; i < ec; i++) blocks.forEach(b => b.push(words[at++]));
  const fixed = blocks.reduce((s, b) => s + repair(b, ec), 0), data = blocks.flatMap((b, i) => b.slice(0, sizes[i])), stream = data.map(x => x.toString(2).padStart(8, '0')).join('');
  if (stream.slice(0, 4) !== '0100') throw new Error('mode'); const wide = v < 10 ? 8 : 16, len = parseInt(stream.slice(4, 4 + wide), 2), start = 4 + wide;
  return { text: new TextDecoder().decode(Uint8Array.from({ length: len }, (_, i) => parseInt(stream.slice(start + i * 8, start + i * 8 + 8), 2))), version: v, level, mask, fixed };
}
M.readQrRows = read;

// Black and white, compared with the light around each spot, so shadows don't matter.
function blackWhite({ data, width: w, height: h }) {
  const g = new Float64Array(w * h), sum = new Float64Array((w + 1) * (h + 1)); for (let i = 0; i < w * h; i++) g[i] = data[i * 4] * .3 + data[i * 4 + 1] * .59 + data[i * 4 + 2] * .11;
  for (let y = 0; y < h; y++) { let row = 0; for (let x = 0; x < w; x++) { row += g[y * w + x]; sum[(y + 1) * (w + 1) + x + 1] = sum[y * (w + 1) + x + 1] + row; } }
  const out = new Uint8Array(w * h), r = Math.max(12, Math.round(Math.min(w, h) / 10));
  for (let y = 0; y < h; y++) { const a = Math.max(0, y - r), b = Math.min(h, y + r + 1); for (let x = 0; x < w; x++) { const c = Math.max(0, x - r), d = Math.min(w, x + r + 1), mean = (sum[b * (w + 1) + d] - sum[a * (w + 1) + d] - sum[b * (w + 1) + c] + sum[a * (w + 1) + c]) / ((b - a) * (d - c)); out[y * w + x] = g[y * w + x] < mean * .94 - 3 ? 1 : 0; } }
  return { w, h, at: (x, y) => { x = Math.floor(x); y = Math.floor(y); return x >= 0 && y >= 0 && x < w && y < h ? out[y * w + x] : 0; } };
}
// Does a line through this point show the corner square, dark 1, light 1, dark 3, light 1, dark 1? Gives the middle and the size of one module.
function across(p, x, y, dx, dy, max) {
  const run = (sign, on, from) => { let i = from; while (i < max && p.at(x + dx * i * sign, y + dy * i * sign) === on) i++; return i; };
  const a1 = run(1, 1, 0), a2 = run(1, 0, a1), a3 = run(1, 1, a2), b1 = run(-1, 1, 1), b2 = run(-1, 0, b1), b3 = run(-1, 1, b2);
  const mid = a1 + b1 - 1, one = (a3 + b3 - 1) / 7; if (one < 1 || a3 >= max || b3 >= max) return null; const near = (v, k) => Math.abs(v - k * one) <= Math.max(1, k * one * .55);
  return near(mid, 3) && near(a2 - a1, 1) && near(a3 - a2, 1) && near(b2 - b1, 1) && near(b3 - b2, 1) ? { off: (a1 - b1 + 1) / 2 - .5 + .5, one } : null;
}
function corners(p) {
  const found = [], max = Math.min(p.w, p.h) / 2;
  for (let y = 0; y < p.h; y += 2) { let x = 0; while (x < p.w) {
    while (x < p.w && !p.at(x, y)) x++; const start = x; while (x < p.w && p.at(x, y)) x++; if (x - start < 3) continue;
    const mx = (start + x) / 2, a = across(p, mx, y, 1, 0, max); if (!a) continue; const b = across(p, mx, y, 0, 1, max); if (!b || b.one > a.one * 2 || a.one > b.one * 2) continue;
    const cy = y + b.off, c = across(p, mx, cy, 1, 0, max); if (!c) continue; const cx = mx + c.off, one = (b.one + c.one) / 2, old = found.find(f => Math.hypot(f.x - cx, f.y - cy) < one * 3);
    if (old) { old.x = (old.x * old.n + cx) / (old.n + 1); old.y = (old.y * old.n + cy) / (old.n + 1); old.one = (old.one * old.n + one) / (old.n + 1); old.n++; } else found.push({ x: cx, y: cy, one, n: 1 });
  } }
  return found.sort((a, b) => b.n - a.n).slice(0, 9);
}
// Finds the map from places in the code to places in the picture that takes four points to four points.
function mapping(from, to) {
  const A = []; from.forEach(([x, y], i) => { const [u, v] = to[i]; A.push([x, y, 1, 0, 0, 0, -u * x, -u * y, u], [0, 0, 0, x, y, 1, -v * x, -v * y, v]); });
  for (let i = 0; i < 8; i++) { let k = i; for (let j = i; j < 8; j++) if (Math.abs(A[j][i]) > Math.abs(A[k][i])) k = j; [A[i], A[k]] = [A[k], A[i]]; if (Math.abs(A[i][i]) < 1e-9) return null; for (let j = 0; j < 8; j++) if (j !== i) { const f = A[j][i] / A[i][i]; for (let c = i; c < 9; c++) A[j][c] -= f * A[i][c]; } }
  const q = A.map((r, i) => r[8] / r[i]); return (x, y) => { const z = q[6] * x + q[7] * y + 1; return [(q[0] * x + q[1] * y + q[2]) / z, (q[3] * x + q[4] * y + q[5]) / z]; };
}
// img: { data, width, height } like a canvas gives. Gives the text, or null when there is no code to read.
M.readQr = img => {
  const p = blackWhite(img), c = corners(p), tries = [];
  for (let i = 0; i < c.length; i++) for (let j = 0; j < c.length; j++) for (let k = j + 1; k < c.length; k++) {
    if (i === j || i === k) continue; let [o, a, b] = [c[i], c[j], c[k]]; const ax = a.x - o.x, ay = a.y - o.y, bx = b.x - o.x, by = b.y - o.y, la = Math.hypot(ax, ay), lb = Math.hypot(bx, by), sizes = [o.one, a.one, b.one];
    const bad = Math.abs(ax * bx + ay * by) / (la * lb) + Math.abs(la - lb) / Math.max(la, lb) + (Math.max(...sizes) / Math.min(...sizes) - 1) / 2; if (bad > .9) continue;
    if (ax * by - ay * bx < 0) [a, b] = [b, a]; tries.push({ bad, o, a, b, one: (sizes[0] + sizes[1] + sizes[2]) / 3, side: (la + lb) / 2 });
  }
  tries.sort((x, y) => x.bad - y.bad);
  for (const { o, a, b, one, side } of tries.slice(0, 6)) {
    // How big one module is along the sides, not along the picture's rows, so a turned code gets the right size.
    const turn = (q, r) => { const l = Math.hypot(r.x - q.x, r.y - q.y), s = across(p, q.x, q.y, (r.x - q.x) / l, (r.y - q.y) / l, Math.min(p.w, p.h) / 2); return s ? s.one : one; }, real = (turn(o, a) + turn(o, b) + turn(a, o) + turn(b, o)) / 4;
    const guess = Math.round((side / real + 7 - 17) / 4);
    for (const v of [guess, guess - 1, guess + 1, guess - 2, guess + 2]) {
      if (!ALIGN[v]) continue; const n = v * 4 + 17, ux = (a.x - o.x) / (n - 7), uy = (a.y - o.y) / (n - 7), vx = (b.x - o.x) / (n - 7), vy = (b.y - o.y) / (n - 7);
      const flat = [a.x + b.x - o.x, a.y + b.y - o.y], from = [[3.5, 3.5], [n - 3.5, 3.5], [3.5, n - 3.5]], to = [[o.x, o.y], [a.x, a.y], [b.x, b.y]], maps = [];
      if (v > 1) { // the small square near the fourth corner shows how the picture is tilted
        const sx = flat[0] - 3 * (ux + vx), sy = flat[1] - 3 * (uy + vy), spots = [], R = Math.min(14, 4 + n / 6);
        for (let i = -R; i <= R; i += .5) for (let j = -R; j <= R; j += .5) { const x = sx + i * ux + j * vx, y = sy + i * uy + j * vy; if (!p.at(x, y)) continue; let ok = 0; for (let e = -2; e <= 2; e++) for (let f = -2; f <= 2; f++) if (p.at(x + e * ux + f * vx, y + e * uy + f * vy) === (Math.max(Math.abs(e), Math.abs(f)) !== 1 ? 1 : 0)) ok++; if (ok >= 21) spots.push({ x, y, ok, far: Math.hypot(i, j) }); }
        spots.sort((q, r) => r.ok - q.ok || q.far - r.far); const groups = []; for (const s of spots) { const g = groups.find(q => Math.hypot(q.x - s.x, q.y - s.y) < one * 1.5); if (!g) groups.push({ ...s, all: [s] }); else if (s.ok >= g.ok - 1) g.all.push(s); }
        for (const g of groups.slice(0, 4)) maps.push(mapping([...from, [n - 6.5, n - 6.5]], [...to, [g.all.reduce((q, s) => q + s.x, 0) / g.all.length, g.all.reduce((q, s) => q + s.y, 0) / g.all.length]]));
      }
      maps.push(mapping([...from, [n - 3.5, n - 3.5]], [...to, flat]));
      for (const f of maps) { if (!f) continue; try { return read(Array.from({ length: n }, (_, r) => Array.from({ length: n }, (_, q) => p.at(...f(q + .5, r + .5))))).text; } catch { /* try the next one */ } }
    }
  }
  return null;
};
})(globalThis.Meander ||= {});
