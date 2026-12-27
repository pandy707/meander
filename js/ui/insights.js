// Insights: patterns, cycle lengths, and where in a cycle things were noted. Every chart is made of real text and lists.
(function (M) {
  'use strict';
  const D = M.dates, P = M.periods, h = M.h, A = M.app;
  let picked = null;

  // The search is only done again when something was saved.
  let memo = null; M.onLock.push(() => { memo = picked = null; });
  M.found = () => { if (memo?.data !== A.data || memo.version !== A.version || memo.today !== A.today) memo = { data: A.data, version: A.version, today: A.today, value: M.patterns(A.data, A.today) }; return memo.value; };
  M.insightLine = () => { const p = M.found(), n = p.found.length; return n ? `${n} thing${n === 1 ? '' : 's'} I noticed` : p.more ? 'No patterns yet. I need more days first.' : 'No clear pattern so far'; };
  // Said ahead of time, only when a found pattern fits the days that may come now.
  M.headsUp = (s, v) => {
    const when = v.onPeriod ? 'period' : v.when === 'now' || v.when === 'soon' ? 'before' : null;
    const f = when && M.found().found.filter(x => x.kind === 'timing' && x.when === when).slice(0, 3);
    return f?.length ? `${when === 'period' ? 'During your periods' : 'Before your periods'} you often noted: ${f.map(x => x.item.label.toLowerCase()).join(', ')}. It may come again, or not.` : null;
  };

  const patternCard = p => {
    const s = A.data.settings;
    if (p.found.length) return M.card({ 'data-t': 'patterns', 'data-at': 'patterns' }, h('h2', {}, 'What I noticed'), h('ul', { class: 'found' }, p.found.slice(0, 6).map(f => { const n = M.moodNote(f); return h('li', {}, h('p', {}, M.patternWords(f)), f.kind === 'timing' && M.button('Show me', () => { picked = f.item.key; A.render(); document.getElementById('rows')?.scrollIntoView(); }, 'small'), n && h('p', { class: 'muted' }, `${n.text} (Source: ${n.src})`)); })),
      h('p', { class: 'muted' }, 'This says what came at the same time. It does not say why. Only cycles where you answered enough count.'), M.button('How I look for patterns', () => A.go('help', 'patterns'), 'quiet'));
    const cards = p.groups.filter(g => !s.hidden.includes(g.id));
    if (p.more) return M.card({ 'data-t': 'patterns', 'data-at': 'patterns' }, h('h2', {}, 'Patterns: not enough yet'),
      h('p', {}, p.finished < p.need ? `I need at least ${p.need} finished cycles with saved days. You have ${p.finished}, so ${p.need - p.finished} more.` : `You have ${p.finished} finished cycles. I need ${p.more} more where you answer enough: a few days near the period, and at least 3 other days.`),
      h('p', {}, 'Good days count too! Tap "None of these" when you had no pain. An empty card tells me nothing.'),
      p.finished > 0 && h('div', {}, h('h3', {}, 'Cycles I can use, for each card'), h('ul', { class: 'bars' }, cards.map(g => h('li', {}, h('span', { class: 'b-name' }, g.name), h('span', { class: 'b-line track', 'aria-hidden': 'true' }, g.have > 0 && h('i', { class: 'plum', style: { width: Math.min(100, g.have / p.need * 100) + '%' } })), h('span', { class: 'b-num' }, `${Math.min(g.have, p.need)} of ${p.need}`))))));
    return M.card({ 'data-t': 'patterns', 'data-at': 'patterns' }, h('h2', {}, 'No clear pattern so far'), h('p', {}, `I looked at ${p.finished} cycles. Nothing came at the same time often enough to be sure it is not just luck.`), h('p', {}, 'That is fine. Not every body has a pattern. I look again each time you save something.'), M.button('How I look for patterns', () => A.go('help', 'patterns'), 'quiet'));
  };

  const lengthCard = () => {
    const cycles = P.cycles(A.data).slice(-10).reverse(), used = cycles.filter(c => c.use).map(c => c.days), len = M.periodLength(A.data);
    if (!cycles.length) return M.card({}, h('h2', {}, 'How long your cycles are'), h('p', {}, 'You will see this after your next period starts. Or add older periods now.'), M.button('Add a period', () => A.go('period', 'new')));
    const max = Math.max(...cycles.map(c => c.days));
    return M.card({ 'data-t': 'lengths' }, h('h2', {}, 'How long your cycles are'),
      h('dl', { class: 'tiles' }, used.length > 1 && [h('div', {}, h('dt', {}, 'Shortest'), h('dd', {}, M.days(Math.min(...used)))), h('div', {}, h('dt', {}, 'Longest'), h('dd', {}, M.days(Math.max(...used))))], len && h('div', {}, h('dt', {}, 'Period'), h('dd', {}, len.shortest === len.longest ? M.days(len.longest) : `${len.shortest} to ${M.days(len.longest)}`))),
      h('p', { class: 'muted' }, `Your last ${cycles.length === 1 ? 'cycle' : cycles.length + ' cycles'}, newest first. The name is the first day.`),
      h('ul', { class: 'bars' }, cycles.map(c => h('li', {}, h('span', { class: 'b-name' }, D.short(c.from)), h('span', { class: 'b-line', 'aria-hidden': 'true' }, h('i', { class: c.use ? '' : 'off', style: { width: c.days / max * 100 + '%' } })), h('span', { class: 'b-num' }, M.days(c.days), !c.use && h('small', {}, 'not used'))))));
  };

  const rowsCard = p => {
    const cycles = p.cycles.slice(-8).reverse(), items = M.items(A.data), counts = new Map(items.map(i => [i.key, cycles.reduce((n, c) => n + c.days.filter(d => i.has(d.day)).length, 0)])), have = items.filter(i => counts.get(i.key));
    if (!cycles.length || !have.length) return null;
    const hit = p.found.find(f => f.kind === 'timing' && f.item.key === picked) || (!picked && p.found.find(f => f.kind === 'timing'));
    const item = have.find(i => i.key === picked) || have.find(i => i.key === hit?.item.key) || have.sort((a, b) => counts.get(b.key) - counts.get(a.key))[0];
    const right = hit?.when === 'before' && hit.item.key === item.key, max = Math.max(...cycles.map(c => c.length));
    return M.card({ id: 'rows', 'data-t': 'rows' }, h('h2', {}, 'When in your cycle?'),
      M.field('Show', h('select', { 'data-k': 'item', onchange: e => { picked = e.target.value; A.render(); } }, have.map(i => h('option', { value: i.key, selected: i === item }, `${i.label} (${M.days(counts.get(i.key))})`)))),
      h('p', { class: 'muted' }, right ? 'One row for each cycle. All rows end where the next period starts.' : 'One row for each cycle. All rows start on day 1.'),
      h('ul', { class: 'cycles' }, cycles.map(c => {
        const on = c.days.filter(d => item.has(d.day)).map(d => d.n), saved = new Set(c.days.map(d => d.n)), pct = n => n / max * 100 + '%', off = right ? max - c.length : 0;
        const say = `Cycle from ${D.fmt(c.from)}, ${M.days(c.length)}. ${on.length ? `Noted on day ${on.map(n => n + 1).join(', ')}` : 'Not noted'}. You saved ${M.days(saved.size)}.`;
        return h('li', {}, h('span', { class: 'c-name', 'aria-hidden': 'true' }, D.short(c.from)), h('span', { class: 'c-row', role: 'img', 'aria-label': say }, h('i', { class: 'c-all', style: { left: pct(off), width: pct(c.length) } }), h('i', { class: 'c-blood', style: { left: pct(off), width: pct(c.periodDays) } }), [...saved].map(n => h('i', { class: on.includes(n) ? 'c-on' : 'c-saved', style: { left: pct(off + n), width: pct(1) } }))));
      })),
      h('ul', { class: 'legend' }, h('li', {}, h('i', { class: 'k-on' }), 'You noted it'), h('li', {}, h('i', { class: 'k-saved' }), 'Day saved, not noted'), h('li', {}, h('i', { class: 'k-blood' }), 'Period')),
      h('details', {}, h('summary', {}, 'See this as a list'), h('ul', { class: 'plainlist' }, cycles.map(c => { const on = c.days.filter(d => item.has(d.day)).map(d => d.n + 1); return h('li', {}, h('b', {}, `${D.short(c.from)}: `), on.length ? `day ${on.join(', ')}` : 'not noted', ` (${M.days(c.days.length)} saved)`); }))));
  };

  const mostCard = () => {
    const since = D.add(A.today, -89), days = Object.values(A.data.days).filter(d => d.date >= since && d.date <= A.today);
    const top = M.items(A.data).map(i => [i.label, days.filter(i.has).length]).filter(x => x[1] > 1).sort((a, b) => b[1] - a[1]).slice(0, 7);
    if (days.length < 5 || !top.length) return null;
    return M.card({ 'data-t': 'most' }, h('h2', {}, 'What you noted most'), h('p', { class: 'muted' }, `In the last 90 days you saved ${M.days(days.length)}.`),
      h('ul', { class: 'bars wide' }, top.map(([name, n]) => h('li', {}, h('span', { class: 'b-name' }, name), h('span', { class: 'b-line', 'aria-hidden': 'true' }, h('i', { class: 'plum', style: { width: n / top[0][1] * 100 + '%' } })), h('span', { class: 'b-num' }, M.days(n))))));
  };

  M.screens.insights = () => {
    const p = M.found(), signs = M.signs(A.data, A.today).filter(x => !A.data.settings.tips.includes(x.id));
    return [M.head('Your insights', 'Only from what you saved.'), patternCard(p), rowsCard(p), lengthCard(), mostCard(), signs.map(M.signCard), h('p', { class: 'fine' }, 'General information, not a diagnosis.')];
  };
  M.signCard = x => M.card({ class: 'sign' }, h('h2', {}, 'Good to know'), h('p', {}, x.text), h('p', { class: 'muted' }, `Source: ${x.src}`), h('div', { class: 'pair' }, M.button('Read more', () => A.go('help', 'doctor')), M.button('Okay', () => M.skipTip(x.id), 'quiet')));
})(globalThis.Meander ||= {});
