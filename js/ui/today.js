// The Today screen: where you are, what comes next, and one thing to do.
(function (M) {
  'use strict';
  const D = M.dates, P = M.periods, h = M.h, A = M.app;
  const days = n => `${n} day${n === 1 ? '' : 's'}`;
  M.days = days;

  M.needWords = n => (n === 1 ? 'one more finished cycle' : `${['', '', 'two', 'three'][n]} ${n === M.needCycles ? '' : 'more '}finished cycles`);
  M.fromTo = l => (l.shortest === l.longest ? `all ${days(l.longest)}` : `${l.shortest} to ${days(l.longest)}`);
  // The big words. Everything here comes from the summary.
  M.headline = (s, today) => {
    const v = M.view(s, today), usual = s.usualPeriod;
    if (v.onPeriod) return { big: `Period, day ${v.periodDay}`, sub: s.fresh ? M.freshLine(s.fresh) : usual ? `Yours usually last ${usual.shortest === usual.longest ? days(usual.longest) : `${usual.shortest} to ${days(usual.longest)}`}.` : 'Take it easy if you want to.' };
    if (s.fresh && !v.cycleDay) return { big: 'No guess for now', sub: M.freshLine(s.fresh) };
    if (s.state === 'none') return { big: 'Your river starts here', sub: 'I don\'t know anything about your cycle yet. Save your last period and I can start.' };
    if (!v.cycleDay) return { big: 'Please check a date', sub: `Your last saved period starts on ${D.full(s.start)}. That is after today. Change it in My cycles, or check the date of your phone.` };
    const big = `Cycle day ${v.cycleDay}`, ended = v.endedAgo != null && v.endedAgo <= 7 ? `Your period ended ${v.endedAgo <= 1 ? (v.endedAgo ? 'yesterday' : 'today') : days(v.endedAgo) + ' ago'}. ` : '';
    if (s.state === 'paused') return { big, sub: 'Guesses are paused.' };
    if (s.state === 'restart') return { big, sub: 'Guesses are on again. I will start when you save your next period.' };
    if (s.fresh) return { big, sub: M.freshLine(s.fresh) };
    if (s.state === 'learning') return { big, sub: `${ended}I don't know yet when your next period comes. I need ${M.needWords(s.need)} to make a first guess.` };
    if (s.state === 'ask') return { big, sub: `${ended}I don't know when your next period comes. There is one question about your older periods below. Your answer decides if I can guess.` };
    if (s.state === 'changed') return { big, sub: `${ended}Something has changed. Your last cycle was ${days(s.changed.days)} long. Before, they were ${M.fromTo(s.changed)}. So I don't know yet when your next period comes.` };
    if (s.state === 'wide') return { big, sub: `${ended}I don't know yet when your next period comes. Your cycles were ${M.fromTo(s.lengths)} long, and that is a lot of change. Any day is possible.` };
    const range = D.range(s.next.from, s.next.to);
    if (v.when === 'late') return { big, sub: `Your period is ${days(v.daysLate)} later than my guess (${range}). I only know your dates, not the reason. If it did come, save it. If you could be pregnant, a test can tell you.` };
    if (v.when === 'now') return { big, sub: v.daysTo ? `Your period may start any day now. My guess runs until ${D.fmt(s.next.to)}.` : 'Your period may start today. This is the last day of my guess.' };
    return { big, sub: `${ended}Your next period may start in ${v.daysFrom} to ${days(v.daysTo)}: ${range}.` };
  };

  const answerGap = (id, gap) => A.setPeriods(A.data.periods.map(p => (p.id === id ? { ...p, gap } : p)));
  const skipTip = M.skipTip = id => A.set({ tips: [...A.data.settings.tips, id] });
  const nextCard = () => {
    const n = M.nextStep(A.data, A.today, A.installed() || !location.protocol.startsWith('http'));
    if (n.type === 'logToday' && M.dueNow().some(r => r.kind === 'day')) return null; // the reminder card already asks this
    const box = (title, text, ...kids) => M.card({ class: 'next', 'data-at': 'next', 'data-next': n.type }, h('p', { class: 'eyebrow' }, 'Next step'), h('h2', {}, title), text && h('p', {}, text), h('div', { class: 'stack' }, kids));
    if (n.type === 'question') {
      const q = n.q;
      if (q.type === 'open') return box('Did your period end?', `It started on ${D.fmt(q.from)}. Today is day ${q.days}, and it has no last day yet.`, M.button('Yes, pick the last day', () => A.go('period', q.id), 'main'), M.button('No, I am still bleeding', () => stillGoing(q), ''));
      if (q.type === 'short') return box('Two periods close together?', `One started on ${D.fmt(q.from)} and one on ${D.fmt(q.to)}. That is only ${days(q.days)}.`,
        M.button('Yes, that was a new period', () => answerGap(q.id, 'real')), M.button('No, only bleeding in between', () => notAPeriod(q.id)), M.button('I\'m not sure', () => answerGap(q.id, 'unsure')));
      return box('Is a period missing?', `There are ${days(q.days)} between ${D.full(q.from)} and ${D.full(q.to)}. Did you have a period in between that is not saved?`,
        M.button('No, it was one long cycle', () => answerGap(q.id, 'real')), M.button('Yes, I will add it', () => A.go('period', 'new')), M.button('Yes, but I don\'t know when', () => answerGap(q.id, 'missed')), M.button('I\'m not sure', () => answerGap(q.id, 'unsure')));
    }
    if (n.type === 'freshDay') { // no redraw while the date is typed, so it is read on the tap
      const save = day => { const { ask, ...f } = A.data.settings.fresh; A.use(() => A.set({ fresh: { ...f, from: D.valid(day) && day <= A.today ? day : f.from } })); }, ask = M.changes[n.why].since;
      return box(ask, 'You picked this in About me. I only learn from cycles that start on that day or later. About is fine.', M.dateField('since', ask, A.data.settings.fresh.from, () => {}, { max: A.today, 'data-half': 'since' }), M.button('Save the day', () => save(document.getElementById('since').value), 'main'), M.button('I don\'t know', () => save(null), 'quiet'));
    }
    if (n.type === 'offerPause') return box('Pause the guesses?', `With ${M.pausable[n.why]}, bleeding often follows other rules, so my guesses may not fit. You can still save everything.`,
      M.button('Pause guesses', () => A.set({ pauses: [...A.data.settings.pauses, { from: A.today, to: null, why: n.why }], tips: [...A.data.settings.tips, 'pause-' + n.why] }), 'main'), M.button('Keep guessing', () => skipTip('pause-' + n.why), 'quiet'));
    if (n.type === 'firstPeriod') return box('When did your last period start?', 'A rough day is fine. You can change it later.', M.button('Pick the day', () => A.go('period', 'new'), 'main'));
    if (n.type === 'logToday') return box('How is today?', 'Save your mood, pain or sleep. One tap is enough.', M.button('Tell the app', () => A.go('log'), 'main'));
    if (n.type === 'backup') return box('Make a backup', 'Your data is only on this device. A backup file keeps it safe if something happens.', M.button('Make a backup', () => A.go('backup'), 'main'), M.button('Ask me in a week', () => A.set({ backupLater: D.add(A.today, 7) }), 'quiet'));
    if (n.type === 'older') return box('Do you remember an older period?', 'Each one you add helps me learn how long your cycles are.', M.button('Add an older period', () => A.go('period', 'new'), 'main'), M.button('I don\'t remember', () => skipTip('no-older'), 'quiet'));
    if (n.type === 'lesson') return box(M.lessons[n.id].title, M.lessons[n.id].sub, M.button('Show me', () => M.coach.start(n.id), 'main'), n.id === 'start' ? null : M.button('No more lessons here', () => skipTip('no-lessons'), 'quiet'));
    if (n.type === 'install') return box('Put the app on your Home Screen', 'Then it opens like a normal app.', M.button('Show me how', () => A.go('help', 'install'), 'main'), M.button('No, thanks', () => skipTip('no-install'), 'quiet'));
    if (n.type === 'read') return box(M.academy[n.id].title, 'A short lesson from the Cycle Academy.', M.button('Read it', () => A.go('lesson', n.id), 'main'), M.button('No lessons here, please', () => skipTip('no-read'), 'quiet'));
    return box('All done for today', 'Nothing to do now. See you tomorrow.', M.button('Look at the calendar', () => A.go('calendar')));
  };
  // The person says a long period is still going on. Only that is saved; how heavy each day was stays open.
  const stillGoing = q => A.setPeriods(A.data.periods.map(p => (p.id === q.id ? { ...p, seen: A.today } : p)));
  const notAPeriod = id => {
    const p = A.data.periods.find(x => x.id === id), list = [];
    for (const d of D.list(p.start, P.lastDay(p, A.data, A.today))) { const o = A.data.days[d]; if (M.isBleeding(o)) list.push({ ...o, bleed: 'between', updated: Date.now() }); }
    A.setPeriods(P.remove(A.data, id), list);
  };

  // After the emergency pill, until the next period is saved.
  M.testLine = data => { const f = M.freshStart(data.settings), last = P.latest(data); return (f && (!last || M.isBefore(f, last.start)) && M.changes[f.why].test) || null; };

  M.screens.today = () => {
    const data = A.data, today = A.today, s = M.summary(data, today), v = M.view(s, today), head = M.headline(s, today);
    const hour = new Date().getHours(), hello = hour < 5 ? 'Hello' : hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
    const open = P.latest(data) && P.isOpen(P.latest(data), data), name = data.settings.name;
    const signs = M.signs(data, today).filter(x => !x.calm && !data.settings.tips.includes(x.id));
    const ownLeft = s.own && s.own >= today ? D.diff(today, s.own) : null;
    const heads = M.headsUp(s, v);
    const has = (c, t) => h('li', {}, h('i', { class: 'dot ' + c }), t);
    return [
      h('header', { class: 'top' }, h('p', { class: 'muted' }, D.long(today)), h('h1', {}, name ? `${hello}, ${name}` : hello)),
      M.card({ class: 'hero', 'data-at': 'hero' },
        h('p', { class: 'big' }, head.big), h('p', { class: 'sub' }, head.sub),
        M.testLine(data) && h('p', { class: 'sub', 'data-t': 'testline' }, M.testLine(data)),
        M.river(s, today, `${head.big}. ${head.sub}`),
        v.cycleDay && h('ul', { class: 'legend' }, has('blood', 'Period'), s.next && has('maybe', 'May start here'), s.next && s.egg?.clear && has('egg', 'Maybe ovulation')),
        s.next && h('button', { type: 'button', class: 'sure', onclick: () => A.go('guess') }, h('span', {}, h('b', {}, M.guessWord), h('br'), 'See how I worked this out'), M.icon('next', 16)),
        s.own && h('p', { class: 'muted' }, `Your own guess: ${D.fmt(s.own)}${ownLeft ? `, in ${days(ownLeft)}` : ownLeft === 0 ? ', today' : ''}.`)),
      h('div', { class: 'actions', 'data-at': 'period' },
        open ? M.button('My period ended', () => A.go('period', P.latest(data).id), 'main', { 'data-t': 'period-btn' }) : M.button('My period started', () => A.go('period', 'start'), 'main', { 'data-t': 'period-btn' }),
        M.button(data.days[today] ? 'Change today' : 'How I feel', () => A.go('log'))),
      M.reminderCards(s), M.widgetCard(), nextCard(),
      ['wide', 'changed'].includes(s.state) && !v.onPeriod && M.card({ 'data-t': 'noguess' }, h('h2', {}, 'What you can do now'), h('ul', { class: 'bullets' }, h('li', {}, 'Tap "My period started" on the first day. That helps me the most.'), h('li', {}, 'Save how you feel now and then. Signs before a period can tell you more than the calendar.'), h('li', {}, 'Keep what you need with you, if that feels safer.')), M.button('Why I don\'t guess', () => A.go('guess'), 'quiet')),
      signs.map(M.signCard),
      v.phase !== 'unknown' ? M.card({ class: 'phase' }, h('p', { class: 'eyebrow' }, M.phases[v.phase].kind), h('h2', {}, M.phases[v.phase].name), h('p', {}, M.phases[v.phase].what), h('p', {}, M.tipFor(v.phase, today)), heads && h('p', { class: 'ask', 'data-t': 'heads-up' }, heads), h('p', { class: 'muted' }, 'This is general information. Your body may do it differently.'))
        : v.cycleDay && s.state !== 'paused' && !s.fresh && M.card({ class: 'phase' }, h('p', { class: 'eyebrow' }, 'Cycle phase'), h('h2', {}, 'I can\'t tell yet'), h('p', {}, ['hormones', 'changed'].includes(data.settings.situation) ? 'With hormonal birth control the usual phases often don\'t happen, so I don\'t show one.' : v.daysLate ? 'This cycle is longer than I expected, so I can\'t count back to a phase.' : 'I count phases back from the guess for your next period. That guess is missing or still too wide.'), M.button('How phases work', () => A.go('help', 'phases'), 'quiet')),
      data.periods.length > 0 && M.card({ class: 'flat' }, M.link('Your insights', M.insightLine(), () => A.go('insights'), { 'data-t': 'insights' })),
      s.state === 'paused' && M.card({}, h('h2', {}, 'Guesses are paused'), h('p', {}, 'You can turn them on again any time.'), M.button('Turn on again', () => A.go('about'))),
      h('p', { class: 'fine' }, 'Guesses are not birth control and not medical advice.'),
    ];
  };
})(globalThis.Meander ||= {});
