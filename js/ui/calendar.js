// The month calendar: saved periods in full color, guesses only as a dashed line.
(function (M) {
  'use strict';
  const D = M.dates, P = M.periods, T = M.track, h = M.h, A = M.app;
  let month = null, picked = null, visit = -1, day = null; M.onLock.push(() => { month = picked = null; });

  M.weekStart = () => {
    const w = A.data.settings.weekStart; if (w != null) return w;
    try { const l = new Intl.Locale(navigator.language), f = (l.getWeekInfo?.() || l.weekInfo)?.firstDay; return f == null ? 0 : f % 7; } catch { return 0; }
  };
  // What a saved day says, in words.
  M.dayWords = d => {
    if (!d) return [];
    const s = A.data.settings, out = [];
    if (d.flow) out.push(['Bleeding', T.flow[d.flow] + (d.bleed ? ' (between periods)' : '')]);
    if (d.s) out.push(['Pain and body', Object.entries(d.s).map(([k, l]) => `${M.symptomName(k, s)} (${T.level[l].toLowerCase()})`).join(', ')]);
    if (d.no) out.push(['None of these', d.no.map(g => T.groups[g]).join(', ')]);
    if (d.mood) out.push(['Mood', d.mood.map(m => T.mood[m]).join(', ')]);
    if (d.energy) out.push(['Energy', T.energy[d.energy]]);
    if (d.sleep) out.push(['Sleep', T.sleep[d.sleep]]);
    if (d.skin) out.push(['Skin', d.skin.map(m => T.skin[m]).join(', ')]);
    if (d.craving) out.push(['Food cravings', d.craving.map(m => T.craving[m]).join(', ')]);
    if (d.discharge) out.push(['Discharge', T.discharge[d.discharge]]);
    if (d.note) out.push(['Note', d.note]);
    return out;
  };

  M.screens.calendar = arg => {
    if (visit !== A.visit && day !== A.today) { month = picked = null; day = A.today; } // opened again on a new day: start at today
    visit = A.visit;
    if (D.valid(arg)) { if (picked !== arg) { picked = arg; month = arg.slice(0, 7); } } else { picked ||= A.today; month ||= A.today.slice(0, 7); }
    const data = A.data, today = A.today, g = M.predict(data, today), start = M.weekStart();
    const windows = g.next ? [g.next, ...g.more] : [];
    const move = n => { month = D.addMonths(month, n); A.render(); };
    const pick = d => { picked = d; A.render(); A.emit('pickday'); };
    const cell = d => {
      if (!d) return h('span', {});
      const p = P.on(d, data, today), day = data.days[d], maybe = d >= today && !p && windows.some(w => w.from <= d && d <= w.to), likely = maybe && windows.some(w => w.likely === d);
      const say = [D.long(d), d === today && 'today', p && `period day ${D.diff(p.start, d) + 1}`, !p && day?.flow && day.flow !== 'none' && T.flow[day.flow], maybe && (likely ? 'a period may start here, middle of the guess' : 'a period may start here'), day && 'something saved'].filter(Boolean).join(', ');
      const same = x => x && x.slice(0, 7) === d.slice(0, 7);
      const cls = ['day', p && 'on', p && (d === p.start || !same(D.add(d, -1))) && 'first', p && (!same(D.add(d, 1)) || !P.on(D.add(d, 1), data, today)) && 'last', maybe && 'maybe', d === today && 'today', d > today && 'future'].filter(Boolean).join(' ');
      return h('button', { type: 'button', class: cls, 'data-k': 'd' + d, 'data-d': d, 'aria-label': say, 'aria-pressed': String(d === picked), onclick: () => pick(d) }, h('b', {}, String(Number(d.slice(8)))),
        h('span', { class: 'marks' }, !p && day?.flow && day.flow !== 'none' && h('i', { class: 'm-spot' }), day && Object.keys(day).some(k => !['date', 'updated', 'flow', 'bleed'].includes(k)) && h('i', { class: 'm-log' }), likely && h('i', { class: 'm-likely' })));
    };
    const names = Array.from({ length: 7 }, (_, i) => D.add('2023-01-01', i + start)); // 2023-01-01 was a Sunday
    const p = P.on(picked, data, today), words = M.dayWords(data.days[picked]), future = picked > today, bleed = P.bleedQuestion(data, picked, today);
    return [
      h('header', { class: 'head' }, h('h1', { class: 'grow' }, 'Calendar'), month !== today.slice(0, 7) && M.button('Today', () => { month = today.slice(0, 7); picked = today; A.render(); }, 'small')),
      M.card({ class: 'month', 'data-at': 'month' },
        h('div', { class: 'month-head' }, h('button', { type: 'button', class: 'round', 'aria-label': 'Month before', 'data-k': 'prev', onclick: () => move(-1) }, M.icon('back')), h('h2', { 'aria-live': 'polite' }, D.fmt(month + '-01', { month: 'long', year: 'numeric' })), h('button', { type: 'button', class: 'round', 'aria-label': 'Next month', 'data-k': 'next', onclick: () => move(1) }, M.icon('next'))),
        h('div', { class: 'grid names', 'aria-hidden': 'true' }, names.map(n => h('span', {}, D.fmt(n, { weekday: 'short' }).slice(0, 2)))),
        h('div', { class: 'grid' }, D.monthGrid(month, start).map(cell)),
        h('ul', { class: 'legend', 'data-at': 'legend' }, h('li', {}, h('i', { class: 'dot blood' }), 'Period'), windows.length ? h('li', {}, h('i', { class: 'dot dash' }), 'May start (a guess)') : null, h('li', {}, h('i', { class: 'm-spot' }), 'Other bleeding'), h('li', {}, h('i', { class: 'm-log' }), 'Something saved'))),
      M.card({ 'data-at': 'panel', class: 'panel' }, h('h2', {}, D.long(picked)),
        p && h('p', {}, h('b', {}, `Period, day ${D.diff(p.start, picked) + 1}`)),
        future ? h('p', {}, windows.some(w => w.from <= picked && picked <= w.to) ? 'A period may start around here. This is only a guess.' : 'This day is still to come.')
          : [words.length ? h('dl', {}, words.map(([k, v]) => [h('dt', {}, k), h('dd', {}, v)])) : h('p', { class: 'muted' }, p ? 'Nothing else saved for this day.' : 'Nothing saved for this day.'),
            bleed && h('p', {}, 'You saved bleeding here. Open the day to say if it was a period.'),
            h('div', { class: 'stack' }, M.button(words.length ? 'Change this day' : 'Fill in this day', () => A.go('log', picked), 'main', { 'data-t': 'edit-day' }),
              p ? M.button('Change this period', () => A.go('period', p.id)) : M.button('A period started this day', () => A.go('period', 'new-' + picked)))]),
      !windows.length && h('p', { class: 'fine' }, g.state === 'paused' ? 'No guesses here, because they are paused.' : g.fresh ? `No guesses here for now. ${M.freshLine(g.fresh)}` : 'No guesses here yet. I need to know more of your cycles first.'),
      M.card({ class: 'flat' }, M.link('My cycles', 'All periods in a list', () => A.go('cycles'))),
    ];
  };
})(globalThis.Meander ||= {});
