// Starts the app, keeps the data in memory, and shows the right screen.
(function (M) {
  'use strict';
  const D = M.dates, S = M.store, h = M.h, $ = id => document.getElementById(id);
  const TABS = [['today', 'Today'], ['calendar', 'Calendar'], ['log', 'Add'], ['learn', 'Learn'], ['more', 'More']];
  const PTABS = [['partner', 'Now'], ['ideas', 'Ideas'], ['plearn', 'Learn'], ['pmore', 'More']];
  // On a partner's phone only these screens exist. Everything else leads to the first one.
  const PPARENT = { partner: null, ideas: null, plearn: null, pmore: null, take: 'partner', lesson: 'plearn', help: 'plearn', look: 'pmore', lock: 'pmore' };
  const PARENT = { share: 'more', helps: 'share', widget: 'more', setup: 'widget', partner: 'more', ideas: 'partner', plearn: 'partner', take: 'partner', cycles: 'more', period: 'more', guess: 'today', about: 'more', look: 'more', track: 'more', lock: 'more', backup: 'more', help: 'learn', lesson: 'learn', insights: 'today', reminders: 'more' };
  const TRIES = 6; // two windows can save at the same moment more than once
  const BUILD = '83993cc743f3'; // written by tools/stamp.js, the same in index.html, app.js and store.js
  M.screens ||= {};
  // Each open page is a window with its own name. It holds a browser lock with that name for as long as it is open, so others can see that.
  const WIN = M.newId(), LOCK = 'meander-window-'; let alive = null; // null: this browser can't tell
  try { navigator.locks?.request(LOCK + WIN, () => new Promise(() => {})).catch(() => {}); } catch { /* not allowed here */ }
  const others = async () => { try { return new Set((await navigator.locks.query()).held.map(l => l.name).filter(n => n.startsWith(LOCK)).map(n => n.slice(LOCK.length))); } catch { return null; } };
  const H = M.halves = M.halfBook({ win: WIN, put: S.putHalf, drop: S.dropHalf, alive: w => !!w && !!alive?.has(w), changed: () => A.halfLine(), moved: (id, now) => { if (A.mine === id) A.mine = now; }, taken: id => { if (A.mine === id) A.mine = null; A.seek(); } });

  const LOST = 'Something you had typed could not be kept. Please type it again.'; let held = null;

  // Did the other window leave these fields alone?
  const same = (was, now, patch) => Object.keys(patch).every(k => JSON.stringify(was[k] ?? null) === JSON.stringify(now[k] ?? null));

  const A = M.app = {
    data: M.empty(), today: D.today(), route: { name: 'today', arg: null }, aside: 0, locked: false, ready: false, visit: 0, saving: 0,
    version: 0, // goes up with every change, so slow work is only done again when needed
    installed: () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true,
    go(name, arg) {
      const hash = '#' + name + (arg ? '/' + arg : '');
      if (location.hash === hash) A.show(); else location.hash = hash;
    },
    back(to) { history.length > 1 && A.moved ? history.back() : A.go(to || (M.isPartner() ? PPARENT : PARENT)[A.route.name] || 'today'); },

    // again: what to do when another window saved first. Gets the newest data, and may save on top of it if that is safe.
    async write(...args) { A.saving++; try { return await A.save(...args); } finally { A.saving--; } },
    async save(changes, again) {
      try { await S.write(changes); } catch (e) {
        const stale = e.message === 'stale'; if (stale) await new Promise(r => setTimeout(r, Math.random() * 150));
        const read = await A.reload().then(() => true, x => { console.warn(x); return false; });
        if (stale && read) { const more = !A.locked && again?.(); if (more) return more; if (!A.locked) M.toast('Another window of this app saved something first. I kept that. Please look, and do your last change again.'); return false; }
        console.warn(e);
        if (!A.locked && !M.halves.full) M.toast('That could not be saved. Your device may be full. Please try again.'); // else the line at the top already says it
        return false;
      }
      return true;
    },
    set(patch, quiet, retry = 0) {
      const was = A.data.settings;
      A.data.settings = { ...A.data.settings, ...patch }; A.version++;
      A.look(); if (!quiet) A.render();
      return A.write([{ t: 'settings', id: 'me', v: A.data.settings }], () => retry < TRIES && same(was, A.data.settings, patch) && A.set(patch, false, retry + 1));
    },
    setDay(date, patch, quiet, retry = 0) {
      const was = A.data.days[date] || {};
      const v = { ...A.data.days[date], ...patch, date, updated: Date.now() };
      for (const k of Object.keys(v)) if (v[k] == null || v[k] === '' || (typeof v[k] === 'object' && !Object.keys(v[k]).length)) delete v[k];
      const gone = M.isEmptyDay(v); A.version++;
      if (gone) delete A.data.days[date]; else A.data.days[date] = v;
      if (!quiet) A.render();
      A.emit('saved');
      return A.write([{ t: 'day', id: date, v: gone ? null : v }], () => {
        const now = A.data.days[date] || {}; if (retry >= TRIES) return false;
        // A note typed in both windows: keep both texts.
        if (Object.keys(patch).join() === 'note' && now.note && now.note !== was.note) return A.setDay(date, { note: M.mergeNote(was.note || '', now.note, patch.note || '') }, false, retry + 1);
        return same(was, now, patch) && A.setDay(date, patch, false, retry + 1);
      });
    },
    setPeriods(list, alsoDays = []) {
      A.version++; const old = new Map(A.data.periods.map(p => [p.id, p])), changes = [];
      list = list.map(p => { const o = old.get(p.id); old.delete(p.id); if (o === p) return p; const v = { ...p, updated: Date.now() }; changes.push({ t: 'period', id: p.id, v }); return v; });
      for (const id of old.keys()) changes.push({ t: 'period', id, v: null });
      for (const d of alsoDays) { A.data.days[d.date] = d; changes.push({ t: 'day', id: d.date, v: d }); }
      A.data.periods = list; A.render();
      return A.write(changes);
    },
    async reload() {
      try { alive = await others(); const r = await S.load(); if (A.locked) return r; A.data = r.data; A.version++; A.aside = r.aside; if (!A.data.settings.welcomed) { H.forget(); A.mine = null; } H.load(r.halves); if (A.ready && !A.saving) A.askChange(); A.look(); A.render(); return r; } catch (e) { if (e.message === 'locked') return A.showLock(); throw e; }
    },
    emit(what) { M.coach?.heard(what); },

    look() {
      const s = A.data.settings, el = document.documentElement;
      el.dataset.theme = s.theme; el.dataset.size = s.size;
      const dark = s.theme === 'dark' || (s.theme === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
      document.querySelector('meta[name=theme-color]').content = dark ? '#191020' : '#f6f1f7';
    },
    show() {
      A.typed(); M.flushNote?.(); A.mine = null; A.day = A.today; // what is half typed stays on the list
      const [name, arg] = location.hash.slice(1).split('/');
      A.route = { name: M.screens[name] ? name : 'today', arg: arg || null };
      if (M.isPartner() && !Object.hasOwn(PPARENT, A.route.name)) A.route.name = 'partner'; else if (!M.isPartner() && A.route.name === 'pmore') A.route.name = 'more';
      if (A.route.name === 'hello' && A.data.settings.welcomed) A.route.name = 'today';
      A.visit++;
      A.render(); scrollTo(0, 0); const back = A.bringBack();
      if (A.ready) A.emit('route:' + A.route.name);
      return back;
    },
    render() {
      if (A.locked) return;
      const first = !A.data.settings.welcomed && !['backup'].includes(A.route.name);
      const name = first ? 'hello' : A.route.name, main = $('main'), partner = M.isPartner(), up = partner ? PPARENT : PARENT;
      let tab = name; const known = (partner ? PTABS : TABS).map(t => t[0]); while (tab && !known.includes(tab)) tab = up[tab];
      const on = document.activeElement, k = on?.closest?.('#main') && on.dataset.k; let at = null; try { at = [on.selectionStart, on.selectionEnd]; } catch { /* not a field with a cursor */ }
      const typed = main.dataset.visit === String(A.visit) ? A.fields().filter(e => A.valueOf(e) !== e.asDrawn).map(e => [e.dataset.half, A.valueOf(e)]) : [];
      const box = M.screens[name](A.route.arg); A.drawing = true; // taking a field away can send "blur", when nothing new is typed
      main.replaceChildren(...[box].flat(Infinity).filter(Boolean)); main.dataset.visit = A.visit;
      for (const e of A.fields()) { e.asDrawn = A.valueOf(e); const t = typed.find(x => x[0] === e.dataset.half); if (t) A.put(e, t[1]); }
      A.drawing = false;
      if (k) main.querySelector(`[data-k="${CSS.escape(k)}"]`)?.focus({ preventScroll: true });
      if (k && at?.[0] != null) try { document.activeElement.setSelectionRange(...at); } catch { /* the same */ } // the cursor stays where it was
      const nav = $('nav'); nav.hidden = first || !A.data.settings.welcomed;
      nav.style.setProperty('--tabs', known.length); nav.replaceChildren(...(partner ? PTABS : TABS).map(([id, text]) => h('button', { type: 'button', 'data-tab': id, 'aria-current': id === tab ? 'page' : null, onclick: () => A.go(id) }, h('span', { class: 'tab-icon' }, M.icon(id)), h('span', {}, text))));
      document.title = ['hello', 'today', 'partner'].includes(name) && !(name === 'partner' && !partner) ? 'Meander' : (main.querySelector('h1')?.textContent || '') + ' · Meander';
      M.coach?.draw(); A.typed(); A.halfLine();
    },

    // --- half typed text ---
    // The rule is in js/core/half.js. Here: what is on the screen (fields marked data-half, and M.half for forms with their own memory).
    // Every letter goes to the list at once (typed). The list gives it back when that screen opens again, in this window, or in
    // another one when this one is closed.
    mine: null,    // the text on the list that belongs to what is on the screen now
    wanted: null,  // "Show it" was tapped for this one
    using: 0,      // something typed is being saved for real right now
    day: D.today(), // the day of the Add page. It stays the same while somebody is writing on it, also after midnight
    here: () => A.route.name + (A.route.name === 'log' ? '/' + M.logDate(A.route.arg) : A.route.arg ? '/' + A.route.arg : ''),
    fields: () => [...document.querySelectorAll('#main [data-half]')],
    valueOf: e => (e.type === 'checkbox' ? e.checked : e.value),
    put(e, v) { if (e.type === 'checkbox') e.checked = v === true; else if (typeof v === 'string' && e.value !== v) e.value = v; },
    // What is typed on this screen now. null: nothing, or cleared. undefined: the form itself is not here any more.
    halfNow() {
      if (A.locked || !A.ready || !A.data.settings.welcomed) return undefined;
      const e = H.get(A.mine), all = A.fields(), here = Object.fromEntries(all.map(x => [x.dataset.half, A.valueOf(x)])), more = M.half[A.route.name]?.get();
      if (more || all.some(x => A.valueOf(x) !== x.asDrawn)) return { at: A.here(), f: { ...here, ...(A.route.name === 'log' && { was: e?.f.was ?? all[0]?.asDrawn ?? '' }) }, ...more };
      return e && ((e.p || e.asks) && more === undefined || Object.keys(e.f).some(k => k !== 'was' && !Object.hasOwn(here, k))) ? undefined : null;
    },
    typed() {
      if (A.drawing || A.locked || !A.ready) return;
      const now = A.halfNow(), e = H.get(A.mine); if (!e) A.mine = null;
      if (now) A.mine = H.put(A.mine, e?.asks && !now.asks ? { ...now, asks: undefined } : now, A.today);
      else if (A.mine && !A.using && !M.noteBusy(A.mine)) { if (now === null) H.drop(A.mine); A.mine = null; } // cleared, or its form is gone: then it waits on the list
    },
    // Text from the list back into the fields of this screen.
    putBack(e) { if (M.half[A.route.name]?.put(e) || e.asks) A.render(); for (const x of A.fields()) if (Object.hasOwn(e.f, x.dataset.half)) A.put(x, e.f[x.dataset.half]); },
    // Saves for real what was typed. Only when that worked the form is emptied and the text goes off the list. Else it is all still there.
    async use(job, clear) {
      if (A.using) return false;
      A.typed(); const id = A.mine, was = H.get(id), visit = A.visit, seen = A.fields().map(x => [x.dataset.half, A.valueOf(x)]); let ok = false;
      A.using++; try { ok = await job(); } finally { A.using--; }
      const still = A.visit === visit && !A.locked;
      if (ok && still) {
        if (clear) clear(); else for (const x of A.fields()) if (seen.some(([k, v]) => k === x.dataset.half && v === A.valueOf(x))) A.put(x, x.asDrawn);
        if (A.halfNow()) A.typed(); else if (id) { H.drop(id); A.mine = null; }
      } else if (ok) { if (id && JSON.stringify(H.get(id)) === JSON.stringify(was)) H.drop(id); } else if (still) { if (H.get(id) && !A.halfNow()) A.putBack(H.get(id)); A.typed(); }
      return !!ok && !A.locked;
    },
    // One small line on every screen: the device is full, or something half written waits somewhere else.
    halfLine() {
      const main = $('main'), old = main.querySelector('.halfline'), on = A.ready && !A.locked, e = on && H.waiting().findLast(x => x.id !== A.mine && !M.noteBusy(x.id) && M.halfNames[x.at.split('/')[0]] && (!M.isPartner() || x.at === 'take'));
      const key = on && H.full ? 'full' : e ? e.id : ''; if ((old?.dataset.for || '') === key) return; old?.remove(); if (!key) return;
      if (key === 'full') return main.prepend(h('div', { class: 'halfline full', role: 'alert', 'data-for': key }, h('span', {}, 'I can\'t save anything right now. Your device may be full. Please keep this page open and make some room.')));
      const name = M.halfNames[e.at.split('/')[0]];
      main.prepend(h('div', { class: 'halfline', 'data-for': key }, h('span', {}, `You have something half written (${name}).`), M.button('Show it', () => A.showHalf(e), 'small', { 'data-t': 'half-show' }),
        M.button('Throw it away', async () => { if (await M.confirm('Throw it away?', `This is ${name} you did not finish. What you saved before stays.`, 'Throw it away', 'danger')) { H.drop(H.take(e.id)); A.halfLine(); } }, 'small quiet', { 'data-t': 'half-drop' })));
    },
    showHalf(e) {
      const [name, id] = e.at.split('/'); if (name === 'period' && id && !/^(start|new.*)$/.test(id) && !A.data.periods.some(p => p.id === id)) return M.toast('That period is not saved any more.');
      A.wanted = e.id; A.go(name, id);
    },
    // Puts back what belongs on this screen. An old period form only when it was asked for: it could be saved by mistake.
    bringBack() {
      if (A.locked || !A.ready) return false;
      const at = A.here(), all = H.waiting().filter(x => x.at === at && !M.noteBusy(x.id)), e = all.find(x => x.id === A.wanted) || all.findLast(x => !x.p || x.on === A.today); A.wanted = null; if (!e || A.halfNow() || !H.take(e.id)) return false;
      A.mine = e.id; A.using++; A.putBack(e); A.using--; A.typed(); A.halfLine(); M.flushNote?.(); return !!A.mine;
    },
    // Which other windows are open, and what is on the list now. A closed window can't finish its own text.
    async seek() {
      if (A.locked || !A.ready) return;
      try { alive = await others(); const list = await S.halves(); if (list && !A.locked && A.ready) { H.load(list); M.finishNotes?.(); if (!A.mine && !A.halfNow()) A.bringBack(); } } catch (e) { console.warn(e); }
    },

    // --- passcode ---
    showLock() {
      if (!held && H.unsaved().length) A.lost = LOST; else if (A.doing) A.lost = A.doing; // locked from outside, without the key: there was no way to keep it
      A.doing = null; A.locked = true; A.mine = null; A.wanted = null; H.forget(); A.forget(); M.coach?.stop(); document.querySelectorAll('dialog').forEach(d => d.remove());
      $('nav').hidden = true; document.title = 'Meander'; $('main').replaceChildren(M.lockScreen()); $('main').querySelector('input')?.focus();
    },
    // Nothing private stays in this window: not the data, not what was half typed, and not the last message.
    forget() { A.data = M.empty(); A.version++; M.toastClear(); for (const f of M.onLock) f(); },
    // all: the person asked for it ("Lock now"), so every other open window locks too. Locking because one window was left does not touch the others.
    async lockNow(all) {
      if (all) S.lockOthers();
      if (A.locked || !S.hasKey()) return;
      A.typed();
      document.body.classList.add('covered'); M.toastClear(); // out of sight at once
      $('main').inert = true; M.flushNote?.(); const until = performance.now() + 3000; // then wait until everything typed is saved, also when another window saved at the same moment
      do await S.idle(); while ((A.saving || A.using || M.noteBusy() || H.busy()) && performance.now() < until && await new Promise(r => setTimeout(r, 20, true)));
      // What could not be saved (a full device) waits here in memory, but only in an envelope that needs the passcode.
      if (!A.locked && S.hasKey()) { const left = H.unsaved(true); held = left.length ? await S.seal(left).catch(() => null) : null; if (!A.locked) { S.forget(); A.showLock(); } }
      document.body.classList.remove('covered'); $('main').inert = false;
    },
    async unlocked() { A.locked = false; try { await A.start(); } catch (e) { if (e.message !== 'locked') throw e; A.showLock(); } },

    async start() {
      alive = await others(); const box = held; held = null; if (box) try { H.restore(await S.unseal(box)); } catch { A.lost = LOST; }
      const r = await S.load(); if (A.locked) return;
      A.data = r.data; A.aside = r.aside; A.today = D.today(); H.load(r.halves); A.tidy(); A.askChange(); A.look(); A.ready = true;
      const older = A.data.settings.half; if (older.length) { for (const e of older) H.put(null, e, e.on); H.settled().then(() => H.full || A.set({ half: [] }, true)); } // from an older version
      M.finishNotes?.(); A.show(); setTimeout(() => A.seek(), 2000); // the page before this one may still have been closing
      if (A.lost) M.toast(A.lost, 'Okay', () => {}); A.lost = null;
      if (r.brokenNow) M.toast(`${r.brokenNow} saved ${r.brokenNow === 1 ? 'thing was' : 'things were'} damaged. The rest is fine. See Backup.`);
      if (A.data.settings.welcomed) navigator.storage?.persist?.().catch(() => {});
    },
    // Picked in an older version, when no day was asked: start again from today, and ask for the real day.
    askChange() { const s = A.data.settings, fresh = M.stampChange(s, A.today, { ask: true }); if (fresh !== s.fresh) A.set({ fresh }, true); }, // also while the guesses are paused
    // Midnight. What is being written keeps its day, so the Add page only moves on when nobody is writing there.
    newDay() { const t = D.today(); if (t === A.today) return; if (!A.locked) A.typed(); A.today = t; if (A.locked) return; if (!A.mine && !M.writing?.()) A.day = t; A.tidy(); A.render(); },
  };

  // A page header with a back button.
  M.head = (title, sub) => h('header', { class: 'head' }, h('button', { type: 'button', class: 'round', 'aria-label': 'Back', onclick: () => A.back() }, M.icon('back')), h('div', {}, h('h1', {}, title), sub && h('p', { class: 'muted' }, sub)));

  const fail = (title, text, run = () => location.reload()) => { $('nav').hidden = true; $('main').replaceChildren(M.card({ class: 'center' }, h('h1', {}, title), h('p', {}, text), M.button('Try again', run, 'main'))); };

  addEventListener('hashchange', () => { A.moved = true; if (!A.locked) A.show(); });
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => A.look());
  setInterval(() => { A.newDay(); if (!document.hidden) A.seek(); }, 30000);
  for (const what of ['input', 'change', 'click']) document.addEventListener(what, () => A.typed()); // after the screen's own handlers
  addEventListener('beforeunload', e => { if (H.unsaved().length && H.full) e.preventDefault(); }); // the browser asks first, where it can
  let hiddenAt = 0;
  addEventListener('pagehide', () => M.flushNote?.());
  addEventListener('pageshow', e => { if (e.persisted) A.lockNow(); }); // a page the browser had put away may have missed that the others were locked
  document.addEventListener('visibilitychange', async () => {
    if (document.hidden) {
      hiddenAt = Date.now(); M.flushNote?.();
      document.body.classList.toggle('covered', S.hasKey());
      if (S.hasKey() && A.data.settings.lockAfter === 0) await A.lockNow(); else A.typed();
    } else {
      const away = Date.now() - hiddenAt; // under 0: the clock was turned back, so we can't know
      if (S.hasKey() && (away < 0 || away >= A.data.settings.lockAfter * 60000)) await A.lockNow();
      document.body.classList.remove('covered'); A.newDay(); A.seek();
    }
  });

  // Seen in real tests: while an update waits, a browser may take the page from the old copy and the scripts from the new one.
  // Such a mix must never touch the saved data. It switches to the new version and loads again.
  const mixed = () => document.documentElement.dataset.build !== BUILD || M.storeBuild !== BUILD;
  const unmix = async hard => {
    const again = 'meander-unmix', tried = Number(sessionStorage.getItem(again)) || 0; sessionStorage.setItem(again, String(tried + 1));
    fail('One moment', 'The app is being updated. Your data is safe.');
    const reg = await navigator.serviceWorker?.getRegistration().catch(() => null);
    if (hard || tried === 1) { await reg?.unregister(); for (const k of await caches.keys()) if (k.startsWith('meander-')) await caches.delete(k); } // only the copy of the app's own files, never the data
    else if (tried === 0) {
      reg?.update().catch(() => {});
      for (let i = 0; i < 40 && reg && !reg.waiting; i++) await new Promise(r => setTimeout(r, 250));
      if (reg?.waiting) await new Promise(r => { navigator.serviceWorker.addEventListener('controllerchange', r, { once: true }); setTimeout(r, 4000); reg.waiting.postMessage('go'); });
    } else return fail('The update is not finished', 'Please connect to the internet and tap the button. Your data is safe.', () => unmix(true));
    location.reload();
  };

  // A page that came fresh from the web (a forced reload) while an older copy is still in charge: the newest copy takes over first.
  // Only then is the data opened. Else the next reload could bring back old code that can't open newer data (seen in a test).
  const takeOver = async () => {
    const sw = navigator.serviceWorker; if (!sw || sw.controller || !(await sw.getRegistration())?.active) return;
    const reg = await sw.register('sw.js'); await reg.update(); const w = reg.installing || reg.waiting; if (!w) return;
    await new Promise(ok => { const look = () => { if (w.state === 'installed') w.postMessage('go'); if (['activated', 'redundant'].includes(w.state)) ok(); }; w.addEventListener('statechange', look); look(); setTimeout(ok, 15000); });
  };

  addEventListener('DOMContentLoaded', async () => {
    if (mixed()) return unmix();
    await takeOver().catch(() => {}); // without internet it just goes on
    sessionStorage.removeItem('meander-unmix');
    try {
      if (!globalThis.indexedDB) throw new Error('no storage');
      await S.open(() => fail('One moment', 'Opening your data takes a bit longer. Please wait.'));
      S.onOtherTab = () => { if (A.locked) return; M.flushNote?.(); A.reload(); }; // what is half typed is saved first, on top of the newer data if that is safe
      S.onLock = () => A.lockNow();
      S.onGone = () => (performance.now() > 10000 ? location.reload() : fail('One moment', 'The browser closed your data. Please open it again.')); // right after opening: don't go round in circles
      S.onOld = () => fail('This app was updated', 'It is open in another window with a newer version. Please open it again here.');
      const lock = await S.lockInfo();
      // The part below still runs when locked: a new version must be offered on the lock screen too.
      if (lock) A.showLock(); else await A.start();
    } catch (e) {
      console.warn(e);
      if (e.message === 'locked') fail('The lock is damaged', 'Your entries are still here, but the part that opens them is broken, so the app can\'t read them. If you have a backup, please keep it safe. Nothing was deleted.');
      else fail('Your data could not be opened', 'Nothing was deleted. Close other tabs with this app and try again. In a private window the browser may not allow saving; use a normal window.');
    }
    if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
      const reg = await navigator.serviceWorker.register('sw.js').catch(() => null);
      const offer = w => M.toast('A new version is ready.', 'Use it', () => { navigator.serviceWorker.addEventListener('controllerchange', () => location.reload(), { once: true }); w.postMessage('go'); });
      if (reg?.waiting && navigator.serviceWorker.controller) offer(reg.waiting);
      reg?.addEventListener('updatefound', () => { const w = reg.installing; w?.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) offer(w); }); });
    }
  });
})(globalThis.Meander ||= {});
