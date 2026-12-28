// Saving a day. Every tap is saved right away.
(function (M) {
  'use strict';
  const D = M.dates, P = M.periods, T = M.track, h = M.h, A = M.app;
  // A note is half typed text like any other (js/core/half.js): every letter is kept at once, with the day of the page it was typed on.
  // A moment later it is saved with that day, and goes off the list only when that worked.
  let timer = null, writing = -1; const busy = new Map(), H = M.halves; // busy: notes being saved now. true: look again after that
  const field = () => document.querySelector('#main [data-half=note]');
  M.onLock.push(() => { clearTimeout(timer); timer = null; writing = -1; });
  M.noteBusy = id => (id ? busy.has(id) : busy.size > 0);
  M.writing = () => writing === A.visit && !!field() && document.activeElement === field(); // typed here, and the cursor is still in it
  M.logDate = arg => (D.valid(arg) && arg <= A.today ? arg : A.day);
  const save = async id => {
    if (busy.has(id)) return void busy.set(id, true);
    const e = H.get(id); if (!e || A.locked) return;
    const date = e.at.slice(4), text = e.f.note || '', had = A.data.days[date]?.note || '', next = M.mergeNote(e.f.was || '', had, text), box = A.data, before = box.days[date]; let ok = false;
    busy.set(id, false); const job = next === had || A.setDay(date, { note: next || null }, true), put = box.days[date];
    try { ok = await job; } finally { if (A.locked) busy.delete(id); }
    if (A.locked) return;
    if (!ok && A.data === box && box.days[date] === put) before ? box.days[date] = before : delete box.days[date]; // not saved and not read again: else the next try would think it is done
    const now = H.get(id), on = A.mine === id && field(), again = busy.get(id);
    if (!ok) { busy.delete(id); if (!on) A.bringBack(); else if (now && on.value !== now.f.note) A.put(on, now.f.note); return A.halfLine(); } // still half typed, on the screen or on the list
    const saved = A.data.days[date]?.note || ''; let v = now?.f.note ?? text, was = text; // what was typed in the meantime goes on after what is saved now
    if (v === text) v = was = saved; else if (v.startsWith(text)) { v = saved + v.slice(text.length); was = saved; }
    if (on) { on.asDrawn = saved; if (on.value !== v) { const at = [on.selectionStart, on.selectionEnd].map(n => n + v.length - on.value.length); on.value = v; if (document.activeElement === on) on.setSelectionRange(...at); } }
    if (v !== saved && now) H.put(id, { f: { note: v, was } }); busy.delete(id);
    if (v === saved) { H.drop(id); if (A.mine === id) A.mine = null; A.halfLine(); } else if (again || !on) save(id); else timer ||= setTimeout(M.flushNote, 600);
  };
  M.flushNote = () => { clearTimeout(timer); timer = null; if (A.locked || !A.ready) return; A.typed(); if (A.mine && H.get(A.mine)?.at.startsWith('log/')) save(A.mine); };
  // Notes that wait on the list: from a closed window, or because the device was full.
  M.finishNotes = () => { if (!A.locked && A.ready && A.data.settings.welcomed) for (const e of H.waiting()) if (e.at.startsWith('log/') && !(timer && e.id === A.mine) && H.take(e.id)) save(e.id); };

  M.screens.log = arg => {
    const today = A.today, date = M.logDate(arg), day = A.data.days[date] || {}, s = A.data.settings;
    const set = patch => { M.flushNote(); A.setDay(date, patch); };
    const chip = (k, text, on, tap) => h('button', { type: 'button', class: 'chip', 'data-k': k, 'aria-pressed': String(!!on), onclick: tap }, on && M.icon('check', 16), text);
    const many = (key, list) => Object.entries(list).map(([id, text]) => { const now = day[key] || [], on = now.includes(id); return chip(key + id, text, on, () => set({ [key]: on ? now.filter(x => x !== id) : [...now, id], ...(key === 'craving' ? { no: noted('craving') } : {}) })); });
    const one = (key, list, num) => Object.entries(list).map(([id, text]) => { const v = num ? Number(id) : id, on = day[key] === v; return chip(key + id, text, on, () => set({ [key]: on ? null : v, ...(key === 'flow' ? { bleed: null } : {}) })); });
    // "None of these" is a real answer. Without it, an empty card says nothing.
    const noted = g => (day.no || []).filter(x => x !== g);
    const none = (g, clear) => { const on = (day.no || []).includes(g); return chip('no' + g, 'None of these', on, () => set(on ? { no: noted(g) } : { no: [...noted(g), g], ...clear() })); };
    const strong = (g, list) => {
      const now = day.s || {}, on = Object.keys(list).filter(id => now[id]);
      return [h('div', { class: 'chips' }, Object.entries(list).map(([id, text]) => chip('s' + id, text, now[id], () => { const n = { ...now }; if (n[id]) delete n[id]; else n[id] = 1; set({ s: n, no: noted(g) }); })), none(g, () => ({ s: Object.fromEntries(Object.entries(now).filter(([k]) => !list[k])) }))),
        on.map(id => h('div', { class: 'level', role: 'group', 'aria-label': `How strong: ${list[id]}` }, h('span', {}, list[id]), h('div', { class: 'seg' }, [1, 2, 3].map(l => h('button', { type: 'button', 'data-k': `l${id}${l}`, 'aria-pressed': String(now[id] === l), onclick: () => set({ s: { ...now, [id]: l } }) }, T.level[l])))))];
    };
    const part = (id, title, hint, ...kids) => !s.hidden.includes(id) && M.card({ 'data-at': id }, h('h2', {}, title), hint && h('p', { class: 'muted' }, hint), kids);
    const custom = Object.fromEntries(s.custom.filter(c => !c.off || day.s?.[c.id]).map(c => [c.id, c.name]));
    const p = P.on(date, A.data, today), bleed = P.bleedQuestion(A.data, date, today);
    const move = n => A.go('log', D.add(date, n));

    return [
      h('header', { class: 'top day-top' }, h('h1', {}, date === today ? 'How is today?' : D.diff(date, today) === 1 ? 'How was yesterday?' : 'How was this day?'), h('p', { class: 'muted' }, 'Tap what fits. Skip what doesn\'t. It is saved right away.')),
      h('div', { class: 'dates', 'data-at': 'dates' }, h('button', { type: 'button', class: 'round', 'aria-label': 'Day before', 'data-k': 'prev', onclick: () => move(-1) }, M.icon('back')), h('b', {}, D.long(date)), h('button', { type: 'button', class: 'round', 'aria-label': 'Next day', 'data-k': 'next', disabled: date >= today, onclick: () => move(1) }, M.icon('next'))),
      arg !== date && date !== today && h('div', { class: 'ask oldday', 'data-t': 'old-day' }, h('p', {}, `A new day has begun. You were still writing, so this page stays on ${D.long(date)}.`), M.button('Go to today', () => A.go('log'), 'small')),
      M.card({ 'data-at': 'flow' }, h('h2', {}, 'Bleeding'), p && h('p', { class: 'muted' }, `Period, day ${D.diff(p.start, date) + 1}`), h('div', { class: 'chips' }, one('flow', T.flow)),
        bleed && h('div', { class: 'ask', role: 'group', 'aria-label': 'What was this bleeding?' }, h('b', {}, 'Is this your period?'), h('div', { class: 'stack' },
          bleed.extend && M.button('Yes, my last one is still going', () => { const x = A.data.periods.find(q => q.id === bleed.extend); savePeriod({ ...x, end: date, noEnd: false }); }, 'main'),
          bleed.earlier && M.button('Yes, it started this day already', () => { const x = A.data.periods.find(q => q.id === bleed.earlier); savePeriod({ ...x, start: date }); }, 'main'),
          M.button(bleed.extend || bleed.earlier ? 'Yes, a new one started' : 'Yes, it started', () => A.go('period', 'new-' + date), bleed.extend || bleed.earlier ? '' : 'main'), M.button('No, only bleeding in between', () => set({ bleed: 'between' }), 'quiet')))),
      part('mood', 'Mood', null, h('div', { class: 'chips' }, many('mood', T.mood))),
      part('pain', 'Pain', 'A good day? Tap "None of these". That helps me find patterns.', strong('pain', T.pain)),
      part('body', 'Body', null, strong('body', T.body)),
      part('energy', 'Energy', null, h('div', { class: 'chips' }, one('energy', T.energy, true))),
      part('sleep', 'Sleep last night', null, h('div', { class: 'chips' }, one('sleep', T.sleep, true))),
      part('skin', 'Skin', null, h('div', { class: 'chips' }, many('skin', T.skin))),
      part('craving', 'Food cravings', null, h('div', { class: 'chips' }, many('craving', T.craving), none('craving', () => ({ craving: null })))),
      part('discharge', 'Discharge', null, h('div', { class: 'chips' }, one('discharge', T.discharge))),
      part('custom', 'My own', Object.keys(custom).length ? null : 'Want to follow something else? Add it here.', Object.keys(custom).length > 0 && strong('custom', custom), M.button('Add my own symptom', () => A.go('track'), 'small')),
      part('note', 'Note', null, h('textarea', { rows: 3, maxlength: 5000, 'data-half': 'note', 'data-k': 'note', 'aria-label': 'Note for this day', placeholder: 'Only you can see this', oninput: () => { writing = A.visit; clearTimeout(timer); timer = setTimeout(M.flushNote, 600); }, onblur: () => M.flushNote() }, day.note || '')),
      M.button('Done', () => { M.flushNote(); A.go('today'); }, 'main wide', { 'data-t': 'done' }),
      h('button', { type: 'button', class: 'row plain', onclick: () => A.go('track') }, h('span', { class: 'grow' }, 'Choose what I track'), M.icon('next', 20)),
    ];
  };
  const savePeriod = p => {
    const r = P.save(A.data, p, A.today);
    if (!r.ok) { M.toast(r.error); return false; }
    A.setPeriods(r.periods); return true;
  };
})(globalThis.Meander ||= {});
