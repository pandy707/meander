// The owner's side of Partner Mode: pick, look at the exact preview, make the share, show it as a code or send it as text.
(function (M) {
  'use strict';
  const D = M.dates, h = M.h, A = M.app;
  const blank = () => ({ picks: [], asks: [], days: 3 });
  let now = blank(), visit = -1, day = null, failed = false; M.onLock.push(() => { now = blank(); });
  // Everything is off again each time the screen is opened, on a new day, and after locking.
  const fresh = () => { if (visit !== A.visit || day !== A.today) { now = { ...blank(), asks: visit === A.visit ? now.asks : [] }; visit = A.visit; day = A.today; failed = false; } };
  M.half.share = { get: () => (visit !== A.visit ? undefined : now.asks.length ? { asks: now.asks } : null), put: e => { fresh(); now.asks = e.asks || []; } }; // requests in own words come back, but every switch stays off
  const row = i => h('label', { class: 'switch' }, h('span', { class: 'grow' }, i.label, i.value && h('small', {}, i.value)), h('input', { type: 'checkbox', role: 'switch', checked: now.picks.includes(i.id), 'data-k': i.id, onchange: e => { now.picks = e.target.checked ? [...now.picks, i.id] : now.picks.filter(x => x !== i.id); A.render(); } }));
  const chips = (all, on, tap, max) => h('div', { class: 'chips' }, Object.entries(all).map(([id, text]) => h('button', { type: 'button', class: 'chip', 'data-k': id, 'aria-pressed': String(on.includes(id)), onclick: () => (on.includes(id) ? tap(on.filter(x => x !== id)) : on.length >= max ? M.toast(`${max} is the most.`) : tap([...on, id])) }, on.includes(id) && M.icon('check', 16), text)));
  const addOwn = (label, placeholder, known, on, tap, max) => h('form', { class: 'add', onsubmit: async e => { e.preventDefault(); const f = e.target.elements.own, [text] = M.cleanLines([f.value.replace(/^#+/, '')], known); if (!text) return f.focus(); if (on.length >= max) return M.toast(`${max} is the most.`); if (on.includes(text)) { f.value = ''; return; } await A.use(async () => (await tap([...on, text])) !== false); } }, h('input', { type: 'text', name: 'own', 'data-half': 'own', 'data-k': 'own', maxlength: 60, placeholder, 'aria-label': label, autocomplete: 'off' }), h('button', { class: 'btn' }, 'Add'));
  const own = (on, known, tap) => on.filter(x => !Object.hasOwn(known, x)).map(x => h('div', { class: 'item' }, h('span', { class: 'grow' }, x), M.button('Remove', () => tap(on.filter(y => y !== x)), 'small', { 'aria-label': `Remove ${x}` })));

  M.screens.share = arg => {
    if (arg === 'out') return out();
    fresh();
    const s = A.data.settings, items = M.shareItems(A.data, A.today), of = g => items.filter(i => i.group === g), can = of('cycle').filter(i => !i.no), cant = of('cycle').filter(i => i.no), feel = of('feel'), helps = of('helps');
    const r = M.makeShare(A.data, A.today, now.picks, now.asks, now.days), seen = M.readShare(M.shareText(r)).share, last = s.shared, setAsks = asks => { now.asks = asks; A.render(); };
    const make = async () => { if (M.shareEmpty(r)) return M.toast('Pick at least one thing first.'); failed = false;
      if (await A.use(() => A.set({ shared: r }, true), () => { now = blank(); })) A.go('share', 'out'); else if (!A.locked && A.route.name === 'share') { failed = true; A.render(); } }; // never on to an older share
    return [M.head('Share with a partner', 'Everything is off until you pick it.'),
      failed && M.card({ 'data-t': 'share-failed' }, h('p', { role: 'alert' }, 'This share could not be saved, so there is nothing to send yet. Your device may be full. What you typed is still here. Please make some room and try again.')),
      last && !failed && M.card({ class: 'flat' }, M.link('What you shared last', `Made ${D.fmt(last.m)}. ${last.u >= A.today ? `Runs out after ${D.fmt(last.u)}.` : 'It has run out.'}`, () => A.go('share', 'out'))),
      M.card({ 'data-at': 'picks' }, h('h2', {}, 'My cycle'), can.map(row), cant.map(i => h('div', { class: 'item cant' }, h('span', { class: 'grow' }, i.label, h('small', {}, i.no)))), !s.name && h('p', { class: 'muted' }, 'Want your name in it? Add it in About me.')),
      M.card({}, h('h2', {}, 'How I feel today'), feel.length ? feel.map(row) : [h('p', {}, 'Nothing saved for today that you could share.'), M.button('Tell the app how you feel', () => A.go('log'))]),
      M.card({ 'data-at': 'helps' }, h('h2', {}, 'What helps me'), helps.map(row), !helps.length && h('p', {}, 'Make a list once. Then pick from it each time.'), M.button(helps.length ? 'Change my list' : 'Make my list', () => A.go('helps'), 'small')),
      M.card({}, h('h2', {}, 'A small request'), h('p', { class: 'muted' }, 'Up to 3. Only for this share.'), chips(M.shareAsks, now.asks, setAsks, 3), own(now.asks, M.shareAsks, setAsks), addOwn('My own request', 'In your own words', M.shareAsks, now.asks, setAsks, 3)),
      M.card({}, M.choice('days', 'When does it run out?', [[1, 'Tonight'], [3, 'In 3 days'], [7, 'In 1 week'], [14, 'In 2 weeks']], now.days, v => { now.days = v; A.render(); }), r.u < D.add(A.today, now.days - 1) && h('p', { class: 'ask' }, `This one ends earlier, after ${D.fmt(r.u)}. My guess ends then, and later it would show that your period is late.`)),
      h('h2', { class: 'section', 'data-at': 'preview' }, 'This is exactly what they will see'),
      h('div', { class: 'preview', 'data-t': 'preview' }, M.shareEmpty(r) ? h('p', { class: 'muted' }, 'Nothing yet. Everything is off.') : M.partnerCards(seen)),
      M.card({}, h('h2', {}, 'Before you share'), h('ul', { class: 'bullets' }, h('li', {}, 'You can\'t take back what somebody already has. They could also take a photo of it.'), h('li', {}, 'Dates can be counted. Someone who knows when your next period may start can see when it is late.'), h('li', {}, 'You never have to share. No is a full answer, also when somebody asks.'))),
      M.button('Make the share', make, 'main wide', { 'data-t': 'make' }),
      M.card({}, h('details', {}, h('summary', {}, 'What is never shared'), h('ul', { class: 'bullets' }, ['Your notes', 'Discharge, and anything about sex', 'Pregnancy, birth control and what you picked in About me', 'Your own symptoms by name', 'Ovulation, "fertile" or "safe" days', 'Your older periods and days'].map(x => h('li', {}, x))), h('p', {}, 'If you want to tell them one of these, write it yourself as a request.')))];
  };

  // Always dark on white with a white edge, also in dark mode. Cameras need that.
  const code = text => { let q; try { q = M.qr(text, text.length > 230 ? 'L' : 'M'); } catch { return null; } if (q.length > 77) return null; const n = q.length + 8; let d = ''; q.forEach((r, y) => r.forEach((on, x) => { if (on) d += `M${x + 4} ${y + 4}h1v1h-1z`; })); return M.svg('svg', { viewBox: `0 0 ${n} ${n}`, class: 'qr', role: 'img', 'aria-label': 'Code for your partner to scan', 'shape-rendering': 'crispEdges' }, M.svg('rect', { width: n, height: n, fill: '#fff' }), M.svg('path', { d, fill: '#000' })); };
  const copy = async text => { try { await navigator.clipboard.writeText(text); M.toast('Copied.'); } catch { const f = document.getElementById('sharetext'); f.focus(); f.select(); M.toast('Copy the marked text.'); } };
  const send = async text => { try { await navigator.share({ text }); } catch (e) { if (e.name !== 'AbortError') copy(text); } };
  const out = () => {
    const r = A.data.settings.shared; if (!r) return [M.head('Share with a partner'), M.card({}, h('p', {}, 'There is no share yet.'), M.button('Make one', () => A.go('share'), 'main'))];
    const text = M.shareText(r), over = r.u < A.today, qr = !over && code(text);
    return [M.head('Your share', `Made ${D.fmt(r.m)}`),
      over ? M.card({}, h('p', {}, `It ran out after ${D.fmt(r.u)}.`), M.button('Make a new one', () => A.go('share'), 'main')) : [
        M.card({ 'data-t': 'code' }, h('h2', {}, 'Side by side?'), qr ? [h('p', {}, 'Your partner opens Meander, taps "Take in a share" and scans this.'), qr] : h('p', {}, 'This share is too long for a code. Send it as text.'),
          h('p', { class: 'muted' }, 'Not with the normal Camera app. It may offer to search the web for what is in the code.')),
        M.card({}, h('h2', {}, 'Not together?'), h('p', {}, 'Send the text in a message. It looks like random letters, but it is not locked. Anyone who gets it can read it with this app.'), navigator.share && M.button('Send it', () => send(text), 'main', { 'data-t': 'send' }), M.button('Copy the text', () => copy(text), navigator.share ? '' : 'main', { 'data-t': 'copy' }), h('textarea', { id: 'sharetext', readonly: true, rows: 3, 'aria-label': 'Text of the share' }, text))],
      M.card({}, h('p', {}, `Runs out after ${D.fmt(r.u)}. Then their app deletes it and shows only general help.`), h('p', {}, 'You can\'t take it back from somebody who has it.')),
      h('h2', { class: 'section' }, 'What is in it'), h('div', { class: 'preview' }, M.partnerCards(r)),
      M.button('Forget this share here', () => { A.set({ shared: null }, true); A.go('share'); M.toast('Forgotten on this phone. Your partner still has it, if they took it in.'); }, 'quiet wide')];
  };
  M.screens.helps = () => {
    const on = A.data.settings.helps, tap = helps => A.set({ helps });
    return [M.head('What helps me', 'Only a list for you. It is shared only when you pick from it.'), M.card({ 'data-at': 'helplist' }, h('p', {}, 'Tap what is true for you.'), chips(M.shareHelps, on, tap, 12), own(on, M.shareHelps, tap), addOwn('My own', 'Like: rub my feet', M.shareHelps, on, tap, 12)), M.button('Done', () => A.go('share'), 'main wide')];
  };
})(globalThis.Meander ||= {});
