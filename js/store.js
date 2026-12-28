// Saves everything on this device (IndexedDB). Each day and each period is its own record, so one broken record can't hurt the rest.
// Two windows can be open at once. Every save checks, inside the same transaction, that nothing newer was saved since this
// window last read (`rev`), so an old window can never write over newer data. It gets the error 'stale' instead.
// With a passcode on, records are encrypted and even their names (the dates) are scrambled.
(function (M) {
  'use strict';
  M.storeBuild = '83993cc743f3'; // written by tools/stamp.js
  const NAME = 'meander', C = M.crypt;
  let db, key = null, namer = null, queue = Promise.resolve();
  let rev = null, reads = 0, lockId = null; // what this window last saw: the data's mark, how often it was read, and which lock it opened
  const idOf = lock => (lock ? JSON.stringify(lock) : null);
  // Call first in a write transaction. Stops it when another window saved something, or changed the lock, since we last read.
  const claim = async (tx, at) => {
    const m = tx.objectStore('meta'), [now, lock] = await Promise.all([ask(m.get('rev')), ask(m.get('lock'))]);
    if (at !== reads || (now ?? null) !== rev || idOf(lock) !== lockId) { try { tx.abort(); } catch { /* already over */ } throw new Error('stale'); }
    const next = M.newId(); m.put(next, 'rev'); return next;
  };
  const done = tx => new Promise((ok, no) => { tx.oncomplete = () => ok(); tx.onabort = tx.onerror = () => no(tx.error || new Error('save failed')); });
  const ask = r => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
  const setKey = async raw => {
    key = raw && await C.dataKey(raw);
    namer = raw && await crypto.subtle.importKey('raw', new TextEncoder().encode('names:' + raw), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  };
  const nameOf = async (t, id) => (namer ? C.b64(new Uint8Array(await crypto.subtle.sign('HMAC', namer, new TextEncoder().encode(t + ':' + id)))) : t + ':' + id);
  const pack = async (t, v) => (key ? C.sealWith(key, { t, v }) : { t, v });
  const all = data => [{ t: 'settings', id: 'me', v: data.settings }, ...data.periods.map(v => ({ t: 'period', id: v.id, v })), ...Object.values(data.days).map(v => ({ t: 'day', id: v.date, v }))];
  const inLine = job => (queue = queue.catch(() => {}).then(job));

  // Damaged parts that were put aside follow the passcode too: opened with the old key, locked with the new one.
  const sealAside = async old => {
    const s = db.transaction('aside').objectStore('aside'), [names, values] = await Promise.all([ask(s.getAllKeys()), ask(s.getAll())]);
    return Promise.all(names.map(async (n, i) => {
      let v = values[i];
      if (v?.ct) try { v = await C.openWith(old, v); } catch { return [n, v]; }
      if (v?.raw?.ct && old) try { v = { ...v, raw: await C.openWith(old, v.raw) }; } catch { /* broken beyond opening; kept as it is */ }
      return [n, key ? await C.sealWith(key, v) : v];
    }));
  };

  // Half typed text, each with the name of its window (a random word) and a counter outside the envelope, so the rule can be checked while saving.
  const boxHalf = async ({ w, n, ...v }) => ({ w, n, ...await pack('half', v) });
  const openHalf = async (box, k = key) => { try { const { w, n, ...x } = box, r = x.ct ? k && await C.openWith(k, x) : x; return r?.t === 'half' ? M.cleanHalf({ ...r.v, w, n }) : null; } catch { return null; } };
  const readHalves = async (get, k) => (await Promise.all((await get).map(x => openHalf(x, k)))).filter(Boolean);
  const halfStep = (id, win, from, box) => inLine(async () => {
    const made = box && await box(), tx = db.transaction(['half', 'meta'], 'readwrite'), s = tx.objectStore('half'), [now, lock] = await Promise.all([ask(s.get(id)), ask(tx.objectStore('meta').get('lock'))]);
    const bad = idOf(lock) !== lockId ? 'locked' : !M.halfMine(now, win, from) ? 'taken' : null; if (bad) { try { tx.abort(); } catch { /* already over */ } throw new Error(bad); }
    made ? s.put(made, id) : s.delete(id); await done(tx);
  });

  const S = M.store = {
    // from: the closed window this text is taken over from. The record itself says who owns it, so no window can touch one of another.
    putHalf: (id, e, from) => halfStep(id, e.w, from, () => boxHalf(e)),
    dropHalf: (id, win, from) => halfStep(id, win, from),
    halves: () => inLine(async () => { const tx = db.transaction(['half', 'meta']), get = ask(tx.objectStore('half').getAll()), lock = await ask(tx.objectStore('meta').get('lock')); return idOf(lock) === lockId ? readHalves(get) : null; }),
    // For text that could not be saved when the app locks: kept in memory, but only as an envelope that needs the passcode.
    seal: v => C.sealWith(key, v), unseal: box => C.openWith(key, box),
    onOtherTab: null, onLock: null, onGone: null,
    lockOthers() { S.channel?.postMessage('lock'); },
    async open(slow) {
      const r = indexedDB.open(NAME, 3); // 2: same shape as 1. 3: half typed text has its own place. The step makes windows that still run the old code let go of the data.
      r.onupgradeneeded = e => { if (e.oldVersion < 1) { r.result.createObjectStore('records'); r.result.createObjectStore('meta'); r.result.createObjectStore('aside', { autoIncrement: true }); } if (e.oldVersion < 3) r.result.createObjectStore('half'); };
      let late = false; db = await new Promise((ok, no) => { r.onsuccess = () => (late ? r.result.close() : ok(r.result)); r.onerror = () => no(r.error); setTimeout(() => { late = true; no(new Error('blocked')); }, 60000); setTimeout(() => { if (!db) slow?.(); }, 4000); });
      db.onversionchange = () => { db.close(); S.onOld?.(); };
      db.onclose = () => S.onGone?.(); // not closed by us: an iPhone can do this while the app sleeps. Nothing can be read or saved after that
      if (globalThis.BroadcastChannel) { S.channel = new BroadcastChannel(NAME); S.channel.onmessage = e => (e.data === 'lock' ? S.onLock?.() : S.onOtherTab?.()); }
    },
    lockInfo: () => ask(db.transaction('meta').objectStore('meta').get('lock')),
    hasKey: () => !!key,
    forget() { key = namer = lockId = null; },
    async unlock(pass) { const lock = await S.lockInfo(); if (!lock) return S.forget(); // turned off in another window
      await setKey(await C.unlock(pass, lock)); lockId = idOf(lock); },

    // Reads everything. Broken records are moved aside (kept, not deleted) and counted.
    load: () => inLine(async () => {
      const tx = db.transaction(['records', 'meta', 'aside', 'half']), halves = ask(tx.objectStore('half').getAll()), rec = tx.objectStore('records'), meta = tx.objectStore('meta');
      const [names, values, asideCount, mark, lock] = await Promise.all([ask(rec.getAllKeys()), ask(rec.getAll()), ask(tx.objectStore('aside').count()), ask(meta.get('rev')), ask(meta.get('lock'))]);
      // Another window set, changed or removed the passcode. Our key no longer fits, and that is not damage.
      if (idOf(lock) !== lockId) { S.forget(); if (lock) throw new Error('locked'); }
      let seen = mark ?? null;
      const data = M.empty(), broken = [];
      const clean = { settings: M.cleanSettings, period: M.cleanPeriod, day: M.cleanDay };
      for (let i = 0; i < names.length; i++) {
        let v = values[i];
        if (v?.ct) try { v = key && await C.openWith(key, v); } catch { v = null; }
        const r = v && Object.hasOwn(clean, v.t) ? clean[v.t](v.v) : { value: null, lost: true };
        if (r.lost) broken.push({ name: names[i], raw: values[i], fixed: r.value && await pack(v.t, r.value) });
        if (!r.value) continue;
        if (v.t === 'settings') data.settings = r.value; else if (v.t === 'period') data.periods.push(r.value); else data.days[r.value.date] = r.value;
      }
      data.periods = M.sortPeriods(data.periods);
      if (broken.length) try {
        for (const b of broken) { const v = { name: b.name, raw: b.raw, when: Date.now() }; b.keep = key ? await C.sealWith(key, v) : v; }
        const w = db.transaction(['records', 'meta', 'aside'], 'readwrite'), m = w.objectStore('meta');
        const [r2, l2] = await Promise.all([ask(m.get('rev')), ask(m.get('lock'))]); if ((r2 ?? null) !== seen || idOf(l2) !== lockId) throw new Error('stale');
        const next = M.newId(); m.put(next, 'rev');
        for (const b of broken) { w.objectStore('aside').add(b.keep); b.fixed ? w.objectStore('records').put(b.fixed, b.name) : w.objectStore('records').delete(b.name); }
        await done(w); seen = next;
      } catch { /* they stay where they are; nothing is lost */ }
      rev = seen; reads++;
      return { data, halves: await readHalves(halves), brokenNow: broken.length, aside: asideCount + broken.length };
    }),
    // changes: [{ t, id, v }], v null means delete. All of them are saved, or none.
    write: (changes, at = reads) => inLine(async () => {
      const ready = await Promise.all(changes.map(async c => ({ name: await nameOf(c.t, c.id), box: c.v && await pack(c.t, c.v) })));
      const tx = db.transaction(['records', 'meta'], 'readwrite'), rec = tx.objectStore('records'), next = await claim(tx, at);
      for (const r of ready) r.box ? rec.put(r.box, r.name) : rec.delete(r.name);
      await done(tx); rev = next; S.channel?.postMessage(1);
    }),
    // Swaps everything in one go. pass: undefined keeps the lock as it is, null takes it off, text sets it.
    replace: (data, pass, at = reads) => inLine(async () => {
      let lock; const was = [key, namer], wasId = lockId, halves = () => { const s = db.transaction('half').objectStore('half'); return Promise.all([ask(s.getAllKeys()), ask(s.getAll())]); };
      if (pass === null) key = namer = null;
      else if (pass !== undefined) { const raw = C.newDataKey(); lock = await C.lock(pass, raw); await setKey(raw); }
      try {
        const parts = pass === undefined ? null : await sealAside(was[0]);
        const ready = await Promise.all(all(data).map(async c => [await pack(c.t, c.v), await nameOf(c.t, c.id)]));
        // Half typed text gets the new lock too. Another window may be typing right now, so look again inside the transaction.
        let tx, next, half = [];
        for (let i = 0; ; i++) {
          const [ids, old] = pass === undefined ? [[], []] : await halves(), plain = await Promise.all(old.map(x => openHalf(x, was[0]))); half = await Promise.all(plain.map(async (e, n) => [e ? await boxHalf(e) : old[n], ids[n]]));
          tx = db.transaction(['records', 'meta', 'aside', 'half'], 'readwrite'); if (pass === undefined) break;
          if (JSON.stringify(await ask(tx.objectStore('half').getAll())) === JSON.stringify(old)) break;
          tx.abort(); if (i > 20) throw new Error('stale');
        }
        const rec = tx.objectStore('records'); next = await claim(tx, at);
        for (const [box, id] of half) tx.objectStore('half').put(box, id);
        rec.clear(); for (const [box, name] of ready) rec.put(box, name);
        if (pass === null) tx.objectStore('meta').delete('lock'); else if (lock) tx.objectStore('meta').put(lock, 'lock');
        for (const [name, v] of parts || []) tx.objectStore('aside').put(v, name);
        await done(tx); rev = next; if (pass === null) lockId = null; else if (lock) lockId = idOf(lock);
      } catch (e) { [key, namer] = was; lockId = wasId; throw e; }
      S.channel?.postMessage(1); if (lock) S.tidying = S.tidy();
    }),
    wipe: () => inLine(async () => {
      const tx = db.transaction(['records', 'meta', 'aside', 'half'], 'readwrite');
      for (const n of ['records', 'meta', 'aside', 'half']) tx.objectStore(n).clear();
      const next = M.newId(); tx.objectStore('meta').put(next, 'rev');
      await done(tx); S.forget(); rev = next; S.channel?.postMessage(1); S.tidying = S.tidy();
    }),
    // After a passcode or "delete everything", old words can still be in the browser's own file until the browser tidies it.
    // Writing and removing random filler makes that happen sooner (seen in Edge, not known for the iPhone). It uses its own
    // small database and never the person's data. If it can't be done, nothing is lost and nothing is said.
    tidy: async () => {
      const name = 'meander-filler', gone = () => new Promise(y => { const d = indexedDB.deleteDatabase(name); d.onsuccess = d.onerror = d.onblocked = y; });
      try {
        for (let round = 0; round < 2; round++) { // one round was sometimes not enough while the app was still new
          await gone(); const r = indexedDB.open(name, 1); r.onupgradeneeded = () => r.result.createObjectStore('x'); const f = await ask(r);
          try { for (let i = 0; i < 96; i++) { const t = f.transaction('x', 'readwrite'); for (let k = 0; k < 8; k++) t.objectStore('x').put(crypto.getRandomValues(new Uint8Array(32000)), k); await done(t); } } finally { f.close(); await gone(); }
          if (!round) await new Promise(y => setTimeout(y, 1000));
        }
      } catch { /* full or not allowed: then the browser does it when it wants */ }
    },
    idle: () => queue.catch(() => {}),
  };
  // A tab that was closed in the middle of tidying leaves the filler behind.
  try { globalThis.indexedDB?.deleteDatabase('meander-filler'); } catch { /* not allowed: there is none then */ }
})(globalThis.Meander ||= {});
