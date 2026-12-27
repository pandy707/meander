// Half typed text: what a person typed and did not finish. One rule, all of it in this file:
// 1. Each text belongs to ONE window and ONE day: the day on which typing began. Neither changes while it is written.
// 2. Every letter is written down at once. If that fails (a full device), it stays here in memory, `full` is on, and it is tried again.
// 3. Only the window that wrote a text may change or remove it: when it is saved for real, or cleared by the person.
//    When that window is closed, the text belongs to nobody. Then the first window that needs it can take it over, whole.
(function (M) {
  'use strict';
  const RETRY = 5000;
  // On a saved text: w is the window it belongs to, n counts its changes. This decides if window `win` may change it.
  // from: the { w, n } it had when this window took it over from a closed one. Changed since then: hands off.
  M.halfMine = (saved, win, from) => (saved ? saved.w === win || !!from && saved.w === from.w && saved.n === from.n : !from);
  // io.win: the name of this window. io.put(id, entry, from) and io.drop(id, win, from) save. They must refuse with the error 'taken'
  // when M.halfMine says no, and with 'locked' when the lock changed.
  // io.alive(win): is that window still open? io.changed(): draw the small line again. io.moved(id, now): it got a new id.
  M.halfBook = io => {
    let items = new Map(), full = false, running = null, timer = null;
    const own = id => { const it = items.get(id); return it && !it.gone && it.e.w === io.win ? it : null; };
    const free = e => e.w !== io.win && !io.alive(e.w);
    const open = it => it.dirty || it.gone;
    const run = () => (running ||= (async () => {
      for (let it; (it = [...items.values()].find(x => x.gone) || [...items.values()].find(open));) {
        const { e, from } = it, gone = it.gone, mine = () => items.get(e.id) === it;
        it.dirty = false; it.busy = true;
        try {
          if (gone) { await io.drop(e.id, io.win, from); if (mine()) items.delete(e.id); } else { await io.put(e.id, e, from); it.from = null; }
          if (full) { full = false; io.changed(); }
        } catch (x) {
          if (!mine()) continue; // locked and forgotten in the meantime
          if (x.message === 'taken') {
            items.delete(e.id); if (gone) continue;
            if (from && it.e === it.took) { io.taken?.(e.id); continue; } // another window took it first, and nothing was typed on it here
            const id = M.newId(); it.e = { ...it.e, id }; it.from = null; it.dirty = true; items.set(id, it); io.moved?.(e.id, id); continue;
          }
          it.dirty = !gone; if (x.message === 'locked') break;
          if (!full && !gone) { full = true; io.changed(); }
          clearTimeout(timer); timer = setTimeout(run, RETRY); timer.unref?.(); break;
        } finally { it.busy = false; }
      }
    })().finally(() => { running = null; }));
    const B = {
      get full() { return full; },
      get: id => own(id)?.e || null,
      // Writes down what is typed now. A new text gets this window and this day; an old one keeps its own.
      put(id, now, today) {
        const it = own(id), e = it ? { ...it.e, ...now, id, on: it.e.on, w: io.win } : { id: M.newId(), on: today, f: {}, ...now, w: io.win, n: 0 };
        if (it && JSON.stringify(e) === JSON.stringify(it.e)) return id;
        e.n = (e.n || 0) + 1;
        if (it) { it.e = e; it.dirty = true; } else items.set(e.id, { e, dirty: true });
        run(); return e.id;
      },
      drop(id) { const it = own(id); if (it) { it.gone = true; run(); io.changed(); } },
      // Only for a text of a closed window.
      take(id) { const it = items.get(id); if (!it || it.gone || !free(it.e)) return own(id) ? id : null; it.from = { w: it.e.w, n: it.e.n }; it.e = it.took = { ...it.e, w: io.win, n: (it.e.n || 0) + 1 }; it.dirty = true; run(); return id; },
      // What is saved now. What this window did not save yet stays as it is here.
      load(list) {
        const next = new Map(); for (const [id, it] of items) if (open(it) || it.busy) next.set(id, it);
        for (const e of list) if (!next.has(e.id)) next.set(e.id, { e });
        items = next; io.changed();
      },
      waiting: () => [...items.values()].filter(it => !it.gone && (it.e.w === io.win || free(it.e))).map(it => it.e),
      // all: also what was cleared here, but is not off the saved list yet.
      unsaved: all => [...items.values()].filter(it => it.e.w === io.win && (it.gone ? all : it.dirty || it.busy)).map(it => ({ e: it.e, from: it.from, same: it.e === it.took, gone: it.gone })),
      restore(list) { for (const x of list) items.set(x.e.id, { ...x, took: x.same ? x.e : null, dirty: !x.gone }); run(); },
      forget() { items = new Map(); full = false; clearTimeout(timer); },
      busy: () => !!running && !full,
      settled: () => running || Promise.resolve(),
      run,
    };
    return B;
  };
  // A note as it was when typing began, as it is saved now, and as it is typed. Nothing that anybody wrote is lost.
  M.mergeNote = (was, now, typed) => (now === was || !now || typed.includes(now) ? typed : now.includes(typed) ? now : now + '\n' + typed);
})(globalThis.Meander ||= {});
