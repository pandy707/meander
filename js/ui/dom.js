// Small helpers to build the page. Text always goes in as text, so nothing a person types can run as code.
(function (M) {
  'use strict';
  const SVG = 'http://www.w3.org/2000/svg';
  const fill = (e, kids) => { for (const k of kids.flat(Infinity)) if (k != null && k !== false && k !== '') e.append(k); return e; };
  const make = ns => (tag, attrs, ...kids) => {
    const e = ns ? document.createElementNS(ns, tag) : document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v == null || v === false) continue;
      if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
      else if (!ns && ['value', 'checked', 'disabled', 'selected', 'htmlFor'].includes(k)) e[k] = v;
      else if (k === 'style') Object.assign(e.style, v);
      else e.setAttribute(k, v === true ? '' : v);
    }
    return fill(e, kids);
  };
  const h = M.h = make(null), svg = M.svg = make(SVG);

  const PATHS = {
    today: 'M4 8c4-5 7 3 11 0s5-2 5-2M4 13c4-5 7 3 11 0s5-2 5-2M4 18c4-5 7 3 11 0s5-2 5-2', calendar: 'M4 9h16M8 3v4M16 3v4M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z',
    partner: 'M12 20C5 15 3.5 11.500 3.500 8.800A4.300 4.300 0 0 1 12 7a4.300 4.300 0 0 1 8.500 1.800C20.500 11.500 19 15 12 20z', ideas: 'M4 10h16v10H4zM3 6.500h18V10H3zM12 6.500V20M12 6.500C9 6.500 7 5.500 7.500 4S11 3.500 12 6.500c1-3 4-4 4.500-2.500S15 6.500 12 6.500z',
    log: 'M12 5v14M5 12h14', learn: 'M12 6c-2-2-5-2-8-2v14c3 0 6 0 8 2 2-2 5-2 8-2V4c-3 0-6 0-8 2zM12 6v14', more: 'M5 7h14M5 12h14M5 17h9',
    back: 'M15 5l-7 7 7 7', next: 'M9 5l7 7-7 7', check: 'M5 12.5l4.5 4.5L19 7.5', search: 'M11 5a6 6 0 1 0 0 12 6 6 0 0 0 0-12zM15.5 15.5L20 20', lock: 'M7 11V8a5 5 0 0 1 10 0v3M6 11h12v9H6z', close: 'M6 6l12 12M18 6L6 18',
  };
  PATHS.plearn = PATHS.learn; PATHS.pmore = PATHS.more;
  M.icon = (name, size = 24) => svg('svg', { viewBox: '0 0 24 24', width: size, height: size, 'aria-hidden': 'true', class: 'icon' }, svg('path', { d: PATHS[name] }));

  M.button = (text, onclick, kind = '', more = {}) => h('button', { type: 'button', class: 'btn ' + kind, onclick, ...more }, text);
  M.card = (attrs, ...kids) => h('section', { ...attrs, class: 'card ' + (attrs?.class || '') }, ...kids);
  M.link = (text, sub, onclick, more = {}) => h('button', { type: 'button', class: 'row', onclick, ...more }, h('span', { class: 'grow' }, h('b', {}, text), sub && h('small', {}, sub)), M.icon('next', 20));
  M.field = (label, input, hint) => h('label', { class: 'field' }, h('span', {}, label), input, hint && h('small', {}, hint));
  // A date field. onpick must not redraw the screen: while someone types a year, or turns the wheel on an iPhone,
  // a new field in its place would throw away what they have so far.
  M.dateField = (id, label, value, onpick, more = {}) => h('input', { type: 'date', id, 'data-k': id, 'aria-label': label, value, ...more, onchange: e => onpick(e.target.value) });
  // One choice out of a few, as real radio buttons.
  M.choice = (name, label, options, value, onpick) => h('fieldset', { class: 'choice' }, h('legend', {}, label),
    options.map(([v, text, sub]) => h('label', {}, h('input', { type: 'radio', name, checked: v === value, onchange: () => onpick(v), 'data-k': name + v }), h('span', {}, text, sub && h('small', {}, sub)))));

  M.halfNames = { log: 'a note', today: 'a day', track: 'a symptom', reminders: 'a reminder', share: 'a request', helps: 'something that helps you', take: 'a share', period: 'a period' }; // in words, by screen
  M.half = {}; // screens that remember a half-filled form in their own way: { get, put }, see A.halfNow. get gives null when it is empty, and undefined when the form is not open
  M.onLock = []; // each screen that remembers something private puts a function here that forgets it
  let timer;
  M.toastClear = () => { clearTimeout(timer); document.getElementById('toast').replaceChildren(); };
  M.toast = (text, action, run) => {
    if (document.body.classList.contains('covered')) return; // on its way to the lock screen: a message could name something private
    const box = document.getElementById('toast'); clearTimeout(timer);
    box.replaceChildren(h('span', {}, text), action ? h('button', { type: 'button', onclick: () => { box.replaceChildren(); run(); } }, action) : '');
    timer = setTimeout(() => box.replaceChildren(), action ? 9000 : 3500);
  };
  // A question box over the page. build(close) gives its content. Resolves with what close() was given.
  M.sheet = (title, build) => new Promise(ok => {
    const from = document.activeElement;
    const close = v => { if (!d.open) return; d.close(); d.remove(); ok(v); if (from?.isConnected) from.focus(); };
    const d = h('dialog', { 'aria-labelledby': 'sheet-title', oncancel: e => { e.preventDefault(); close(); } }, h('h2', { id: 'sheet-title', tabindex: '-1' }, title));
    fill(d, [build(close)]); document.body.append(d); d.showModal();
    if (!d.querySelector('[autofocus]')) d.querySelector('h2').focus();
  });
  M.confirm = (title, text, yes, kind = 'main', no = 'Cancel') => M.sheet(title, close => [h('p', {}, text), h('div', { class: 'stack' }, M.button(yes, () => close(true), kind), M.button(no, () => close(false), 'quiet'))]);
})(globalThis.Meander ||= {});
