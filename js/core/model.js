// What can be tracked, and the shape of every saved record.
(function (M) {
  'use strict';
  const D = M.dates;
  const T = M.track = {
    level: { 1: 'Mild', 2: 'Medium', 3: 'Strong' },
    flow: { none: 'No bleeding', spotting: 'Spotting', light: 'Light', medium: 'Medium', heavy: 'Heavy' },
    pain: { cramps: 'Cramps', headache: 'Headache', back: 'Back pain', breasts: 'Sore breasts', joints: 'Sore joints' },
    body: { bloating: 'Bloating', tired: 'Very tired', nausea: 'Feeling sick', tummy: 'Upset tummy', dizzy: 'Dizzy', hot: 'Hot flushes' },
    mood: { calm: 'Calm', happy: 'Happy', sensitive: 'Sensitive', irritable: 'Irritable', anxious: 'Anxious', sad: 'Sad', swings: 'Up and down', foggy: 'Foggy' },
    energy: { 1: 'Low', 2: 'Okay', 3: 'High' },
    sleep: { 1: 'Bad', 2: 'Okay', 3: 'Good' },
    skin: { clear: 'Clear', spots: 'Spots or acne', oily: 'Oily', dry: 'Dry' },
    craving: { sweet: 'Sweet', salty: 'Salty', carbs: 'Bread and pasta', spicy: 'Spicy', hungry: 'More hungry', nohunger: 'Less hungry' },
    discharge: { none: 'None', sticky: 'Sticky', creamy: 'Creamy', stretchy: 'Clear and stretchy', watery: 'Watery', unusual: 'Not usual for me' },
  };
  // The groups on the log screen that a person can hide. Bleeding always stays.
  // Cards with a "None of these" answer. Without it, a card that was left empty says nothing at all.
  T.noneOf = ['pain', 'body', 'craving', 'custom'];
  T.groups = { pain: 'Pain', body: 'Body', mood: 'Mood', energy: 'Energy', sleep: 'Sleep', skin: 'Skin', craving: 'Food cravings', discharge: 'Discharge', custom: 'My own', note: 'Note' };
  M.situations = {
    none: 'None of these',
    hormones: 'I use hormonal birth control',
    changed: 'I changed to another kind of birth control',
    stopped: 'I stopped hormonal birth control not long ago',
    emergency: 'I took the emergency pill',
    pregnant: 'I am pregnant',
    birth: 'I gave birth not long ago',
    loss: 'My pregnancy ended early',
    after: 'I was pregnant not long ago', // from older versions. Only offered to somebody who had picked it.
    breastfeeding: 'I am breastfeeding',
    peri: 'I am in perimenopause (the years before periods stop)',
  };
  // Reasons a pause can have. Only for the ones in M.offerPause the app asks by itself: with the others it doesn't guess anyway.
  M.pausable = { hormones: 'hormonal birth control', changed: 'hormonal birth control', pregnant: 'pregnancy', birth: 'recent pregnancy', loss: 'recent pregnancy', after: 'recent pregnancy', breastfeeding: 'breastfeeding', peri: 'perimenopause' };
  M.offerPause = ['hormones', 'changed', 'peri'];

  // After one of these, cycles from before say nothing about the ones that come. So the app starts again: a fresh start.
  // `since` asks for the day. `line` is said instead of a guess. Kind, short, and no advice.
  // What the body does: hormones, changed: NHS, Irregular periods. birth, after, breastfeeding: NHS, When will my periods start again after pregnancy.
  // loss: NHS, Miscarriage, afterwards. emergency, also the week in `test`: MedlinePlus, Levonorgestrel (read again on 26 December 2026). For stopped the line only says what the app does, because no page we could open says more.
  M.changes = {
    hormones: { since: 'When did you start it?', line: 'Hormonal birth control can change when you bleed.' },
    changed: { since: 'When did you change it?', line: 'A new kind of birth control can change when you bleed.' },
    stopped: { since: 'When did you stop?', line: 'You stopped birth control, so your older cycles may not fit you any more.' },
    emergency: { since: 'When did you take it?', line: 'The emergency pill can move your next period, earlier or later.', test: 'If your next period is more than a week late, it is good to do a pregnancy test or ask a doctor.' },
    pregnant: { since: 'Since when, about?', line: 'You are pregnant, so there is no period to guess. You can still save how you feel.', quiet: true, none: true },
    birth: { since: 'When was the birth?', line: 'After a birth, periods come back in their own time.', quiet: true },
    loss: { since: 'When was that?', line: 'I\'m sorry if this is a hard time. Your cycle may need a while.', quiet: true },
    after: { since: 'When did the pregnancy end?', line: 'After a pregnancy, periods come back in their own time.', quiet: true },
    breastfeeding: { since: 'Since when, about?', line: 'While you breastfeed, periods can stay away for a while.', quiet: true },
    other: { line: 'Something changed for your body.', quiet: true },
  };
  // The one rule for "which cycles count". Every part of the app asks here, and it is worked out new each time from the whole list of changes.
  // Gives { from, why }, or null when nothing changed. from is null when a change is picked but its day is not known: then nothing older counts, and the app asks for the day.
  // A change on the list: the saved one (`fresh`), and a pause for one of these reasons that is over (the only trace in data from older versions).
  // The latest day always wins, so a newer change with an earlier day can't bring back cycles from before another one (`floor`).
  // What is picked now must be on the list as `fresh`. If not, nobody knows if an old pause belongs to it: so its day counts as not known.
  M.freshStart = s => {
    const f = s.fresh, now = M.changes[s.situation] ? s.situation : null; if (now && f?.why !== now) return { from: null, why: now };
    const list = s.pauses.filter(p => p.to && M.changes[p.why]).map(p => ({ from: p.to, why: p.why })); if (f) list.push({ from: later(f.from, f.floor), why: f.why });
    if (!list.length) return null;
    const last = list.reduce((a, b) => (b.from >= a.from ? b : a));
    return { from: last.from, why: now || (last.why === 'pregnant' ? 'other' : last.why) }; // "You are pregnant" is only said while that is picked
  };
  const later = (a, b) => (a && b ? D.max(a, b) : a || b || null);
  M.isBefore = (fresh, day) => !!fresh && (!fresh.from || day < fresh.from);
  M.freshLine = f => { const c = M.changes[f.why]; return c.none ? c.line : `${c.line} I need ${f.need === 1 ? 'one more finished cycle' : f.need === 2 ? 'two more finished cycles' : 'three new finished cycles'} before I guess.`; };
  // What to save when somebody picks something in About me. Once a change was picked, cycles from before it stay out, also when something else
  // or "None of these" is picked a moment later. Only "That was a mistake" (M.undoChange) takes a change back.
  // `had` and `was`: what was picked before, for "That was a mistake". `floor`: the day of the change before, so it still counts.
  M.newFresh = (s, why, from, more) => ({ from, why, set: null, had: s.situation, was: s.fresh, floor: s.fresh ? later(s.fresh.from, s.fresh.floor) : null, ...more });
  // A change that is picked but has no saved day (data from older versions): it counts from today.
  M.stampChange = (s, today, more) => (M.changes[s.situation] && s.fresh?.why !== s.situation ? M.newFresh(s, s.situation, today, { had: s.fresh ? null : 'none', ...more }) : s.fresh);
  M.pickSituation = (s, v, today) => {
    const was = { situation: s.situation, fresh: M.stampChange(s, today) }, start = why => M.newFresh(was, why, today, { set: today });
    const over = { hormones: 'stopped', changed: 'stopped', pregnant: 'other', breastfeeding: 'other' }[was.situation]; // these go on until they end, and the end is a change too
    return { situation: v, fresh: v === was.situation ? was.fresh : M.changes[v] ? start(v) : over ? start(over) : was.fresh };
  };
  // "That was a mistake": back to what was picked before. A pause that came with the mistake goes too, else it would still keep the older cycles out.
  // null when nobody knows what was picked before (data from older versions).
  M.undoChange = s => {
    const f = s.fresh; if (!f || f.had == null) return null;
    const mine = p => p.why === f.why && (!f.set || p.from >= f.set);
    return { situation: f.had, fresh: f.was, pauses: s.pauses.filter(p => !(mine(p) && p.to)).map(p => (mine(p) ? { ...p, why: null } : p)) };
  };

  const MAXNOTE = 50000, // the field takes 5,000; two windows can join two notes
     MAXNAME = 40;
  const isObj = v => !!v && typeof v === 'object' && !Array.isArray(v);
  const idOk = v => typeof v === 'string' && /^[A-Za-z0-9-]{1,40}$/.test(v) && v !== '__proto__' && v !== 'constructor';
  const has = (o, k) => typeof k !== 'object' && Object.hasOwn(o, k);
  const text = (v, max) => (typeof v === 'string' ? v.slice(0, max) : '');
  M.newId = () => 'x' + Array.from(crypto.getRandomValues(new Uint8Array(8)), b => b.toString(16).padStart(2, '0')).join('');

  // Each clean function gives { value, lost }. value is null when nothing can be saved from it.
  // lost is true when a part was damaged, so the caller can keep a copy of the original.
  M.cleanDay = raw => {
    if (!isObj(raw) || !D.valid(raw.date)) return { value: null, lost: true };
    let lost = false;
    const v = { date: raw.date }, bad = () => { lost = true; };
    const pick = (key, set, num) => {
      if (raw[key] == null) return;
      has(set, raw[key]) ? v[key] = num ? Number(raw[key]) : String(raw[key]) : bad();
    };
    const many = (key, set) => {
      if (raw[key] == null) return;
      if (!Array.isArray(raw[key])) return bad();
      const ok = [...new Set(raw[key].filter(x => has(set, x)))];
      if (ok.length !== raw[key].length) bad();
      if (ok.length) v[key] = ok;
    };
    pick('flow', T.flow); pick('energy', T.energy, true); pick('sleep', T.sleep, true); pick('discharge', T.discharge);
    many('mood', T.mood); many('skin', T.skin); many('craving', T.craving);
    if (raw.bleed != null) raw.bleed === 'between' ? v.bleed = 'between' : bad();
    if (raw.s != null) {
      if (!isObj(raw.s)) bad();
      else {
        const s = {};
        for (const k of Object.keys(raw.s)) (idOk(k) && [1, 2, 3].includes(raw.s[k])) ? s[k] = raw.s[k] : bad();
        if (Object.keys(s).length) v.s = s;
      }
    }
    if (raw.no != null) {
      if (!Array.isArray(raw.no)) bad();
      else { const ok = [...new Set(raw.no.filter(g => T.noneOf.includes(g)))]; if (ok.length !== raw.no.length) bad(); if (ok.length) v.no = ok; }
    }
    if (raw.note != null) { if (typeof raw.note !== 'string') bad(); else if (raw.note) v.note = text(raw.note, MAXNOTE); }
    v.updated = Number.isFinite(raw.updated) ? raw.updated : 0;
    return { value: v, lost };
  };
  M.isEmptyDay = d => Object.keys(d).every(k => k === 'date' || k === 'updated');

  M.gapAnswers = { real: 1, missed: 1, unsure: 1, ignore: 1 };
  M.cleanPeriod = raw => {
    if (!isObj(raw) || !D.valid(raw.start) || !idOk(raw.id)) return { value: null, lost: true };
    let lost = false;
    const v = { id: raw.id, start: raw.start, end: null };
    if (raw.end != null) (D.valid(raw.end) && raw.end >= raw.start) ? v.end = raw.end : lost = true;
    if (raw.noEnd && !v.end) v.noEnd = true;
    if (raw.seen != null) (D.valid(raw.seen) && raw.seen >= raw.start) ? v.seen = raw.seen : lost = true; // "still bleeding" on this day
    if (raw.gap != null) has(M.gapAnswers, raw.gap) ? v.gap = raw.gap : lost = true;
    v.updated = Number.isFinite(raw.updated) ? raw.updated : 0;
    return { value: v, lost };
  };

  // kind: 'soon' (period may start soon), 'day' (save how you feel), 'own' (own words, on picked weekdays, 0 = Sunday)
  M.cleanReminder = r => {
    if (!isObj(r) || !idOk(r.id) || !['soon', 'day', 'own'].includes(r.kind) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(r.time)) return null;
    const v = { id: r.id, kind: r.kind, time: r.time, on: r.on === true };
    if (D.valid(r.done)) v.done = r.done;
    if (r.kind === 'soon') v.lead = [1, 2, 3, 5, 7].includes(r.lead) ? r.lead : 3;
    if (r.kind === 'own') {
      v.text = text(r.text, 60).trim(); v.days = Array.isArray(r.days) ? [...new Set(r.days.filter(d => Number.isInteger(d) && d >= 0 && d <= 6))].sort() : [];
      if (!v.text || !v.days.length) return null;
    }
    return v;
  };

  // had is null when it is not known. Older versions kept only the day and the reason of the change before.
  const cleanFresh = (f, deep = 0) => {
    if (!isObj(f) || !D.valid(f.from) || !has(M.changes, f.why)) return null;
    const was = f.was && deep < 30 ? cleanFresh(f.was, deep + 1) : null, cut = f.was && !was; // too long ago, or damaged: then nobody can go back to it
    return { from: f.from, why: f.why, set: D.valid(f.set) ? f.set : null, had: !cut && has(M.situations, f.had) ? f.had : null, was, floor: D.valid(f.floor) ? f.floor : was && later(was.from, was.floor), ...(f.ask === true && { ask: true }) };
  };
  // Something half typed (js/core/half.js): the window it belongs to, the day typing began, the screen, and the fields.
  const HALVES = 50;
  M.cleanHalf = e => {
    if (!isObj(e) || !idOk(e.id) || !D.valid(e.on) || typeof e.at !== 'string' || !/^[a-z]{1,20}(\/[A-Za-z0-9-]{1,40})?$/.test(e.at)) return null;
    const v = { id: e.id, ...(idOk(e.w) && { w: e.w, n: Number.isInteger(e.n) ? e.n : 0 }), on: e.on, at: e.at, f: {} };
    for (const k of Object.keys(isObj(e.f) ? e.f : {})) if (idOk(k) && (typeof e.f[k] === 'boolean' || typeof e.f[k] === 'string')) v.f[k] = typeof e.f[k] === 'string' ? text(e.f[k], 1e6) : e.f[k];
    if (Array.isArray(e.asks)) v.asks = M.cleanLines(e.asks, M.shareAsks, 3);
    if (isObj(e.p)) { const p = e.p, day = x => (D.valid(x) ? x : ''); v.p = { start: day(p.start), end: day(p.end), noEnd: p.noEnd === true, state: ['open', 'ended'].includes(p.state) ? p.state : null }; }
    return v;
  };

  M.defaultSettings = () => ({
    v: 1, name: '', welcomed: false, situation: 'none', pauses: [], fresh: null, theme: 'auto', size: 'normal', weekStart: null,
    custom: [], hidden: [], lessons: [], own: null, created: null, lastBackup: null, backupLater: null, tips: [], lockAfter: 1,
    read: [], reminders: [], half: [],
    // Partner Mode. role: whose side this app opens on. helps: her list. shared: the last share made here. got: a share taken in. gotOver: when one ran out.
    role: 'me', helps: [], shared: null, got: null, gotOver: null,
    // The iPhone widget: what shows, how it looks, and what was last copied over (js/core/widget.js).
    widget: { show: [], open: false, lock: false, color: 'plum', look: 'auto', river: true, sent: null, sentOn: null },
  });
  M.cleanSettings = raw => {
    const v = M.defaultSettings();
    if (!isObj(raw)) return { value: v, lost: raw != null };
    let lost = false;
    const day = k => { if (raw[k] != null) D.valid(raw[k]) ? v[k] = raw[k] : lost = true; };
    const ids = k => { if (raw[k] != null) Array.isArray(raw[k]) ? v[k] = [...new Set(raw[k].filter(idOk))] : lost = true; };
    v.name = text(raw.name, MAXNAME); v.welcomed = raw.welcomed === true;
    if (has(M.situations, raw.situation)) v.situation = raw.situation;
    if (['auto', 'light', 'dark'].includes(raw.theme)) v.theme = raw.theme;
    if (['normal', 'big', 'biggest'].includes(raw.size)) v.size = raw.size;
    if ([0, 1, 6].includes(raw.weekStart)) v.weekStart = raw.weekStart;
    if ([0, 1, 5].includes(raw.lockAfter)) v.lockAfter = raw.lockAfter;
    day('created'); day('lastBackup'); day('backupLater'); day('gotOver'); ids('hidden'); ids('lessons'); ids('tips'); ids('read');
    if (raw.role === 'partner') v.role = 'partner';
    v.helps = M.cleanLines(raw.helps, M.shareHelps);
    v.widget = M.cleanWidget(raw.widget);
    for (const k of ['shared', 'got']) if (raw[k] != null) { v[k] = M.cleanShare(raw[k]); if (!v[k]) lost = true; }
    if (raw.pauses != null) {
      if (!Array.isArray(raw.pauses)) lost = true;
      else for (const p of raw.pauses) (isObj(p) && D.valid(p.from) && (p.to == null || (D.valid(p.to) && p.to >= p.from)))
        ? v.pauses.push({ from: p.from, to: p.to ?? null, why: has(M.pausable, p.why) ? p.why : null }) : lost = true;
    }
    if (raw.fresh != null) {
      v.fresh = cleanFresh(raw.fresh); if (!v.fresh) lost = true;
    }
    if (raw.half != null) { v.half = Array.isArray(raw.half) ? raw.half.map(M.cleanHalf).filter(Boolean).slice(-HALVES) : []; if (!Array.isArray(raw.half)) lost = true; }
    if (raw.reminders != null) {
      if (!Array.isArray(raw.reminders)) lost = true;
      else for (const r of raw.reminders) {
        const c = M.cleanReminder(r);
        c && !v.reminders.some(x => x.id === c.id || (c.kind !== 'own' && x.kind === c.kind)) ? v.reminders.push(c) : lost = true;
      }
    }
    if (raw.custom != null) {
      if (!Array.isArray(raw.custom)) lost = true;
      else for (const c of raw.custom) (isObj(c) && idOk(c.id) && text(c.name, MAXNAME).trim() && !v.custom.some(x => x.id === c.id))
        ? v.custom.push({ id: c.id, name: text(c.name, MAXNAME).trim(), off: c.off === true }) : lost = true;
    }
    if (raw.own != null) (isObj(raw.own) && D.valid(raw.own.date) && D.valid(raw.own.after)) ? v.own = { date: raw.own.date, after: raw.own.after } : lost = true;
    return { value: v, lost };
  };

  M.symptomName = (id, settings) => T.pain[id] || T.body[id] || settings.custom.find(c => c.id === id)?.name || 'A symptom you removed';
  M.isBleeding = d => !!d && ['light', 'medium', 'heavy'].includes(d.flow);
  M.empty = () => ({ settings: M.defaultSettings(), periods: [], days: {} });
  M.sortPeriods = list => [...list].sort((a, b) => (a.start < b.start ? -1 : a.start > b.start ? 1 : 0));
})(globalThis.Meander ||= {});
