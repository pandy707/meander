// The first minutes: who you are, your last periods, and a tour. Every step can be skipped.
(function (M) {
  'use strict';
  const D = M.dates, P = M.periods, h = M.h, A = M.app;
  let step = 0, last = null, error = ''; M.onLock.push(() => { last = null; });
  const blank = () => ({ start: '', end: '', state: null, noEnd: false });
  const next = () => { step++; error = ''; A.render(); scrollTo(0, 0); document.querySelector('#main h1')?.focus(); };
  const back = () => { step--; error = ''; A.render(); };
  const finish = async lesson => { await A.set({ welcomed: true, created: A.data.settings.created || A.today }); A.go('today'); A.render(); navigator.storage?.persist?.().catch(() => {}); if (lesson) M.coach.start('start'); };
  const steps = [
    () => [h('div', { class: 'mark', 'aria-hidden': 'true' }, M.river({ state: 'none' }, A.today, '')), h('h1', { tabindex: '-1' }, 'Meander'), h('p', { class: 'lead' }, 'A river finds its own way. So does your cycle.'),
      h('p', {}, 'This app learns only from you. No average, no "normal" you have to fit.'),
      h('p', { class: 'note' }, M.icon('lock', 20), h('span', {}, 'What you save stays on this device. No account, and nothing is sent anywhere.')),
      M.button('Let\'s start', next, 'main wide'), M.button('I am here for my partner', async () => { await A.set({ role: 'partner', welcomed: true }, true); A.go('partner'); A.show(); M.coach.start('partner'); }, 'wide'), M.button('I have a backup file', () => A.go('backup'), 'quiet wide')],
    () => [h('h1', { tabindex: '-1' }, 'What should I call you?'), h('p', {}, 'Only shown here in the app. You can leave it empty.'),
      h('input', { type: 'text', maxlength: 40, value: A.data.settings.name, 'data-k': 'name', id: 'name', 'aria-label': 'Your name', autocomplete: 'off', placeholder: 'A name or nickname', onchange: e => A.set({ name: e.target.value.trim() }, true) }), M.button('Next', next, 'main wide')],
    () => {
      last ||= blank(); const set = p => { Object.assign(last, p); error = ''; A.render(); }, many = A.data.periods.length;
      const save = () => {
        if (!last.start) return next();
        if (!last.state) { error = 'Is it over, or still going? Pick one.'; return A.render(); }
        if (last.state === 'ended' && !last.end && !last.noEnd) { error = 'Pick the last day, or tick "I don\'t remember".'; return A.render(); }
        const r = P.save(A.data, { start: last.start, end: last.state === 'ended' && !last.noEnd ? last.end : null, noEnd: last.state === 'ended' && last.noEnd }, A.today);
        if (!r.ok) { error = r.error; return A.render(); }
        last = blank(); A.setPeriods(r.periods); next();
      };
      const typed = key => value => {
        last[key] = value; error = ''; document.querySelectorAll('#main .error').forEach(e => e.remove());
        if (key !== 'start') return;
        document.getElementById('more').hidden = !value;
        const b = document.querySelector('[data-t=hello-next]'); b.textContent = value ? 'Save and go on' : 'I don\'t know, skip'; b.classList.toggle('main', !!value);
      };
      return [h('h1', { tabindex: '-1' }, 'When did your last period start?'), many > 0 && h('p', { class: 'ask' }, `Already saved: the one from ${D.fmt(P.latest(A.data).start)}. You can go on.`), h('p', {}, 'The first day of real bleeding. A rough day is fine.'),
        M.dateField('p-start', 'First day of your last period', last.start, typed('start'), { max: A.today }),
        h('div', { id: 'more', class: 'stack', hidden: !last.start }, M.choice('state', 'Is it over?', [['open', 'It is still going'], ['ended', 'It has ended']], last.state, v => set({ state: v })),
        last.state === 'ended' && [h('h3', {}, 'Last day'), M.dateField('p-end', 'Last day', last.end, typed('end'), { max: A.today, disabled: last.noEnd }),
          h('label', { class: 'tick' }, h('input', { type: 'checkbox', checked: last.noEnd, 'data-k': 'noend', onchange: e => set({ noEnd: e.target.checked, end: '' }) }), h('span', {}, 'I don\'t remember'))]),
        error && h('p', { class: 'error', role: 'alert' }, error),
        M.button(last.start ? 'Save and go on' : 'I don\'t know, skip', save, (last.start ? 'main' : '') + ' wide', { 'data-t': 'hello-next' })];
    },
    () => [h('h1', { tabindex: '-1' }, 'Is one of these true right now?'), h('p', {}, 'These can change bleeding, and then guesses may not fit. You can skip this.'),
      M.situationChoice('Pick one'), M.sinceField(), M.button('Next', next, 'main wide')],
    () => [h('h1', { tabindex: '-1' }, 'How this app thinks'), h('ul', { class: 'promises' },
        h('li', {}, h('b', {}, 'It says "I don\'t know yet".'), ' First it needs three finished cycles from you.'),
        h('li', {}, h('b', {}, 'It gives a range, not one day.'), ' If your cycles change a lot, the range is wide, or it says it doesn\'t know.'),
        h('li', {}, h('b', {}, 'It asks when something looks odd.'), ' It never fills in days for you.'),
        h('li', {}, h('b', {}, 'It is not birth control'), ' and it is not a doctor.')),
      M.button('Show me around', () => finish(true), 'main wide'), M.button('I will look around myself', () => finish(false), 'quiet wide')],
  ];
  M.screens.hello = () => h('div', { class: 'hello', 'data-step': step }, step > 0 && h('div', { class: 'hello-top' }, h('button', { type: 'button', class: 'round', 'aria-label': 'Back', onclick: back }, M.icon('back')), h('progress', { value: step, max: steps.length - 1, 'aria-label': `Step ${step} of ${steps.length - 1}` })), steps[step]());
  M.helloReset = () => { step = 0; last = null; error = ''; };
})(globalThis.Meander ||= {});
