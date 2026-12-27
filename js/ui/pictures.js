// Small river pictures for the Academy. All drawn here, no files. Each comes with a line of text for screen readers.
(function (M) {
  'use strict';
  const e = M.svg, W = 320, H = 150;
  const wave = (x0, x1, y, amp = 11, len = 110, more = 0) => { let d = ''; for (let x = x0; x <= x1; x += 4) d += (d ? 'L' : 'M') + x + ' ' + (y + amp * Math.sin((x + more) / len * 2 * Math.PI)).toFixed(1); return d; };
  const line = (d, cls, w = 15, more) => e('path', { d, class: 'p-' + cls, 'stroke-width': w, ...more });
  const dot = (cx, cy, r, cls) => e('circle', { cx, cy, r, class: 'f-' + cls });
  const num = (x, y, t) => [dot(x, y, 11, 'card'), e('text', { x, y: y + 5, 'text-anchor': 'middle' }, t)];
  const arc = (a, b, cls) => { let d = ''; for (let t = a; t <= b + .001; t += .02) { const q = t * 2 * Math.PI - Math.PI / 2, r = 50 + 4 * Math.sin(t * 10 * Math.PI); d += (d ? 'L' : 'M') + (160 + r * 1.7 * Math.cos(q)).toFixed(1) + ' ' + (75 + r * Math.sin(q)).toFixed(1); } return line(d, cls); };
  const PIC = {
    ring: ['A river that runs in a ring. A red part marks the period.', () => [arc(0, 1, 'water'), arc(0, .17, 'rose'), num(166, 24, '1')]],
    wave: ['A calm river.', () => [line(wave(10, 310, 45), 'water'), line(wave(10, 310, 80, 11, 110, 30), 'deep'), line(wave(10, 310, 115, 11, 110, 60), 'water')]],
    parts: ['A river in four parts, with the numbers 1 to 4.', () => [line(wave(10, 74, 75), 'rose', 20), line(wave(74, 170, 75), 'deep', 20), line(wave(170, 210, 75), 'egg', 20), line(wave(210, 310, 75), 'water', 20), num(42, 80, '1'), num(122, 69, '2'), num(190, 65, '3'), num(262, 82, '4')]],
    stretch: ['Two rivers. The second part is much longer in the lower one.', () => [[50, [40, 90, 112, 170]], [105, [40, 210, 232, 292]]].map(([y, [a, b, c, d]]) => [line(wave(10, a, y, 7), 'rose'), line(wave(a, b, y, 7), 'deep'), line(wave(b, c, y, 7), 'egg'), line(wave(c, d, y, 7), 'water')])],
    lengths: ['Four rivers, each with a different length.', () => [210, 290, 160, 250].map((x, i) => [line(wave(10, x, 27 + i * 32, 5, 90, i * 20), 'deep', 12), line(wave(10, 42, 27 + i * 32, 5, 90, i * 20), 'rose', 12)])],
    bends: ['A river with big and small bends.', () => line('M10 110C40 10 70 20 90 80S130 140 150 70S180 40 200 60S230 130 260 110S290 30 312 40', 'deep')],
    egg: ['A river with a soft, unclear part in the middle and a question mark.', () => [line(wave(10, 310, 80), 'water', 18), line(wave(118, 210, 80), 'egg', 18, { opacity: .6 }), line(wave(146, 182, 80), 'egg', 18), num(164, 84, '?')]],
    stones: ['A river that bends around stones.', () => [line('M10 75C50 75 50 40 90 40S130 108 170 108S210 40 250 40S290 75 310 75', 'deep'), dot(90, 74, 16, 'line'), dot(170, 72, 19, 'line'), dot(250, 74, 15, 'line')]],
    after: ['A narrow river that gets wide again.', () => [[10, 90, 5], [90, 160, 9], [160, 230, 14], [230, 310, 20]].map(([a, b, w]) => line(wave(a, b, 75), 'deep', w, { 'stroke-linecap': 'round' }))],
    far: ['Red marks on a river, far apart and not even.', () => [line(wave(10, 310, 75), 'water', 18), line(wave(10, 42, 75), 'rose', 18), line(wave(158, 190, 75), 'rose', 18), line(wave(282, 310, 75), 'rose', 18)]],
    fork: ['A river that splits into small streams.', () => [line(wave(10, 130, 75), 'deep', 20), line('M128 78C170 78 180 40 230 38S290 28 312 22', 'deep', 9), line('M128 82C180 84 200 82 240 80', 'water', 7), line('M128 84C170 90 190 115 240 116S290 122 312 128', 'deep', 5)]],
    canal: ['A straight canal.', () => [line('M10 75H310', 'deep', 24), line('M10 52H310M10 98H310', 'line', 3)]],
    spring: ['A small stream that starts and slowly grows.', () => [dot(40, 75, 7, 'deep'), [[52, 110, 4], [110, 190, 8], [190, 310, 14]].map(([a, b, w]) => line(wave(a, b, 75, 9), 'deep', w, { 'stroke-linecap': 'round' }))]],
    cloud: ['A cloud over a river.', () => [line(wave(10, 310, 118), 'deep'), dot(135, 58, 20, 'egg'), dot(162, 46, 26, 'egg'), dot(190, 58, 20, 'egg'), e('rect', { x: 134, y: 54, width: 56, height: 24, rx: 12, class: 'f-egg' })]],
    dots: ['Rows of days. The marks are in the same place in each row.', () => [0, 1, 2, 3].map(r => Array.from({ length: 15 }, (_, i) => e('rect', { x: 16 + i * 19.5, y: 20 + r * 31, width: 13, height: 18, rx: 4, class: 'f-' + (i < 3 ? 'rose' : i > 11 ? 'main' : 'water') })))],
    warm: ['A warm round light next to a river.', () => [dot(160, 62, 44, 'rosesoft'), dot(160, 62, 28, 'rose'), line(wave(10, 310, 124, 8), 'deep')]],
    drops: ['Three drops, from small to big.', () => [[70, 11], [150, 18], [245, 27]].map(([x, r]) => e('path', { d: `M${x} ${80 - r * 1.9}C${x + r * .5} ${80 - r * .8} ${x + r} ${80 - r * .2} ${x + r} ${80 + r * .3}A${r} ${r} 0 1 1 ${x - r} ${80 + r * .3}C${x - r} ${80 - r * .2} ${x - r * .5} ${80 - r * .8} ${x} ${80 - r * 1.9}Z`, class: 'f-rose' }))],
    range: ['A river that ends in a striped part.', () => [line(wave(10, 312, 75), 'water', 18), line(wave(10, 50, 75), 'rose', 18), line(wave(210, 298, 75), 'rose', 18, { 'stroke-dasharray': '3 4' })]],
    talk: ['Two speech bubbles.', () => [e('rect', { x: 34, y: 22, width: 150, height: 58, rx: 24, class: 'f-water' }), e('path', { d: 'M66 74l-6 24 28-20z', class: 'f-water' }), line(wave(60, 160, 51, 5, 50), 'deep', 6), e('rect', { x: 150, y: 72, width: 136, height: 54, rx: 24, class: 'f-egg' }), e('path', { d: 'M250 120l12 22-32-18z', class: 'f-egg' }), line(wave(176, 262, 99, 5, 50), 'card', 6)]],
  };
  M.picture = name => e('svg', { viewBox: `0 0 ${W} ${H}`, class: 'picture', role: 'img', 'aria-label': PIC[name][0] }, PIC[name][1]());
  M.pictureNames = Object.keys(PIC);
})(globalThis.Meander ||= {});
