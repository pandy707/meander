// Looks for things that often come at the same time in a cycle, or on the same days. Built to stay quiet when unsure.
//
// 1. Only days where the person answered that card count. A card left empty is "not noted", never "didn't have it".
// 2. Only finished cycles the app may learn from count, and only ones with answers inside AND outside the time looked at.
// 3. The chance check: inside each cycle, shift the answers along by every possible number of days. That keeps how many
//    there were and how they clump together, and only breaks the link with the period. How often would shifted
//    answers fit at least as well? All cycles are combined exactly (no random numbers, so the answer never flickers).
// 4. The limit is very strict and always the same: about 150 things can be checked, again and again as cycles come in.
//    LIMIT was set with tools/false-alarm.js, so that few people ever see a pattern that isn't there.
// 5. The day of the week: 28 days are exactly 4 weeks, so something that comes every weekend can look like it comes with
//    the cycle. If the day of the week alone would explain it about as well, nothing is said (weekday below).
(function (M) {
  'use strict';
  const D = M.dates, T = M.track, P = M.periods;
  const LOOK = 12, NEED = 4, LIMIT = 0.00003, OFTEN = 0.6, ZWEEK = { timing: 4, pair: 5.5 }; // pairs: many more of them are looked at, and two weekend habits always come together
  const WINDOWS = { before: 'in the week before a period', period: 'during a period' };

  const groupOf = id => (T.pain[id] ? 'pain' : T.body[id] ? 'body' : 'custom');
  const answered = {
    pain: d => d.no?.includes('pain') || Object.keys(d.s || {}).some(k => T.pain[k]),
    body: d => d.no?.includes('body') || Object.keys(d.s || {}).some(k => T.body[k]),
    custom: d => d.no?.includes('custom') || Object.keys(d.s || {}).some(k => groupOf(k) === 'custom'),
    craving: d => d.no?.includes('craving') || !!d.craving, mood: d => !!d.mood, energy: d => !!d.energy, sleep: d => !!d.sleep, skin: d => !!d.skin,
  };
  // Everything that can be looked at: { key, group, name, has(day) }
  M.items = data => {
    const out = [], s = data.settings;
    for (const id of [...Object.keys(T.pain), ...Object.keys(T.body), ...s.custom.map(c => c.id)]) out.push({ key: 's:' + id, group: groupOf(id), name: M.symptomName(id, s), has: d => !!d.s?.[id] });
    for (const id of Object.keys(T.mood)) out.push({ key: 'mood:' + id, group: 'mood', name: T.mood[id], label: 'Mood: ' + T.mood[id].toLowerCase(), has: d => !!d.mood?.includes(id) });
    out.push({ key: 'energy:1', group: 'energy', name: 'Low energy', has: d => d.energy === 1 }, { key: 'energy:3', group: 'energy', name: 'High energy', has: d => d.energy === 3 });
    out.push({ key: 'sleep:1', group: 'sleep', name: 'Bad sleep', has: d => d.sleep === 1 }, { key: 'sleep:3', group: 'sleep', name: 'Good sleep', has: d => d.sleep === 3 });
    for (const id of Object.keys(T.skin)) out.push({ key: 'skin:' + id, group: 'skin', name: `${T.skin[id]} skin`.replace('acne skin', 'acne'), has: d => !!d.skin?.includes(id) });
    for (const id of Object.keys(T.craving)) out.push({ key: 'craving:' + id, group: 'craving', name: /hungry/.test(T.craving[id]) ? T.craving[id] : `Craving: ${T.craving[id].toLowerCase()}`, has: d => !!d.craving?.includes(id) });
    return out.map(i => ({ label: i.name, ...i }));
  };

  // The finished cycles, each with its saved days and where they sit.
  M.patternCycles = (data, today) => P.cycles(data).filter(c => c.use).slice(-LOOK).map(c => {
    const p = data.periods.find(x => x.start === c.from), end = D.min(P.lastDay(p, data, today), D.add(c.from, 6)), days = [];
    for (const d of D.list(c.from, D.add(c.to, -1))) if (data.days[d]) days.push({ date: d, day: data.days[d], n: D.diff(c.from, d), period: d <= end, before: D.diff(d, c.to) <= 7 });
    return { from: c.from, to: c.to, length: c.days, periodDays: D.diff(c.from, end) + 1, days };
  });

  // How many ways out of all shifts give each number of hits: { hits: chance }
  const shifts = (a, b) => { const n = a.length, out = []; for (let k = 0; k < n; k++) { let hits = 0; for (let i = 0; i < n; i++) if (a[(i + k) % n] && b[i]) hits++; out[hits] = (out[hits] || 0) + 1 / n; } return Array.from(out, x => x || 0); };
  const join = (p, q) => { const out = new Array(p.length + q.length - 1).fill(0); p.forEach((x, i) => q.forEach((y, j) => { out[i + j] += x * y; })); return out; };
  // rows: one per cycle, each a list of [noted, inside]. Gives the chance of fitting this well by luck.
  M.luck = rows => {
    let all = [1], hits = 0;
    for (const r of rows) { const a = r.map(x => x[0]), b = r.map(x => x[1]); all = join(all, shifts(a, b)); hits += r.filter(x => x[0] && x[1]).length; }
    return all.slice(hits).reduce((x, y) => x + y, 0);
  };
  const sum = (list, f) => list.reduce((n, x) => n + f(x), 0);
  // Compares only days with the same weekday: Mondays inside with Mondays outside, and so on (Mantel and Haenszel's way).
  // A weekday that is only ever inside says nothing. Gives true if the day of the week could explain it as well.
  const weekday = (rows, kind) => {
    let hits = 0, mean = 0, spread = 0;
    for (let wd = 0; wd < 7; wd++) {
      const all = rows.flatMap(r => r.filter(x => x[2] === wd)), n = all.length, on = all.filter(x => x[0]).length, inside = all.filter(x => x[1]).length;
      if (n < 2) continue;
      hits += all.filter(x => x[0] && x[1]).length; mean += on * inside / n; spread += on * (n - on) * inside * (n - inside) / (n * n * (n - 1));
    }
    return !(spread > 0 && hits - mean > ZWEEK[kind] * Math.sqrt(spread));
  };
  const judge = (rows, kind) => {
    const inside = sum(rows, r => r.filter(x => x[1]).length), out = sum(rows, r => r.filter(x => !x[1]).length);
    const hitsIn = sum(rows, r => r.filter(x => x[0] && x[1]).length), hitsOut = sum(rows, r => r.filter(x => x[0] && !x[1]).length);
    return { week: weekday(rows, kind), p: M.luck(rows), cycles: rows.length, withIt: rows.filter(r => r.some(x => x[0] && x[1])).length, twice: hitsIn / inside >= 2 * (hitsOut / out) };
  };
  const enough = rows => rows.filter(r => r.filter(x => x[1]).length >= 1 && r.filter(x => !x[1]).length >= 3);
  // Is it worth checking? Looks only at how much was noted, never at when, so it can't favour a pattern.
  const often = rows => rows.length >= NEED && rows.filter(r => r.some(x => x[0])).length >= 3 && sum(rows, r => r.filter(x => x[0]).length) >= 4;

  M.patterns = (data, today) => {
    const cycles = M.patternCycles(data, today), items = M.items(data), timing = [], pairs = [];
    // Compared with ordinary days only: the week before is not compared with period days, and the other way round.
    const other = { before: 'period', period: 'before' };
    const rowsFor = (group, a, b, also, w) => enough(cycles.map(c => c.days.filter(d => answered[group](d.day) && (!also || answered[also](d.day)) && !(w && d[other[w]] && !d[w])).map(d => [a(d), b(d), D.weekday(d.date)])));
    for (const item of items) for (const w of Object.keys(WINDOWS)) {
      const rows = rowsFor(item.group, d => item.has(d.day), d => d[w], null, w);
      if (often(rows)) timing.push({ kind: 'timing', item, when: w, ...judge(rows, 'timing') });
    }
    // Sleep and energy are a real yes or no every time, so they can be put next to other things.
    for (const a of items.filter(i => i.key === 'sleep:1' || i.key === 'energy:1')) for (const b of items) {
      if (b.group === a.group || (a.key === 'energy:1' && b.key.startsWith('sleep'))) continue;
      const rows = rowsFor(b.group, d => b.has(d.day), d => a.has(d.day), a.group);
      if (often(rows)) pairs.push({ kind: 'pair', item: b, with: a, ...judge(rows, 'pair') });
    }
    const keep = list => list.filter(x => x.p <= LIMIT && x.withIt >= 3 && x.withIt / x.cycles >= OFTEN && x.twice && !x.week).sort((x, y) => x.p - y.p);
    // For each card: how many cycles have enough answers to be checked.
    const groups = Object.keys(answered).filter(g => g !== 'custom' || data.settings.custom.length).map(g => ({ id: g, name: T.groups[g], have: Math.max(...Object.keys(WINDOWS).map(w => rowsFor(g, () => false, d => d[w], null, w).length)) }));
    const best = Math.max(0, ...groups.map(g => g.have));
    return { found: [...keep(timing), ...keep(pairs)], checked: timing.length + pairs.length, cycles, finished: cycles.length, groups, need: NEED, more: Math.max(0, NEED - best) };
  };
  M.patternWords = f => f.kind === 'timing'
    ? `You often noted "${f.item.label}" ${WINDOWS[f.when]}: in ${f.withIt} of ${f.cycles} cycles.`
    : `"${f.with.label}" often came with "${f.item.label}": in ${f.withIt} of ${f.cycles} cycles, on the same day.`;
})(globalThis.Meander ||= {});
