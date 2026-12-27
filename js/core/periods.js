// Periods are only what the person said. Nothing here guesses; it asks.
(function (M) {
  'use strict';
  const D = M.dates;
  const OPEN_ASK = 10; // after this many days, an open period is asked about and no longer painted up to today

  const P = M.periods = {
    latest: data => data.periods[data.periods.length - 1] || null,
    isOpen: (p, data) => !!p && !p.end && !p.noEnd && P.latest(data)?.id === p.id,
    // Ask after 10 days, and again 3 days after each "still bleeding".
    askOpen: (p, today) => D.diff(p.start, today) >= OPEN_ASK && !(p.seen && D.diff(p.seen, today) < 3),
    // The last day we really know about.
    lastDay(p, data, today) {
      if (p.end) return p.end;
      if (P.isOpen(p, data) && !P.askOpen(p, today)) return D.max(p.start, today);
      let last = p.seen || p.start;
      for (let d = D.add(last, 1), miss = 0; miss < 2 && d <= today; d = D.add(d, 1)) M.isBleeding(data.days[d]) ? (last = d, miss = 0) : miss++;
      return last;
    },
    on: (date, data, today) => data.periods.find(p => p.start <= date && date <= P.lastDay(p, data, today)) || null,

    // Checks a new or changed period. Gives { ok, error, field, periods }.
    save(data, input, today) {
      const no = (error, field = 'start') => ({ ok: false, error, field });
      const p = { id: input.id || M.newId(), start: input.start, end: input.end || null, updated: input.updated || 0 };
      if (!D.valid(p.start)) return no('Pick the first day.');
      if (p.start > today) return no('The first day can\'t be in the future.');
      if (p.end && !D.valid(p.end)) return no('Pick the last day.', 'end');
      if (p.end && p.end < p.start) return no('The last day is before the first day.', 'end');
      if (p.end && p.end > today) return no('The last day can\'t be in the future. Leave it empty until it ends.', 'end');
      if (p.end && D.diff(p.start, p.end) > 90) return no('That is more than 90 days. Please check the dates.', 'end');
      const old = data.periods.find(x => x.id === p.id), others = data.periods.filter(x => x.id !== p.id);
      const later = others.some(x => x.start > p.start);
      if (!p.end && (input.noEnd || later)) {
        if (!input.noEnd) return no('A later period is saved, so this one has ended. Pick its last day, or tick "I don\'t remember".', 'end');
        p.noEnd = true;
      }
      const same = others.find(x => x.start === p.start);
      if (same) return no(`You already saved a period that starts on ${D.fmt(p.start)}.`);
      const stillOpen = others.find(x => P.isOpen(x, { ...data, periods: M.sortPeriods(others) }) && x.start < p.start);
      if (stillOpen) return { ...no(`The period from ${D.fmt(stillOpen.start)} has no last day yet. Give it one first.`), openId: stillOpen.id };
      for (const x of others) {
        const xEnd = P.lastDay(x, { ...data, periods: M.sortPeriods(others) }, today), pEnd = p.end || (p.noEnd ? p.start : today);
        if (p.start <= xEnd && x.start <= pEnd) return no(`These days overlap with the period from ${D.range(x.start, xEnd)}.`);
      }
      const periods = M.sortPeriods([...others, p]);
      // An answer about the time before a period is only kept while both ends of that time stay the same.
      if (old && old.start === p.start && old.gap) p.gap = old.gap;
      if (old?.seen >= p.start && !p.end) p.seen = old.seen;
      return { ok: true, periods: P.dropStaleGaps(data.periods, periods), id: p.id };
    },
    remove(data, id) {
      return P.dropStaleGaps(data.periods, data.periods.filter(p => p.id !== id));
    },
    dropStaleGaps(before, after) {
      const prev = (list, id) => { const i = list.findIndex(p => p.id === id); return i > 0 ? list[i - 1].start : null; };
      return after.map(p => {
        if (!p.gap || prev(before, p.id) === prev(after, p.id)) return p;
        const { gap, ...rest } = p; return rest;
      });
    },

    // The time from each start to the next one, and whether we may learn from it.
    cycles(data) {
      const list = data.periods, out = [], fresh = M.freshStart(data.settings);
      for (let i = 1; i < list.length; i++) {
        const from = list[i - 1].start, to = list[i].start;
        out.push({ id: list[i].id, from, to, days: D.diff(from, to), gap: list[i].gap || null, old: M.isBefore(fresh, from), // from before a change: never used, never asked about
          paused: data.settings.pauses.some(p => p.from < to && (p.to === null || p.to > from)) });
      }
      for (const c of out) {
        const others = out.filter(o => o !== c && !o.paused && !o.old && (o.gap === 'real' || (!o.gap && o.days >= 15))).map(o => o.days);
        const mid = others.length >= 3 ? M.median(others) : null;
        const long = mid ? c.days > 45 && c.days > 1.75 * mid : c.days > 60;
        c.ask = !c.gap && !c.paused && !c.old && (c.days < 15 ? 'short' : long ? 'long' : null) || null;
        c.use = !c.paused && !c.old && !c.ask && (!c.gap || c.gap === 'real');
      }
      return out;
    },
    // Things only the person can know.
    questions(data, today) {
      const q = P.cycles(data).filter(c => c.ask).map(c => ({ type: c.ask, id: c.id, from: c.from, to: c.to, days: c.days })).reverse();
      const last = P.latest(data);
      if (P.isOpen(last, data) && P.askOpen(last, today)) q.unshift({ type: 'open', id: last.id, from: last.start, days: D.diff(last.start, today) + 1 });
      return q;
    },
    // Bleeding was logged outside any saved period: what could it be?
    bleedQuestion(data, date, today) {
      const day = data.days[date];
      if (!M.isBleeding(day) || day.bleed === 'between' || P.on(date, data, today)) return null;
      const before = [...data.periods].reverse().find(p => p.start < date);
      const after = data.periods.find(p => p.start > date);
      const near = before && D.diff(P.lastDay(before, data, today), date) <= 3 ? before : null;
      const early = after && D.diff(date, after.start) <= 3 ? after : null;
      return { extend: near?.id || null, earlier: early?.id || null };
    },
  };
  M.median = list => { const a = [...list].sort((x, y) => x - y), m = a.length >> 1; return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2; };
})(globalThis.Meander ||= {});
