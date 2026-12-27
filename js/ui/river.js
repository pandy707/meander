// The river: this cycle drawn as a winding path. What isn't known fades away instead of being drawn as if it were.
(function (M) {
  'use strict';
  const D = M.dates, W = 340, H = 196, L = 34, R = 306, ROW = 62, TOP = 36;
  const points = (() => {
    const out = [], lane = (y, right) => { for (let i = 0; i <= 90; i++) { const f = i / 90; out.push([right ? L + (R - L) * f : R - (R - L) * f, y + 13 * Math.sin(2 * Math.PI * f) * Math.sin(Math.PI * f)]); } };
    const turn = (x, y, side) => { for (let i = 1; i < 24; i++) { const a = -Math.PI / 2 + Math.PI * i / 24; out.push([x + side * Math.cos(a) * ROW / 2 * 0.86, y + ROW / 2 + Math.sin(a) * ROW / 2]); } };
    lane(TOP, true); turn(R, TOP, 1); lane(TOP + ROW, false); turn(L, TOP + ROW, -1); lane(TOP + 2 * ROW, true);
    let sum = 0; out.forEach((p, i) => { if (i) sum += Math.hypot(p[0] - out[i - 1][0], p[1] - out[i - 1][1]); p.push(sum); });
    return out;
  })();
  const total = points[points.length - 1][2];
  const at = f => { const t = Math.max(0, Math.min(1, f)) * total; let i = points.findIndex(p => p[2] >= t); if (i < 1) i = 1; const a = points[i - 1], b = points[i], k = (t - a[2]) / (b[2] - a[2] || 1); return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; };
  const path = (f1, f2) => { const n = Math.max(2, Math.ceil((f2 - f1) * 160)); let d = ''; for (let i = 0; i <= n; i++) { const [x, y] = at(f1 + (f2 - f1) * i / n); d += (i ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1); } return d; };

  // Mixed with the card color instead of see-through, so the pieces join without lines.
  const fade = k => ({ stroke: `color-mix(in srgb, var(--water) ${Math.round(k * 100)}%, var(--card))` });
  const cap = (f, cls) => { const [cx, cy] = at(f); return M.svg('circle', { cx, cy, r: 8.5, class: 'cap ' + cls }); };

  M.river = (s, today, label) => {
    const e = M.svg, v = M.view(s, today), g = e('svg', { viewBox: `0 0 ${W} ${H}`, class: 'river', role: 'img', 'aria-label': label });
    if (!v.cycleDay) { // nothing known yet: only a quiet river
      for (let i = 23; i >= 0; i--) g.append(e('path', { d: path(i / 24, (i + 1.1) / 24), class: 'water', style: fade(1 - i / 28) }));
      g.append(cap(0, 'water'));
      return g;
    }
    const day = v.cycleDay, known = s.state === 'ready';
    const end = Math.max(known ? D.diff(s.start, s.next.to) + 2 : day + 12, day + 2);
    const f = n => (n - 1) / end; // n = cycle day, start of that day
    const seg = (a, b, cls, more) => g.append(e('path', { d: path(Math.max(0, f(a)), Math.min(1, f(b))), class: cls, ...more }));
    if (known) seg(1, end + 1, 'water');
    else { for (let i = 11; i >= 0; i--) seg(day + 1 + i, day + 2.1 + i, 'water', { style: fade(0.9 - i * 0.075) }); seg(1, day + 1.1, 'water'); }
    if (day > 1) seg(1, day, 'gone');
    if (known && s.egg?.clear && s.egg.to > s.start) seg(Math.max(1, D.diff(s.start, s.egg.from) + 1), D.diff(s.start, s.egg.to) + 2, 'egg');
    const last = D.diff(s.start, v.onPeriod ? today : s.lastDay) + 2;
    seg(1, last, 'blood');
    if (known) {
      seg(D.diff(s.start, s.next.from) + 1, D.diff(s.start, s.next.to) + 2, 'maybe');
      const [x, y] = at(f(D.diff(s.start, s.next.likely) + 1.5)); g.append(e('circle', { cx: x, cy: y, r: 4, class: 'likely' }));
    }
    g.append(cap(0, 'blood')); if (known) g.append(cap(1, 'water'));
    const [x, y] = at(f(day + 0.5));
    g.append(e('circle', { cx: x, cy: y, r: 16, class: 'here' }), e('text', { x, y: y + 5, class: 'here-text', 'text-anchor': 'middle' }, String(day)));
    return g;
  };
})(globalThis.Meander ||= {});
