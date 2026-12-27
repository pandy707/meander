// Lessons and the searchable Help Center.
(function (M) {
  'use strict';
  const h = M.h, A = M.app;
  let words = ''; M.onLock.push(() => { words = ''; });
  const results = () => {
    const found = M.findAll(words), typed = words.trim(), row = x => (x.type === 'read' ? M.link(x.q, typed ? (M.academy[x.id] ? 'Cycle Academy' : 'For partners') : null, () => A.go('lesson', x.id), { 'data-read': x.id }) : M.link(x.q, null, () => A.go('help', x.id), { 'data-help': x.id }));
    return h('div', { id: 'results' }, typed && h('p', { class: 'muted', role: 'status' }, found.length ? `${found.length} found` : 'Nothing found. Try one simple word, like "late" or "backup".'),
      M.card({ class: 'flat' }, (typed && found.length ? found : M.help).map(row)));
  };
  M.screens.learn = () => {
    const done = A.data.settings.lessons, read = A.data.settings.read, count = read.filter(id => M.academy[id]).length;
    return [h('header', { class: 'top' }, h('h1', {}, 'Learn'), h('p', { class: 'muted' }, 'Short lessons and answers. All of it works without internet.')),
      h('label', { class: 'find' }, M.icon('search', 20), h('input', { type: 'search', placeholder: 'Search, like "late"', 'aria-label': 'Search lessons and answers', value: words, 'data-k': 'find', autocomplete: 'off', oninput: e => { words = e.target.value; document.getElementById('rest').hidden = !!words.trim(); document.getElementById('results').replaceWith(results()); } })),
      h('div', { id: 'rest', class: 'group', hidden: !!words.trim() }, M.card({ class: 'flat', 'data-at': 'academy' }, h('h2', {}, 'Cycle Academy'), h('p', { class: 'muted' }, `About bodies and cycles. ${count} of ${M.academyOrder.length} read.`), M.academyOrder.map(id => { const ok = read.includes(id); return M.link(M.academy[id].title, ok ? 'Read' : null, () => A.go('lesson', id), { 'data-read': id, class: 'row' + (ok ? ' ok' : '') }); })),
      M.card({ class: 'flat', 'data-at': 'lessons' }, h('h2', {}, 'How to use the app'), M.lessonOrder.map(id => { const l = M.lessons[id], ok = done.includes(id); return M.link(l.title, ok ? 'Done. Tap to do it again.' : l.sub, () => M.coach.start(id), { 'data-lesson': id, class: 'row' + (ok ? ' ok' : '') }); })),
      M.card({ class: 'flat' }, M.link('Lessons for partners', 'What a partner can read in this app', () => A.go('plearn'))),
      h('h2', { class: 'section' }, 'Help Center')),
      results()];
  };
  // One Academy lesson, a page at a time.
  let page = 0, visit = -1;
  M.screens.lesson = id => {
    const mine = M.academy[id], l = mine || M.partnerLessons[id], home = mine ? 'learn' : 'plearn', series = mine ? 'Cycle Academy' : 'For partners';
    if (!l) return [M.head('Cycle Academy'), M.card({}, h('p', {}, 'This lesson does not exist.'), M.button('All lessons', () => A.go('learn'), 'main'))];
    if (visit !== A.visit) { visit = A.visit; page = 0; }
    const [pic, ...text] = l.pages[page], last = page === l.pages.length - 1, turn = n => { page += n; A.render(); scrollTo(0, 0); document.getElementById('page')?.focus({ preventScroll: true }); };
    const finish = async () => { const read = A.data.settings.read; if (!read.includes(id)) A.set({ read: [...read, id] }, true); A.go(home); M.toast('Lesson read.'); };
    return [M.head(l.title, `${series} · page ${page + 1} of ${l.pages.length}`),
      M.card({ class: 'read' }, M.picture(pic), h('div', { id: 'page', tabindex: '-1', class: 'pagetext' }, text.map(t => h('p', {}, t))), h('div', { class: 'pair' }, page > 0 && M.button('Back', () => turn(-1), 'quiet'), last ? M.button('Done', finish, 'main', { 'data-t': 'read-done' }) : M.button('Next', () => turn(1), 'main', { 'data-t': 'read-next' }))),
      last && h('p', { class: 'fine' }, (l.src.length ? `Facts from: ${l.src.join('; ')}. ` : '') + 'Things to know, not a diagnosis.')];
  };
  M.screens.help = id => {
    const t = M.help.find(x => x.id === id);
    if (!t) return [M.head('Help'), M.card({}, h('p', {}, 'This page does not exist.'), M.button('All answers', () => A.go(M.isPartner() ? 'plearn' : 'learn'), 'main'))];
    return [M.head(t.q), M.card({ class: 'read' }, t.a.map(p => h('p', p.startsWith('•') ? { class: 'point' } : {}, p)), t.go && M.button(t.go[1], () => A.go(t.go[0]), 'main'))];
  };
})(globalThis.Meander ||= {});
