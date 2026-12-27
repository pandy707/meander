// The one small object other parts may read: the Today screen now, the partner snapshot and the widget later.
// It holds dates, never day counts, so whoever shows it can count the days again tomorrow.
(function (M) {
  'use strict';
  const D = M.dates, P = M.periods;
  M.summary = (data, today) => {
    const g = M.predict(data, today), last = P.latest(data), len = M.periodLength(data);
    const own = data.settings.own;
    return {
      v: 1, made: today, state: g.state, why: g.why || null,
      // Too little known since a change like a birth or a new pill. quiet: don't even count days from the bleeding before it.
      fresh: g.fresh ? { why: g.fresh.why, need: g.fresh.need, quiet: !!M.changes[g.fresh.why].quiet && (!last || !!M.changes[g.fresh.why].none || M.isBefore(g.fresh, last.start)) } : null,
      start: last?.start || null, lastDay: last ? P.lastDay(last, data, today) : null, open: P.isOpen(last, data) && !P.askOpen(last, today),
      next: g.next || null, need: g.need || null, lengths: g.r ? { shortest: g.r.shortest, longest: g.r.longest } : null, changed: g.r?.changed || null, egg: g.egg || null,
      own: own && last && !g.fresh && own.after === last.start ? own.date : null,
      usualPeriod: len ? { shortest: len.shortest, longest: len.longest } : null,
    };
  };
  // What a summary means on a given day. Uses nothing but the summary.
  M.view = (s, day) => {
    const v = { cycleDay: null, onPeriod: false, periodDay: null, endedAgo: null, phase: 'unknown', when: s.state, daysFrom: null, daysTo: null, daysLate: 0 };
    if (!s.start || day < s.start) return v;
    v.cycleDay = D.diff(s.start, day) + 1;
    v.onPeriod = day <= s.lastDay || (s.open && D.diff(s.start, day) < 10);
    if (v.onPeriod) { v.periodDay = v.cycleDay; v.phase = 'period'; } else if (!s.open) v.endedAgo = D.diff(s.lastDay, day);
    if (s.fresh?.quiet && !v.onPeriod) v.cycleDay = v.endedAgo = null;
    if (s.state !== 'ready') return v;
    v.daysFrom = D.diff(day, s.next.from); v.daysTo = D.diff(day, s.next.to); v.daysLate = Math.max(0, -v.daysTo);
    v.when = v.daysLate ? 'late' : v.daysFrom <= 0 ? 'now' : v.daysFrom <= 5 ? 'soon' : 'later';
    if (!v.onPeriod && !v.daysLate && s.egg) v.phase = day < s.egg.from ? 'before' : day > s.egg.to ? 'after' : s.egg.clear ? 'around' : 'unknown';
    return v;
  };
})(globalThis.Meander ||= {});
