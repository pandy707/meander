// What a partner may see. A share is a small picture of one moment, made only from the things that were picked.
// It is built up from nothing: a thing that is off is never put in. Notes, sex, discharge, pregnancy, birth control, own symptom names,
// ovulation and history are not in the list below, so they can't be shared at all.
// Keys: v version, m made on, u runs out after, n name, w where in the cycle, d day of the period, x next period from-to, f how today feels, h what helps, a requests.
(function (M) {
  'use strict';
  const D = M.dates, T = M.track;
  const FEEL = M.shareFeel = { ...T.pain, ...T.body, low: 'Low energy', badsleep: 'Slept badly', ...T.mood };
  const HELPS = M.shareHelps = { '#pad': 'A heating pad', '#tea': 'A warm drink', '#food': 'Something easy to eat', '#quiet': 'Quiet time', '#space': 'Some space', '#hug': 'A hug', '#chores': 'Help with chores', '#walk': 'A short walk together', '#ask': 'Being asked first' };
  const ASKS = M.shareAsks = { '#apad': 'Heating pad please', '#aspace': 'Space today', '#ahug': 'A hug please', '#adinner': 'Could you take care of dinner?', '#achores': 'Could you do the chores today?', '#aquiet': 'A quiet evening please' };
  const WHERE = { period: 1, soon: 1, between: 1, late: 1 }, MAXDAYS = 14, LASTS = M.shareLasts = [1, 3, 7, 14], LINE = 60;
  M.shareLine = x => HELPS[x] || ASKS[x] || x;
  M.cleanLines = (raw, known, max = 12) => (Array.isArray(raw) ? [...new Set(raw.filter(x => typeof x === 'string').map(x => x.replace(/\s+/g, ' ').trim().slice(0, LINE)).filter(x => x && (!x.startsWith('#') || Object.hasOwn(known, x))))].slice(0, max) : []);

  // Everything that could be shared today, each with the words for the switch. `no` says why something is not possible now. Only shown to the owner.
  M.shareItems = (data, today) => {
    const s = data.settings, sum = M.summary(data, today), v = M.view(sum, today), out = [], day = data.days[today] || {};
    // In these situations a guess, or even its absence next to a period, could give the situation away.
    const paused = s.pauses.some(p => p.to === null), hush = paused || !!sum.fresh || ['pregnant', 'birth', 'loss', 'after', 'breastfeeding'].includes(s.situation), blood = v.onPeriod && s.situation !== 'pregnant';
    const add = (id, group, label, value, put, no) => out.push({ id, group, label, value, put, no: no || null });
    const never = hush ? 'Not possible now. Guesses are paused, or do not fit what you said in About me.' : 'Not possible yet. I have no guess.';
    if (s.name) add('name', 'cycle', 'My name', s.name, { n: s.name });
    const late = !hush && !v.onPeriod && v.when === 'late', ready = !hush && sum.state === 'ready' && !late;
    const w = blood ? 'period' : ready ? (v.when === 'later' ? 'between' : 'soon') : null;
    add('where', 'cycle', 'Where I am now', { period: 'On my period', soon: 'A period may come soon', between: 'Between periods' }[w], { w }, w ? null : late ? 'Not possible now. It would show that your period is late. That has its own switch.' : never);
    if (blood) add('day', 'cycle', 'Which day of my period', `Day ${v.periodDay}`, { w: 'period', d: v.periodDay });
    add('next', 'cycle', 'When my next period may start', ready ? D.range(sum.next.from, sum.next.to) : null, ready ? { x: [sum.next.from, sum.next.to] } : null, ready ? null : late ? 'Not possible now. The days of my guess are over.' : never);
    if (late) add('late', 'cycle', 'That my period is late', 'Later than my guess. No number of days.', { w: 'late' });
    const feel = (id, l) => add('f-' + id, 'feel', FEEL[id], l ? T.level[l] : null, { f: { [id]: l || 1 } });
    for (const [id, l] of Object.entries(day.s || {})) if (T.pain[id] || T.body[id]) feel(id, l);
    if (day.energy === 1) feel('low'); if (day.sleep === 1) feel('badsleep'); for (const m of day.mood || []) feel(m);
    for (const x of s.helps) add('h-' + x, 'helps', M.shareLine(x), null, { h: [x] });
    return out;
  };
  // picks: ids that are on. asks: requests written for this share. days: how long it lasts.
  M.makeShare = (data, today, picks, asks = [], days = 3) => {
    const r = { v: 1, m: today, u: D.add(today, Math.min(MAXDAYS, Math.max(1, days)) - 1) };
    for (const i of M.shareItems(data, today)) {
      if (i.no || !picks.includes(i.id)) continue;
      const p = i.put; if (p.f) r.f = { ...r.f, ...p.f }; else if (p.h) r.h = [...(r.h || []), ...p.h]; else Object.assign(r, p);
    }
    const a = M.cleanLines(asks, ASKS, 3); if (a.length) r.a = a;
    // A guess in a share runs out with the last day of the guess. Otherwise the partner's app would show, day by day, that a period is late.
    const s = M.summary(data, today); if (r.x) r.u = D.min(r.u, s.next.to);
    // When the dates themselves were not picked, the run-out date must not give the last one away. So only one of the usual lengths.
    else if ((r.w === 'soon' || r.w === 'between') && s.next && r.u > s.next.to) r.u = D.add(today, LASTS.filter(n => D.add(today, n - 1) <= s.next.to).pop() - 1);
    return r;
  };
  M.shareEmpty = r => !Object.keys(r).some(k => !['v', 'm', 'u', 'n'].includes(k));

  // Takes only what it knows, so a broken or made-up share can't bring anything else in.
  M.cleanShare = raw => {
    if (!raw || typeof raw !== 'object' || raw.v !== 1 || !D.valid(raw.m) || !D.valid(raw.u) || raw.u < raw.m) return null;
    const r = { v: 1, m: raw.m, u: D.min(raw.u, D.add(raw.m, MAXDAYS - 1)) };
    if (typeof raw.n === 'string' && raw.n.trim()) r.n = raw.n.trim().slice(0, 40);
    if (typeof raw.w === 'string' && Object.hasOwn(WHERE, raw.w)) r.w = raw.w;
    if (r.w === 'period' && Number.isInteger(raw.d) && raw.d > 0 && raw.d < 100) r.d = raw.d;
    if (Array.isArray(raw.x) && D.valid(raw.x[0]) && D.valid(raw.x[1]) && raw.x[0] <= raw.x[1]) r.x = [raw.x[0], raw.x[1]];
    if (raw.f && typeof raw.f === 'object') { const f = {}; for (const k of Object.keys(raw.f)) if (Object.hasOwn(FEEL, k) && [1, 2, 3].includes(raw.f[k])) f[k] = raw.f[k]; if (Object.keys(f).length) r.f = f; }
    const h = M.cleanLines(raw.h, HELPS), a = M.cleanLines(raw.a, ASKS, 3); if (h.length) r.h = h; if (a.length) r.a = a;
    return r;
  };

  // As text: MEANDER1.<the share>.<check>. Not secret: anyone who gets it can read it, and the app says so.
  const check = t => { let x = 0x811c9dc5; for (let i = 0; i < t.length; i++) x = Math.imul(x ^ t.charCodeAt(i), 0x01000193) >>> 0; return x.toString(36); };
  M.shareText = r => { const b = btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(r)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); return `MEANDER1.${b}.${check(b)}`; };
  // Gives { share } or { error: 'none' | 'newer' | 'broken' }.
  M.readShare = text => {
    const find = t => String(t).slice(0, 20000).match(/MEANDER(\d+)\.([\w-]+)\.([0-9a-z]+)/), all = [find(text), find(String(text).replace(/\s+/g, ''))].filter(Boolean);
    if (!all.length) return { error: /MEANDER\d/.test(text) ? 'broken' : 'none' };
    if (all[0][1] !== '1') return { error: 'newer' };
    for (const m of all) if (check(m[2]) === m[3]) try { const share = M.cleanShare(JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(m[2].replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0))))); if (share) return { share }; } catch { /* broken */ }
    return { error: 'broken' };
  };
})(globalThis.Meander ||= {});
