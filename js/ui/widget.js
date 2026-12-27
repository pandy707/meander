// The iPhone widget: pick what shows, see it, copy the short text, and set it up step by step.
(function (M) {
  'use strict';
  const D = M.dates, h = M.h, A = M.app, SCRIPT = 'scriptable:///run/' + M.widgetName + '?take=1'; // no dates in the address, ever
  let size = 'small';
  const put = more => A.set({ widget: { ...A.data.settings.widget, ...more } });
  const copy = async (text, done, id) => { try { await navigator.clipboard.writeText(text); M.toast(done); return true; } catch { const f = document.getElementById(id); f.closest('details').open = true; f.focus(); f.select(); M.toast('Copy the marked text yourself.'); return false; } };

  // About what the widget will look like. Same words and same dots as the script, because both use the same functions.
  const picture = (family, s, day) => {
    const lock = family === 'lock', m = M.widgetModel(s, day, lock), p = M.widgetPaint(s.c), z = M.widgetDots(), dark = s.t === 'dark' || (s.t === 'auto' && (document.documentElement.dataset.theme === 'dark' || (document.documentElement.dataset.theme !== 'light' && matchMedia('(prefers-color-scheme: dark)').matches))), c = i => p[i + (dark ? 5 : 0)];
    const dots = !lock && s.r && (family !== 'small' || m.lines.length < 2) && (family !== 'medium' || m.lines.length < 3) && M.svg('svg', { viewBox: '0 0 116 40', 'aria-hidden': 'true', class: 'w-river' }, m.dots.map(d => [M.svg('circle', { cx: d.x * 116, cy: d.y * 40, r: d.here ? 4 : 2.4, fill: z[d.c] }), d.here && M.svg('circle', { cx: d.x * 116, cy: d.y * 40, r: 2, fill: '#fff' })]));
    if (lock) return h('div', { class: 'w w-lock', 'data-t': 'w-preview' }, h('b', {}, m.label ? `${m.label}: ${m.big}` : m.big), m.lines[0] && h('span', {}, m.lines[0]), m.age && h('small', {}, m.age));
    return h('div', { class: `w w-${family}`, 'data-t': 'w-preview', style: { background: `linear-gradient(${c(0)}, ${c(1)})`, color: c(2) } },
      h('div', { class: 'w-row' }, h('div', { class: 'w-words' }, m.label && h('span', { class: 'w-label', style: { color: c(4) } }, m.label), h('b', { class: m.plain ? 'w-name' : 'w-big' }, m.big), m.lines.slice(0, family === 'small' ? 2 : family === 'medium' ? 3 : 4).map(l => h('span', {}, l))), family === 'medium' && dots), family !== 'medium' && dots, m.age && h('small', { style: { color: c(3) } }, m.age + (m.note && family !== 'small' ? '. ' + m.note : '')));
  };

  const box = (id, text, more = {}) => h('textarea', { id, readonly: true, rows: 3, 'aria-label': 'Text for the widget', ...more }, text);
  const done = r => put({ sent: M.widgetSent(r), sentOn: A.today });
  const textBox = r => box('w-text', M.widgetText(r), { oncopy: () => setTimeout(() => done(r)) }); // copied by hand counts too
  const update = async () => {
    const r = M.widgetData(A.data, A.today); if (!await copy(M.widgetText(r), 'Copied. Now tap "Open Scriptable".', 'w-text')) return;
    await done(r);
  };
  const open = (text, kind) => h('a', { class: 'btn ' + kind, href: SCRIPT, 'data-t': 'open-script' }, text);
  M.screens.widget = () => {
    const w = A.data.settings.widget, r = M.widgetData(A.data, A.today), old = M.widgetOld(A.data, A.today), flip = (k, label, sub) => h('label', { class: 'switch' }, h('span', { class: 'grow' }, h('b', {}, label), sub && h('small', {}, sub)), h('input', { type: 'checkbox', role: 'switch', checked: w[k], 'data-k': 'w-' + k, onchange: () => put({ [k]: !w[k] }) }));
    return [M.head('iPhone widget', 'See your cycle on your Home Screen.'),
      M.card({ 'data-at': 'wlook' }, h('h2', {}, 'About like this'), h('div', { class: 'chips', role: 'group', 'aria-label': 'Size' }, [['small', 'Small'], ['medium', 'Medium'], ['large', 'Large'], ['lock', 'Lock Screen']].map(([k, t]) => h('button', { type: 'button', class: 'chip', 'aria-pressed': String(size === k), 'data-k': 'size-' + k, onclick: () => { size = k; A.render(); } }, t))),
        h('div', { class: 'w-stage' }, picture(size, r, A.today)), h('div', { class: 'chips', role: 'group', 'aria-label': 'Color' }, Object.entries(M.widgetColors).map(([k, t]) => h('button', { type: 'button', class: 'chip', 'aria-pressed': String(w.color === k), 'data-k': 'color-' + k, onclick: () => put({ color: k }) }, h('span', { class: 'w-dot', 'aria-hidden': 'true', style: { background: M.widgetPaint(k)[4] } }), t))),
        h('p', { class: 'muted' }, 'The real one can look a bit different. We could not try it on a real iPhone yet.')),
      M.card({ 'data-at': 'wshow' }, h('h2', {}, 'What shows'), h('p', {}, 'Anyone who sees your phone can read it. So everything is off until you switch it on.'),
        Object.entries(M.widgetShows).map(([k, [t, sub]]) => h('label', { class: 'switch' }, h('span', { class: 'grow' }, h('b', {}, t), h('small', {}, sub)), h('input', { type: 'checkbox', role: 'switch', checked: w.show.includes(k), 'data-k': 'show-' + k, onchange: () => put({ show: w.show.includes(k) ? w.show.filter(x => x !== k) : [...w.show, k] }) }))),
        M.choice('words', 'Words', [[false, 'Careful', 'Like "Day 12" and "Guess: in 9 to 15 days"'], [true, 'Open', 'Like "Period may start in 9 to 15 days"']], w.open, v => put({ open: v })), flip('lock', 'Also on the Lock Screen', 'People can read it without opening your phone')),
      M.card({ 'data-at': 'wget' }, h('h2', {}, old ? 'Your widget has old dates' : 'Put it on your widget'), h('p', {}, w.sent ? `You last copied it on ${D.fmt(w.sentOn)}. ${old ? 'Something changed since then.' : 'Nothing changed since then.'}` : 'First time? Set it up first. It takes about 5 minutes.'),
        !w.sent && M.button('Set it up', () => A.go('setup'), 'main'), M.button('Update my widget', update, w.sent ? 'main' : '', { 'data-t': 'w-update' }), w.sent && h('p', {}, 'Then tap this. If nothing opens, tap the widget itself and pick "Use the copied text".'), w.sent && open('Open Scriptable', ''), w.sent && M.button('Show the setup again', () => A.go('setup'), 'quiet'),
        h('details', {}, h('summary', {}, 'What is in the text'), h('ul', { class: 'bullets', 'data-t': 'w-inside' }, inside(r).map(x => h('li', {}, x))), h('p', { class: 'muted' }, 'It is not locked. It stays on the clipboard until Scriptable takes it, and with some Apple settings your other Apple devices can paste it too. Notes, feelings and older periods are never in it.'), textBox(r))),
      M.card({}, h('h2', {}, 'How it looks'), M.choice('wlook', 'Light or dark', Object.entries(M.widgetLooks), w.look, v => put({ look: v })), flip('river', 'The river picture', 'It only shows where you are if "Which day of my cycle" is on'))];
  };
  const inside = r => ['The day you copied it: ' + D.fmt(r.m), r.a && 'First day of your last period: ' + D.fmt(r.a), r.z && (r.z[1] ? 'That your period is still going' : 'Last day of that period: ' + D.fmt(r.z[0])), r.n && 'The guess: ' + D.range(r.n[0], r.n[1]), r.e && 'Around ovulation, an estimate: ' + D.range(r.e[0], r.e[1]), 'What you picked here, and the colors'].filter(Boolean);

  M.screens.setup = () => {
    const w = A.data.settings.widget, code = M.widgetScript(), step = (n, title, ...kids) => M.card({ 'data-t': 'step-' + n }, h('p', { class: 'eyebrow' }, `Step ${n} of 5`), h('h2', {}, title), kids);
    return [M.head('Set up the widget', 'Once, about 5 minutes, on your iPhone.'),
      !/iP(hone|ad|od)/.test(navigator.userAgent) && M.card({ class: 'next', 'data-t': 'not-iphone' }, h('h2', {}, 'Is this your iPhone?'), h('p', {}, 'It does not look like it. The widget needs this app on your iPhone first, with your periods in it. Then do these steps there.'), M.button('How to get it there', () => A.go('help', 'install'))),
      step(1, 'Get Scriptable', h('p', {}, 'Open the App Store, search for "Scriptable" and get it. It is free. The maker is not us.')),
      step(2, 'Copy the script', h('p', {}, 'A script is a small program. This one only reads the short text you give it. It never uses the internet.'), M.button('Copy the script', () => copy(code, 'Script copied.', 'w-code'), 'main', { 'data-t': 'w-copy' }), h('details', {}, h('summary', {}, 'Look at the script'), h('textarea', { id: 'w-code', readonly: true, rows: 6, 'aria-label': 'The script', spellcheck: 'false' }, code))),
      step(3, 'Put it in Scriptable', h('ol', { class: 'steps' }, h('li', {}, 'Open Scriptable. Tap the plus at the top.'), h('li', {}, 'Touch the empty page, and tap Paste.'), h('li', {}, 'Tap the name at the top and call it ', h('b', {}, M.widgetName), '. The name must be exactly this.'), h('li', {}, 'Tap Done.'))),
      step(4, 'Give it your dates', h('p', {}, w.show.length ? 'What shows is already picked. You can change it any time.' : 'Nothing is picked yet, so the widget will show only its name and a river.'), M.button(w.show.length ? 'Change what shows' : 'Pick what shows', () => A.go('widget')), M.button('Update my widget', update, 'main', { 'data-t': 'w-update' }), h('details', {}, h('summary', {}, 'Look at the text'), textBox(M.widgetData(A.data, A.today))), h('p', {}, 'Now tap the button below. If nothing opens, open Scriptable yourself and tap the script, then "Yes, use the copied text". If the iPhone asks if it may paste, tap Allow. It says "Your widget is updated".'), open('Open Scriptable', '')),
      step(5, 'Put it on your Home Screen', h('ol', { class: 'steps' }, h('li', {}, 'Hold your finger on an empty place of the Home Screen until the icons shake.'), h('li', {}, 'Tap Edit or the plus at the top, then Add Widget. Search for Scriptable.'), h('li', {}, 'Pick a size and tap Add Widget.'), h('li', {}, 'Hold your finger on the new widget and tap Edit Widget. At Script, pick ', h('b', {}, M.widgetName), '.')), h('p', {}, 'For the Lock Screen: hold your finger on it, tap Customize, then add Scriptable below the clock.')),
      M.card({}, h('h2', {}, 'Later'), h('p', {}, 'The widget counts the days by itself. When you save a new period, tap "Update my widget" here, then "Open Scriptable". The Today page reminds you.'), h('p', {}, 'Want a second widget in another color? In Edit Widget, write a color at Parameter: plum, river, rose, sage or sand.'), h('p', { class: 'muted' }, 'These steps come from the short guide of Scriptable and from how iPhones usually work. We could not try them on a real iPhone yet, so a button may have another name.'), M.button('Done', () => A.go('widget'), 'main'))];
  };
  M.widgetCard = () => M.widgetOld(A.data, A.today) && M.card({ class: 'next', 'data-t': 'widget-old' }, h('p', { class: 'eyebrow' }, 'iPhone widget'), h('h2', {}, 'Your widget has old dates'), h('p', {}, 'Something changed since you last updated it.'), M.button('Update it', () => A.go('widget'), 'main'), M.button('I don\'t use it anymore', () => put({ sent: null, sentOn: null }), 'quiet'));
})(globalThis.Meander ||= {});
