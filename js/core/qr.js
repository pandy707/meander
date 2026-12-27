// Makes QR codes. Written for this app from the public QR standard (ISO 18004): byte mode, all 40 sizes, error correction level L or M.
// M.qr(text) gives a square list of rows, 1 = dark. tests/qr-read.js is a separate reader that checks the result.
(function (M) {
  'use strict';
  // Error correction codewords per block, and number of blocks, for sizes 1 to 40.
  const EC = {
    L: [[7,10,15,20,26,18,20,24,30,18,20,24,26,30,22,24,28,30,28,28,28,28,30,30,26,28,30,30,30,30,30,30,30,30,30,30,30,30,30,30], [1,1,1,1,1,2,2,2,2,4,4,4,4,4,6,6,6,6,7,8,8,9,9,10,12,12,12,13,14,15,16,17,18,19,19,20,21,22,24,25]],
    M: [[10,16,26,18,24,16,18,22,22,26,30,22,22,24,24,28,28,26,26,26,26,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28], [1,1,1,2,2,4,4,4,5,5,5,8,9,9,10,10,11,13,14,16,17,17,18,20,21,23,25,26,28,29,31,33,35,37,38,40,43,45,47,49]],
  };
  const BITS = { L: 1, M: 0 };
  // All codewords (data and correction) that fit in a size.
  const room = v => { let n = (16 * v + 128) * v + 64; if (v > 1) { const a = Math.floor(v / 7) + 2; n -= (25 * a - 10) * a - 55; if (v > 6) n -= 36; } return n >> 3; };
  const dataRoom = (v, l) => room(v) - EC[l][0][v - 1] * EC[l][1][v - 1];

  // Maths in the field with 256 numbers.
  const EXP = [], LOG = []; for (let i = 0, x = 1; i < 255; i++) { EXP[i] = x; LOG[x] = i; x <<= 1; if (x & 256) x ^= 0x11d; }
  const mul = (a, b) => (a && b ? EXP[(LOG[a] + LOG[b]) % 255] : 0);
  const divisor = n => { let g = [1]; for (let i = 0; i < n; i++) { const next = Array(g.length + 1).fill(0); g.forEach((c, j) => { next[j] ^= c; next[j + 1] ^= mul(c, EXP[i]); }); g = next; } return g; };
  const rest = (data, g) => { const r = [...data, ...Array(g.length - 1).fill(0)]; for (let i = 0; i < data.length; i++) { const f = r[i]; if (f) g.forEach((c, j) => { r[i + j] ^= mul(c, f); }); } return r.slice(data.length); };

  const centers = v => { if (v === 1) return []; const n = Math.floor(v / 7) + 2, step = v === 32 ? 26 : Math.ceil((v * 4 + 4) / (n * 2 - 2)) * 2, r = [6]; for (let p = v * 4 + 10; r.length < n; p -= step) r.splice(1, 0, p); return r; };
  const MASK = [(x, y) => (x + y) % 2, (x, y) => y % 2, (x) => x % 3, (x, y) => (x + y) % 3, (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2, (x, y) => x * y % 2 + x * y % 3, (x, y) => (x * y % 2 + x * y % 3) % 2, (x, y) => ((x + y) % 2 + x * y % 3) % 2];

  const penalty = m => {
    const n = m.length; let p = 0, dark = 0;
    const line = get => { let run = 1, bits = get(0); for (let i = 1; i <= n; i++) { if (i < n && get(i) === get(i - 1)) run++; else { if (run >= 5) p += run - 2; run = 1; } if (i < n) { bits = (bits << 1 | get(i)) & 0x7ff; if (i >= 10 && (bits === 0x5d0 || bits === 0x05d)) p += 40; } } };
    for (let i = 0; i < n; i++) { line(j => m[i][j]); line(j => m[j][i]); }
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { dark += m[y][x]; if (y && x && m[y][x] === m[y - 1][x] && m[y][x] === m[y][x - 1] && m[y][x] === m[y - 1][x - 1]) p += 3; }
    return p + Math.floor(Math.abs(dark * 20 - n * n * 10) / (n * n)) * 10;
  };

  M.qr = (text, level = 'M') => {
    const bytes = [...new TextEncoder().encode(text)];
    let v = 1; while (v <= 40 && dataRoom(v, level) * 8 < 4 + (v < 10 ? 8 : 16) + bytes.length * 8) v++;
    if (v > 40) throw new Error('too long');
    const cap = dataRoom(v, level), bits = [], push = (x, n) => { for (let i = n - 1; i >= 0; i--) bits.push(x >> i & 1); };
    push(4, 4); push(bytes.length, v < 10 ? 8 : 16); bytes.forEach(b => push(b, 8)); push(0, Math.min(4, cap * 8 - bits.length)); push(0, (8 - bits.length % 8) % 8);
    const words = []; for (let i = 0; i < bits.length; i += 8) words.push(parseInt(bits.slice(i, i + 8).join(''), 2));
    for (let i = 0; words.length < cap; i++) words.push(i % 2 ? 0x11 : 0xec);
    // Split into blocks, add correction, and mix.
    const count = EC[level][1][v - 1], ec = EC[level][0][v - 1], short = Math.floor(cap / count), longs = cap % count, g = divisor(ec), blocks = [];
    for (let i = 0, at = 0; i < count; i++) { const len = short + (i >= count - longs ? 1 : 0), d = words.slice(at, at += len); blocks.push([d, rest(d, g)]); }
    const out = []; for (let i = 0; i <= short; i++) for (const [d] of blocks) if (i < d.length) out.push(d[i]); for (let i = 0; i < ec; i++) for (const [, e] of blocks) out.push(e[i]);

    const n = v * 4 + 17, m = Array.from({ length: n }, () => Array(n).fill(0)), fixed = Array.from({ length: n }, () => Array(n).fill(false));
    const put = (x, y, on) => { if (x >= 0 && y >= 0 && x < n && y < n) { m[y][x] = on ? 1 : 0; fixed[y][x] = true; } };
    for (let i = 0; i < n; i++) { put(6, i, i % 2 === 0); put(i, 6, i % 2 === 0); }
    for (const [cx, cy] of [[3, 3], [n - 4, 3], [3, n - 4]]) for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) { const d = Math.max(Math.abs(dx), Math.abs(dy)); put(cx + dx, cy + dy, d !== 2 && d !== 4); }
    const c = centers(v), last = c.length - 1;
    c.forEach((cx, i) => c.forEach((cy, j) => { if ((!i && !j) || (!i && j === last) || (i === last && !j)) return; for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) put(cx + dx, cy + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1); }));
    const format = mask => {
      const d = BITS[level] << 3 | mask; let r = d; for (let i = 0; i < 10; i++) r = r << 1 ^ (r >> 9) * 0x537; const f = (d << 10 | r) ^ 0x5412, b = i => f >> i & 1;
      for (let i = 0; i <= 5; i++) put(8, i, b(i)); put(8, 7, b(6)); put(8, 8, b(7)); put(7, 8, b(8)); for (let i = 9; i < 15; i++) put(14 - i, 8, b(i));
      for (let i = 0; i < 8; i++) put(n - 1 - i, 8, b(i)); for (let i = 8; i < 15; i++) put(8, n - 15 + i, b(i)); put(8, n - 8, 1);
    };
    format(0);
    if (v >= 7) { let r = v; for (let i = 0; i < 12; i++) r = r << 1 ^ (r >> 11) * 0x1f25; const f = v << 12 | r; for (let i = 0; i < 18; i++) { const a = n - 11 + i % 3, b = Math.floor(i / 3); put(a, b, f >> i & 1); put(b, a, f >> i & 1); } }
    let i = 0;
    for (let right = n - 1; right >= 1; right -= 2) { if (right === 6) right = 5; for (let k = 0; k < n; k++) for (let j = 0; j < 2; j++) { const x = right - j, y = (right + 1 & 2) === 0 ? n - 1 - k : k; if (!fixed[y][x] && i < out.length * 8) { m[y][x] = out[i >> 3] >> 7 - (i & 7) & 1; i++; } } }
    const flip = k => { for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (!fixed[y][x] && MASK[k](x, y) === 0) m[y][x] ^= 1; };
    let best = 0, low = Infinity; for (let k = 0; k < 8; k++) { flip(k); format(k); const p = penalty(m); if (p < low) { low = p; best = k; } flip(k); }
    flip(best); format(best); return m;
  };
})(globalThis.Meander ||= {});
