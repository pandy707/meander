// The list of periods, the form to add or change one, and "how I worked this out".
(function (M) {
  'use strict';
  const D = M.dates, P = M.periods, h = M.h, A = M.app;
  const gapWords = { missed: 'a period is missing', unsure: 'not sure', ignore: 'you left it out' };

  M.screens.cycles = () => {
    const data = A.data, cycles = P.cycles(data), byId = new Map(cycles.map(c => [c.id, c])), list = [...data.periods].reverse();
    const longest = Math.max(...cycles.map(c => c.days), 1), signs = M.signs(data, A.today).filter(x => !data.settings.tips.includes(x.id));
    return [M.head('My cycles', 'A cycle goes from one first day to the next first day.'),
      h('div', { 'data-at': 'add' }, M.button('Add a period', () => A.go('period', 'new'), 'main wide')),
      !list.length && M.card({}, h('p', {}, 'No periods saved yet. Add your last one to begin.')),
      list.length > 0 && M.card({ class: 'flat' }, list.map((p, i) => {
        const len = p.end ? D.diff(p.start, p.end) + 1 : null, after = i > 0 ? byId.get(list[i - 1].id) : null;
        const cycle = after ? `Cycle: ${M.days(after.days)}` + (after.paused ? ' (guesses were paused)' : after.old ? ' (from before the change you told me about)' : after.ask ? ' (I have a question about this one)' : after.gap && after.gap !== 'real' ? ` (not learned: ${gapWords[after.gap]})` : '') : 'This cycle is still going.';
        return h('button', { type: 'button', class: 'row cycle', 'data-t': 'cycle', onclick: () => A.go('period', p.id) }, h('span', { class: 'grow' }, h('b', {}, D.full(p.start) + (p.end ? ` to ${D.short(p.end)}` : '')), h('small', {}, (len ? `Period: ${M.days(len)}. ` : P.isOpen(p, data) ? 'Not ended yet. ' : 'Last day not known. ') + cycle),
          after && h('span', { class: 'bar', 'aria-hidden': 'true' }, h('i', { class: after.use ? '' : 'off', style: { width: Math.max(4, after.days / longest * 100) + '%' } }))), M.icon('next', 20));
      })),
      signs.map(M.signCard),
      list.length > 0 && M.button('How my next period is guessed', () => A.go('guess'), 'wide')];
  };

  // arg: 'start' (started now), 'new', 'new-DATE', or the id of a saved period
  let draft = null; // what is typed so far; starts fresh each time the screen is opened
  M.onLock.push(() => { draft = null; });
  const typedIn = d => ({ start: d.start, end: d.end, noEnd: d.noEnd, state: d.state });
  M.half.period = { get: () => (draft?.visit !== A.visit ? undefined : JSON.stringify(typedIn(draft)) !== draft.first ? { p: typedIn(draft) } : null), put: e => { if (draft && e.p) { Object.assign(draft, e.p, { old: e.on === A.today ? null : e.on }); return true; } } };
  M.screens.period = arg => {
    const data = A.data, today = A.today, saved = data.periods.find(p => p.id === arg);
    if (!saved && arg !== 'start' && arg !== 'new' && !/^new-/.test(arg || '')) return [M.head('Period'), M.card({}, h('p', {}, 'This period is not saved any more.'), M.button('My cycles', () => A.go('cycles'), 'main'))];
    if (!draft || draft.visit !== A.visit) {
      const given = (arg || '').slice(4), open = saved && P.isOpen(saved, data);
      draft = { visit: A.visit, start: saved?.start || (D.valid(given) ? given : arg === 'start' ? today : ''), end: saved?.end || '', noEnd: !!saved?.noEnd, state: saved ? (saved.end || saved.noEnd || open ? 'ended' : 'open') : arg === 'start' ? 'open' : null, error: '', field: '' }; draft.first = JSON.stringify(typedIn(draft));
    }
    const d = draft, set = p => { Object.assign(d, { error: '' }, p); A.render(); };
    const quick = (key, n, text) => h('button', { type: 'button', class: 'chip', 'data-k': key + n, 'data-chip': key, 'data-day': D.add(today, -n), 'aria-pressed': String(d[key] === D.add(today, -n)), onclick: () => set({ [key]: D.add(today, -n), ...(key === 'end' ? { noEnd: false } : {}) }) }, text);
    const typed = key => value => {
      d[key] = value; d.error = '';
      document.querySelectorAll('#main .error, #main [data-open]').forEach(e => e.remove());
      document.querySelectorAll(`[data-chip=${key}]`).forEach(c => c.setAttribute('aria-pressed', String(c.dataset.day === value)));
    };
    const err = key => d.error && d.field === key && h('p', { class: 'error', role: 'alert' }, d.error);
    const save = async () => {
      if (!d.state && d.start) return set({ error: 'Is it over, or still going? Pick one.', field: 'end' });
      if (d.state === 'ended' && !d.end && !d.noEnd) return set({ error: d.start ? 'Pick the last day, or tick "I don\'t remember".' : 'Pick the first day.', field: d.start ? 'end' : 'start' });
      const r = P.save(data, { id: saved?.id, start: d.start, end: d.state === 'ended' && !d.noEnd ? d.end : null, noEnd: d.state === 'ended' && d.noEnd }, today);
      if (!r.ok) return set({ error: r.error, field: r.field, openId: r.openId });
      if (!await A.use(() => A.setPeriods(r.periods), () => { draft = null; })) return;
      A.emit('period'); M.toast('Saved.'); A.go(saved || arg === 'start' ? 'today' : arg === 'new' ? 'cycles' : 'calendar');
    };
    const remove = async () => {
      if (!await M.confirm('Delete this period?', `This takes away the period from ${D.fmt(saved.start)}. What you saved for each day (mood, pain, notes) stays.`, 'Delete', 'danger')) return;
      const before = data.periods; if (!await A.use(() => A.setPeriods(P.remove(data, saved.id)), () => { draft = null; })) return; A.go('cycles');
      M.toast('Period deleted.', 'Undo', () => A.setPeriods(before));
    };
    const cycle = saved && P.cycles(data).find(c => c.id === saved.id), endable = saved && P.isOpen(saved, data);
    return [M.head(endable ? 'My period ended' : saved ? 'Change this period' : arg === 'start' ? 'My period started' : 'Add a period'), d.old && h('p', { class: 'ask' }, `You started this on ${D.fmt(d.old)}. Please check the days.`),
      M.card({}, h('h2', {}, 'First day'), h('p', { class: 'muted' }, 'The first day of real bleeding. Spotting doesn\'t count.'),
        !saved && h('div', { class: 'chips' }, quick('start', 0, 'Today'), quick('start', 1, 'Yesterday'), quick('start', 2, '2 days ago')),
        M.dateField('p-start', 'First day', d.start, typed('start'), { max: today }), err('start'),
        d.openId && d.error && M.button('Open that period', () => A.go('period', d.openId), '', { 'data-open': '' })),
      M.card({}, M.choice('state', 'Is this period over?', [['open', 'It is still going'], ['ended', 'It has ended']], d.state, v => set({ state: v })),
        d.state === 'ended' && [h('h3', {}, 'Last day'), (endable || !saved) && h('div', { class: 'chips' }, quick('end', 0, 'Today'), quick('end', 1, 'Yesterday')),
          M.dateField('p-end', 'Last day', d.end, typed('end'), { max: today, disabled: d.noEnd }),
          h('label', { class: 'tick' }, h('input', { type: 'checkbox', checked: d.noEnd, 'data-k': 'noend', onchange: e => set({ noEnd: e.target.checked, end: '' }) }), h('span', {}, 'I don\'t remember'))], err('end')),
      M.button('Save', save, 'main wide', { 'data-t': 'save-period' }),
      cycle?.old && M.card({}, h('p', {}, `The cycle before it was ${M.days(cycle.days)}. It is from before the change you told me about, so I don\'t learn from it.`)),
      cycle && !cycle.old && M.card({}, M.choice('gap', `The cycle before it was ${M.days(cycle.days)}. May the app learn from it?`, [['real', 'Yes, use it'], ['ignore', 'No, leave it out', 'It was not normal for me'], ['missed', 'No, a period is missing in between']], cycle.gap || (cycle.use ? 'real' : null), v => A.setPeriods(data.periods.map(p => (p.id === saved.id ? { ...p, gap: v } : p))))),
      saved && M.button('Delete this period', remove, 'danger wide')];
  };

  M.screens.guess = () => {
    const data = A.data, g = M.predict(data, A.today), r = g.r, last = P.latest(data), used = g.cycles.filter(c => c.use).slice(-12), left = g.cycles.length - g.cycles.filter(c => c.use).length;
    const own = data.settings.own && last && data.settings.own.after === last.start ? data.settings.own.date : '';
    const body = {
      none: ['I know nothing yet', 'Save your last period first. After three finished cycles I can make a first guess.'],
      learning: [`${used.length} of ${M.needCycles} cycles`, `I need ${M.needWords(g.need)}. A cycle is finished when the next period starts. Adding older periods is the fastest way.`],
      paused: ['Guesses are paused', 'You can turn them on again in "About me".'],
      future: ['Please check a date', 'Your last saved period starts after today. Change it in My cycles, or check the date of your phone.'],
      restart: ['Waiting for your next period', 'Guesses are on again. Bodies can change, so I wait for your next period before I count again.'],
      ask: ['I need an answer first', 'Two of your periods are very close together or very far apart. Please answer the question on Today. If I left that out quietly, my guess would sound too sure.'],
      wide: ['I don\'t know yet', r && `Your cycles were ${M.fromTo(r)} long. A fair range would be more than 4 weeks wide, and that doesn't help you. I look again after each period. For some bodies I may never be able to say. That is not your fault.`],
      changed: ['Something has changed', r?.changed && `Your last cycle was ${M.days(r.changed.days)} long. Before, they were ${M.fromTo(r.changed)}. It can be one odd cycle, or a new normal. I can't know which. After three cycles like the new one, I learn only from those.`],
    }[g.state], fresh = g.fresh;
    if (fresh) { body[0] = 'I start again'; body[1] = `${M.freshLine(fresh)}${fresh.why === 'pregnant' ? '' : ' A cycle is finished when the next period starts. Cycles from before stay saved, but I don\'t learn from them.'}`; }
    return [M.head('How I worked this out'),
      M.card({ 'data-at': 'guess' }, body ? [h('h2', {}, body[0]), h('p', {}, body[1]), g.state === 'paused' || fresh ? M.button('Open About me', () => A.go('about'), 'main') : g.state !== 'restart' && M.button(g.state === 'none' ? 'Add my last period' : 'Add an older period', () => A.go('period', 'new'), 'main')]
        : [h('p', { class: 'eyebrow' }, M.guessWord), h('h2', {}, `Next period: ${D.range(g.next.from, g.next.to)}`), h('p', {}, `The middle of my guess is ${D.fmt(g.next.likely)}.`),
          h('ol', { class: 'steps' }, h('li', {}, `I looked at your last ${r.n} cycles${r.moved ? ' only, because the ones before were very different' : ''}. They were ${M.fromTo(r)} long.`), h('li', {}, `The middle one is ${r.mid} days.`), h('li', {}, `I made the range wide enough for how much yours change${r.n < 6 ? `, and wider because I only know ${r.n}` : ''}. Your period can still start outside it.`)), M.button('How often is it right?', () => A.go('help', 'right'), 'quiet'),
          g.record.total >= 3 && h('p', { class: 'ask' }, h('b', {}, `Looking back: `), `with this way of guessing, ${g.record.hits} of your last ${g.record.total} periods would have started inside my range.`)]),
      M.card({ 'data-at': 'learned' }, h('h2', {}, 'Cycles I learned from'), used.length ? h('ul', { class: 'learned' }, used.map(c => h('li', {}, h('button', { type: 'button', class: 'row', onclick: () => A.go('period', c.id) }, h('span', { class: 'grow' }, h('b', {}, M.days(c.days)), h('small', {}, `${D.full(c.from)} to ${D.full(c.to)}`)), M.icon('next', 20))))) : h('p', { class: 'muted' }, 'None yet.'),
        used.length > 0 && h('p', { class: 'muted' }, 'Was one not normal for you? Tap it to leave it out.'), left > 0 && h('p', { class: 'muted' }, `${left} ${used.length ? 'more ' : ''}${left === 1 ? 'is' : 'are'} not used. See My cycles.`)),
      last && g.state !== 'paused' && !fresh && M.card({}, h('h2', {}, 'Do you think I am wrong?'), h('p', {}, `You know your body best. Pick your own day and I will show it${g.next ? ' next to my guess' : ''}.`), M.dateField('own', 'My own guess', own, v => { if (v && !D.valid(v)) return; A.set({ own: v ? { date: v, after: last.start } : null }, true); document.getElementById('own-off').hidden = !v; }, { min: A.today }), M.button('Take my guess away', () => A.set({ own: null }), 'quiet', { id: 'own-off', hidden: !own })),
      M.card({ class: 'sign' }, h('p', {}, 'The guesses are not birth control and not a diagnosis. Your body can always do something else.'))];
  };
})(globalThis.Meander ||= {});
