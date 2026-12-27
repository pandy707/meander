// Reminders in the app, and a calendar file for real alerts on the phone.
(function (M) {
  'use strict';
  const D = M.dates, h = M.h, A = M.app;
  let open = false; // the calendar file says what it is about: off unless picked
  const list = () => A.data.settings.reminders, put = (r, patch, quiet) => A.set({ reminders: list().map(x => (x.id === r.id ? { ...x, ...patch } : x)) }, quiet);
  M.dueNow = () => M.dueReminders(A.data, M.summary(A.data, A.today), A.today, M.clock(new Date()));
  M.reminderCards = s => M.dueNow().map(r => M.card({ class: 'remind', 'data-remind': r.kind }, h('p', { class: 'eyebrow' }, 'Reminder'), h('p', { class: 'say' }, M.reminderText(r, s)),
    h('div', { class: 'pair' }, r.kind === 'day' ? M.button('Tell the app', () => A.go('log'), 'main') : null, M.button(r.kind === 'own' ? 'Done' : 'Okay', () => put(r, { done: A.today }), r.kind === 'day' ? 'quiet' : 'main'))));
  // While the app stays open: look again now and then. Never redraws a screen someone may be typing on.
  let shown = '', ids = '';
  setInterval(() => {
    if (!A.ready || A.locked || document.hidden || !A.data.settings.welcomed) return;
    const due = M.dueNow(), key = due.map(r => r.id).join() + A.today; if (key === shown) return;
    if (A.route.name === 'today' && document.activeElement?.matches?.('#main input:not([type=checkbox], [type=radio]), #main textarea')) return; // somebody is typing on the page this would redraw: next time
    const fresh = due.length && !due.every(r => shown.includes(r.id)), now = due.map(r => r.id).join(), other = now !== ids; shown = key; ids = now; if (!other) return;
    if (A.route.name === 'today' && !document.querySelector('dialog')) A.render(); else if (fresh) M.toast('You have a reminder.', 'Show', () => A.go('today'));
  }, 15000);

  const toggle = (r, kind) => { if (r) put(r, { on: !r.on }); else A.set({ reminders: [...list(), M.newReminder(kind)] }); };
  const timeField = r => M.field('Time', h('input', { type: 'time', value: r.time, 'data-k': 't' + r.id, onchange: e => { if (e.target.value) put(r, { time: e.target.value.slice(0, 5), done: null }, true); } }));
  const kindCard = (kind, title, text, more) => { const r = list().find(x => x.kind === kind); return M.card({ 'data-kind': kind, 'data-at': kind }, h('label', { class: 'switch first' }, h('span', { class: 'grow' }, h('b', {}, title), h('small', {}, text)), h('input', { type: 'checkbox', role: 'switch', checked: !!r?.on, 'data-k': 'on' + kind, onchange: () => toggle(r, kind) })), r?.on && [more?.(r), timeField(r)]); };

  M.screens.reminders = () => {
    const on = list().filter(r => r.on), s = M.summary(A.data, A.today), week = Array.from({ length: 7 }, (_, i) => (i + M.weekStart()) % 7), name = (d, long) => D.fmt(D.add('2023-01-01', d), { weekday: long ? 'long' : 'short' });
    const add = async e => {
      e.preventDefault(); const f = e.target.elements, text = f.what.value.trim(), days = week.filter(d => f['d' + d].checked).sort();
      const err = document.getElementById('own-error');
      if (!text || !days.length || !f.when.value) { err.textContent = !text ? 'Type what I should remind you of.' : !days.length ? 'Pick at least one day.' : 'Pick a time.'; return; }
      const time = f.when.value.slice(0, 5); if (await A.use(() => A.set({ reminders: [...list(), M.newReminder('own', { text, days, time })] }))) M.toast('Reminder added.');
    };
    const file = async () => {
      const f = M.calendarFile(A.data, s, new Date(), open); if (!f.count) return M.toast(f.left[0]);
      if (await M.giveFile(`meander-reminders-${A.today}.ics`, f.text, 'text/calendar')) M.toast(f.left[0] ? 'Good. ' + f.left[0] : 'Good. Open the file to add it to your calendar.');
    };
    const late = on.find(r => r.kind === 'soon') && s.state !== 'ready';
    return [M.head('Reminders'),
      M.card({ class: 'sign' }, h('h2', {}, 'What works, and what doesn\'t'), h('ul', { class: 'bullets' }, h('li', {}, 'In the app: you see your reminders when you open it.'), h('li', {}, 'This app can\'t make your phone ring by itself when it is closed. That needs a server, and Meander has none, so your data stays with you.'), h('li', {}, 'For a real alert, put the reminders in your phone\'s calendar. See below.'))),
      kindCard('day', 'Save how you feel', 'Once a day, if you have not saved anything yet'),
      kindCard('soon', 'My period may start soon', s.state === 'ready' ? `My guess now: ${D.range(s.next.from, s.next.to)}` : 'Works as soon as I have a guess', r => M.choice('lead', 'How long before the first day of my guess?', [[1, '1 day'], [3, '3 days'], [7, '1 week']], r.lead, v => put(r, { lead: v, done: null }))),
      M.card({}, h('h2', {}, 'My own reminders'),
        list().filter(r => r.kind === 'own').map(r => h('div', { class: 'item', 'data-own': r.text }, h('span', { class: 'grow' }, h('b', {}, r.text), h('small', {}, `${r.days.length === 7 ? 'Every day' : r.days.map(d => name(d)).join(', ')}, ${r.time}`)), M.button('Remove', () => A.set({ reminders: list().filter(x => x.id !== r.id) }), 'small', { 'aria-label': `Remove ${r.text}` }))),
        h('form', { onsubmit: add, class: 'ownform' }, M.field('Remind me of', h('input', { type: 'text', name: 'what', 'data-half': 'what', 'data-k': 'what', maxlength: 60, placeholder: 'Like: Drink water', autocomplete: 'off' })), M.field('Time', h('input', { type: 'time', name: 'when', 'data-half': 'when', value: '09:00' })),
          h('fieldset', { class: 'choice' }, h('legend', {}, 'Days'), h('div', { class: 'chips' }, week.map(d => h('label', { class: 'chip pick' }, h('input', { type: 'checkbox', name: 'd' + d, 'data-half': 'd' + d, checked: true, 'aria-label': name(d, true) }), name(d))))), h('p', { class: 'error', id: 'own-error', role: 'alert' }), h('button', { class: 'btn' }, 'Add'))),
      M.card({ 'data-t': 'ics' }, h('h2', {}, 'Real alerts, with your calendar'), on.length ? [
        M.choice('words', 'What should your lock screen say?', [[false, '"Meander reminder"', 'Nobody sees what it is about'], [true, 'What it is about', 'Like "Your period may start soon". Others may read it.']], open, v => { open = v; A.render(); }),
        late && h('p', { class: 'ask' }, 'The period reminder is left out for now, because I have no guess yet.'),
        M.button('Make the calendar file', file, 'main', { disabled: on.length === 1 && late }), h('p', { class: 'muted' }, 'Open the file on your phone and tap "Add All". Your calendar may ask to save it.'),
        h('p', { class: 'muted' }, 'A calendar can\'t learn. When my guess changes, make a new file and delete the old reminder in your calendar.')] : h('p', {}, 'Switch on a reminder above first. Then you can make the file here.'))];
  };
})(globalThis.Meander ||= {});
