// Runs a lesson on top of the real app: marks a part of the screen and explains it. The app keeps working underneath.
(function (M) {
  'use strict';
  const h = M.h, A = M.app;
  let now = null; // { id, i }
  const box = () => document.getElementById('coach'), step = () => now && M.lessons[now.id].steps[now.i];
  const C = M.coach = {
    active: () => !!now,
    start(id) { now = { id, i: 0 }; C.open(); },
    stop() { now = null; C.draw(); },
    open() { const s = step(); if (A.route.name !== s.go) { now.moving = true; A.go(s.go); } C.draw(true); },
    next() {
      if (!now) return;
      if (now.i + 1 < M.lessons[now.id].steps.length) { now.i++; return C.open(); }
      const { id } = now, done = A.data.settings.lessons; now = null;
      if (!done.includes(id)) A.set({ lessons: [...done, id] }); else C.draw();
      M.toast('Lesson done. Well done!'); A.go(M.isPartner() ? 'partner' : 'today');
    },
    heard(what) {
      if (!now) return;
      if (step().until === what) { const { id, i } = now; setTimeout(() => { if (now?.id === id && now.i === i) C.next(); }, what === 'saved' ? 700 : 150); return; }
      if (what.startsWith('route:')) C.draw(now.moving); // we came to a new page (which starts at its top): go to the marked part. Or they looked somewhere else: the card offers the way back
      now.moving = false;
    },
    draw(scroll) {
      document.querySelectorAll('.lit').forEach(e => e.classList.remove('lit'));
      document.body.classList.toggle('coaching', !!now);
      const s = step(), b = box();
      if (!s) { b.replaceChildren(); return; }
      const l = M.lessons[now.id], here = A.route.name === s.go, t = here && (s.at === 'nav' ? document.getElementById('nav') : document.querySelector(`[data-at="${s.at}"]`));
      if (t) { t.classList.add('lit'); if (scroll && s.at !== 'nav') t.scrollIntoView({ block: t.offsetHeight > innerHeight * 0.45 ? 'start' : 'center', behavior: 'instant' }); }
      const key = now.id + now.i + here; if (b.dataset.key === key && b.firstChild) return;
      b.dataset.key = key;
      b.replaceChildren(h('div', { class: 'coach', role: 'region', 'aria-label': 'Lesson' },
        h('p', { class: 'eyebrow' }, `${l.title} · ${now.i + 1} of ${l.steps.length}`), h('p', { class: 'say', tabindex: '-1' }, here ? s.text : 'You left the lesson. That is fine. Want to go on?'),
        h('div', { class: 'pair' }, here ? M.button(now.i + 1 === l.steps.length ? 'Finish' : 'Next', C.next, 'main', { 'data-t': 'coach-next' }) : M.button('Go on', C.open, 'main'), M.button('Stop', C.stop, 'quiet'))));
      b.querySelector('.say').focus({ preventScroll: true });
    },
  };
})(globalThis.Meander ||= {});
