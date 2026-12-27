// Guesses made only from the person's own cycles. No average cycle length is used anywhere.
(function (M) {
  'use strict';
  const D = M.dates, P = M.periods;
  // Every number here was picked with `node tools/guess-check.js tune` and then looked at with `check` (other made-up people).
  // Changing one means measuring again: tests/core.test.js holds the limits, and Help tells the person what was measured.
  const LOOK = 12;   // the newest cycles. Fewer, and an old surprise is forgotten too soon.
  const NEED = M.needCycles = 3; // with two, a range that is fair for uneven cycles is no help to anybody
  const WIDEST = 28; // a range of more than 4 weeks doesn't help: then "I don't know yet"
  const CARE = 3, UNEVEN = 0.17; // until the person's own cycles show it, expect them to change by about 17 in 100. Counts like 3 cycles, and fades.
  // Student t by number of values: 9 of 10 inside, and 8 of 10 inside (to notice a change early).
  const T90 = [0, 6.314, 2.920, 2.353, 2.132, 2.015, 1.943, 1.895, 1.860, 1.833, 1.812, 1.796, 1.782, 1.771, 1.761], T80 = [0, 3.078, 1.886, 1.638, 1.533, 1.476, 1.440, 1.415, 1.397, 1.383, 1.372, 1.363, 1.356, 1.350, 1.345];
  const avg = a => a.reduce((x, y) => x + y, 0) / a.length;

  // How far the next cycle may be off, seen from these ones. Never narrower than what already happened.
  // atLeast: a spread that was seen before and must not be forgotten.
  const spread = a => { const l = a.map(Math.log), m = avg(l); return a.length < 2 ? 0 : Math.sqrt(l.reduce((x, y) => x + (y - m) ** 2, 0) / (l.length - 1)); };
  const fit = (a, t, atLeast = 0) => {
    const n = a.length, logs = a.map(Math.log), m = avg(logs), free = CARE + n - 1;
    const sd = Math.max(1.5 / M.median(a), atLeast, Math.sqrt((CARE * UNEVEN ** 2 * Math.min(1, 4 / n) + logs.reduce((x, y) => x + (y - m) ** 2, 0)) / free));
    const half = t[Math.min(free, 14)] * sd * Math.sqrt(1 + 1 / n);
    // The newest three may have moved a little (cycles that slowly get longer or shorter).
    const move = n > 4 ? avg(logs.slice(-3)) - m : 0;
    return { lo: Math.max(1, Math.min(Math.floor(Math.exp(m - half + Math.min(0, move))), ...a)), hi: Math.max(Math.ceil(Math.exp(m + half + Math.max(0, move))), ...a) };
  };

  // The same words with every guess: on Today, in the share, in the widget and in Help. There are no surer words on purpose:
  // people whose cycles just start to change look exactly like steady people until the first odd cycle (`node tools/guess-check.js spread`).
  M.guessWord = 'A guess, not a promise';

  // From cycle lengths to a range. `wide`: too wide to help. `changed`: the newest one or two are far from the ones before.
  M.lengthRange = all => {
    let a = all.slice(-LOOK), old = null, k = a.length - 3;
    if (a.length < NEED) return null;
    for (; k >= 1; k--) { const was = fit(a.slice(0, -k), T80), now = a.slice(-k); if (now.every(x => x > was.hi) || now.every(x => x < was.lo)) { old = a.slice(0, -k); break; } }
    const changed = old && k < NEED ? { days: a.at(-1), shortest: Math.min(...old), longest: Math.max(...old) } : null;
    if (old && !changed) a = a.slice(-k); // three or more in a row: this is the new normal, learn only from these
    // The new cycles say how long, but somebody whose cycles jumped around before gets no narrow range from three that happen to be alike.
    const { lo, hi } = fit(a, T90, old && !changed ? spread(old) : 0);
    return { n: a.length, mid: Math.round(M.median(a)), lo, hi, shortest: Math.min(...a), longest: Math.max(...a), changed, moved: !!old && !changed, wide: !!changed || hi - lo + 1 > WIDEST };
  };

  M.periodLength = data => {
    const fresh = M.freshStart(data.settings), a = data.periods.filter(p => p.end && !M.isBefore(fresh, p.start)).slice(-8).map(p => D.diff(p.start, p.end) + 1);
    return a.length < 2 ? null : { n: a.length, mid: Math.round(M.median(a)), shortest: Math.min(...a), longest: Math.max(...a) };
  };

  // Looks back: would the app have been right each time, knowing only what came before?
  M.trackRecord = lengths => {
    let hits = 0, total = 0;
    for (let i = NEED; i < lengths.length; i++) {
      const r = M.lengthRange(lengths.slice(0, i));
      if (r.wide) continue;
      total++; if (lengths[i] >= r.lo && lengths[i] <= r.hi) hits++;
    }
    return { hits, total };
  };

  M.predict = (data, today) => {
    const cycles = P.cycles(data), used = cycles.filter(c => c.use), lengths = used.map(c => c.days), last = P.latest(data);
    const base = { cycles, lengths: lengths.slice(-LOOK), waiting: cycles.filter(c => c.ask).length, last: last?.start || null };
    const pause = data.settings.pauses.find(p => p.to === null);
    if (pause) return { ...base, state: 'paused', why: pause.why };
    const fresh = M.freshStart(data.settings), start = fresh && (lengths.length < NEED || M.changes[fresh.why].none) ? { why: fresh.why, from: fresh.from, need: Math.max(1, NEED - lengths.length) } : null; // still too little since a change, or pregnant: then never
    if (!last) return { ...base, state: 'none', fresh: start };
    if (last.start > today) return { ...base, state: 'future' }; // a wrong phone clock or date: say so, guess nothing
    if (start) return { ...base, state: 'learning', need: start.need, fresh: start };
    if (data.settings.pauses.some(p => p.to >= last.start)) return { ...base, state: 'restart' };
    // A gap nobody explained could be one very long cycle. Leaving it out quietly would make the guess too sure.
    const near = cycles.filter(c => !c.old).slice(-LOOK), odd = near.filter(c => !c.paused && c.gap === 'unsure');
    if (near.some(c => c.ask) && lengths.length >= NEED) return { ...base, state: 'ask' };
    const r = M.lengthRange(odd.length > 1 ? cycles.filter(c => c.use || odd.includes(c)).map(c => c.days) : lengths);
    if (!r) return { ...base, state: 'learning', need: NEED - lengths.length };
    if (r.wide) return { ...base, state: r.changed ? 'changed' : 'wide', r };
    const width = r.hi - r.lo;
    const next = { from: D.add(last.start, r.lo), likely: D.add(last.start, r.mid), to: D.add(last.start, r.hi) };
    const late = Math.max(0, D.diff(next.to, today));
    const more = [];
    if (!late) for (const k of [2, 3]) {
      const grow = Math.sqrt(k * (r.n + k) / (r.n + 1)), down = (r.mid - r.lo) * grow, up = (r.hi - r.mid) * grow; // not knowing the usual length well adds up each time
      if (down + up + 1 > WIDEST) break;
      const c = D.add(last.start, r.mid * k);
      more.push({ from: D.add(c, -Math.round(down)), likely: c, to: D.add(c, Math.round(up)) });
    }
    return { ...base, state: 'ready', r, next, late, more, width, record: M.trackRecord(lengths),
      // Ovulation is usually 12 to 16 days before the next period (NHS). Around those days a phase is only
      // named when they are 'clear', at most about two weeks. Well before and well after still make sense with a wider range.
      egg: width <= 21 && !['hormones', 'changed'].includes(data.settings.situation) ? { from: D.add(next.from, -16), to: D.add(next.to, -12), clear: width <= 10 } : null };
  };
})(globalThis.Meander ||= {});
