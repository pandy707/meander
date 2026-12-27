// Days are strings like '2027-03-09': the person's own local day. All day maths goes through Date.UTC,
// so summer time and time zones can never move a day.
(function (M) {
  'use strict';
  const DAY = 86400000;
  const pad = n => String(n).padStart(2, '0');
  const parts = s => s.split('-').map(Number);
  const ms = s => { const [y, m, d] = parts(s); return Date.UTC(y, m - 1, d); };
  const from = t => { const d = new Date(t); return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`; };

  // The app speaks English, so dates do too. An English phone keeps its own order (day or month first).
  const lang = globalThis.navigator?.language || 'en';
  const D = M.dates = {
    locale: /^en\b/i.test(lang) ? lang : 'en',
    valid: s => typeof s === 'string' && /^(19|20|21)\d\d-\d\d-\d\d$/.test(s) && from(ms(s)) === s,
    today: (now = new Date()) => `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`,
    add: (s, n) => from(ms(s) + n * DAY),
    diff: (a, b) => Math.round((ms(b) - ms(a)) / DAY), // days from a to b
    weekday: s => new Date(ms(s)).getUTCDay(), // 0 = Sunday
    min: (a, b) => (a < b ? a : b),
    max: (a, b) => (a > b ? a : b),
    list(a, b) { const out = []; for (let d = a; d <= b; d = D.add(d, 1)) out.push(d); return out; },
    addMonths(ym, n) { const [y, m] = parts(ym); const t = y * 12 + (m - 1) + n; return `${Math.floor(t / 12)}-${pad(t % 12 + 1)}`; },
    // The days of one month, with empty places before the first so weekdays line up.
    monthGrid(ym, weekStart = 0) {
      const first = ym + '-01', blanks = (D.weekday(first) - weekStart + 7) % 7;
      return [...Array(blanks).fill(null), ...D.list(first, D.add(D.addMonths(ym, 1) + '-01', -1))];
    },
    fmt: (s, opts = { day: 'numeric', month: 'long' }) => new Date(ms(s)).toLocaleDateString(D.locale, { ...opts, timeZone: 'UTC' }),
    short: s => D.fmt(s, { day: 'numeric', month: 'short' }),
    long: s => D.fmt(s, { weekday: 'long', day: 'numeric', month: 'long' }),
    full: s => D.fmt(s, { day: 'numeric', month: 'short', year: 'numeric' }),
    range: (a, b) => (a === b ? D.short(a) : `${D.short(a)} to ${D.short(b)}`),
  };
})(globalThis.Meander ||= {});
