// Settings: about me, look, what I track, passcode, backup, delete.
(function (M) {
  'use strict';
  const D = M.dates, T = M.track, S = M.store, C = M.crypt, h = M.h, A = M.app;
  const OTHER = 'Another window of this app saved something first. Nothing was changed here. Please try again.';
  const noCrypt = () => h('p', { class: 'ask' }, 'This needs a safe address that starts with https. The browser does not allow it here.');

  M.screens.more = () => {
    const s = A.data.settings;
    return [h('header', { class: 'top' }, h('h1', {}, 'More')),
      M.card({ class: 'flat' }, M.link('My cycles', 'All periods. Add, change or delete.', () => A.go('cycles')), M.link('What I track', 'Your own symptoms, and what to hide', () => A.go('track')), M.link('Your insights', M.insightLine(), () => A.go('insights')), M.link('Reminders', s.reminders.some(r => r.on) ? 'On' : 'Off', () => A.go('reminders'))),
      M.card({ class: 'flat', 'data-at': 'partnermode' }, M.link('Share with a partner', 'You pick what they see', () => A.go('share')), M.link('For partners', s.got ? 'What was shared with you, and lessons' : 'What a partner sees and can learn', () => A.go('partner'))),
      M.card({ class: 'flat' }, M.link('About me', 'Name, birth control, pregnancy, pausing guesses', () => A.go('about')), M.link('How it looks', 'Text size, light or dark', () => A.go('look'))),
      M.card({ class: 'flat' }, M.link('Backup', s.lastBackup ? `Last one: ${D.full(s.lastBackup)}` : 'No backup yet', () => A.go('backup')), M.link('Passcode', S.hasKey() ? 'On' : 'Off', () => A.go('lock'))),
      M.card({ class: 'flat' }, M.link('Put it on your Home Screen', null, () => A.go('help', 'install')), M.link('iPhone widget', 'See your cycle on your Home Screen', () => A.go('widget'), { 'data-t': 'widgetlink' }))];
  };

  // Today asks for the day of a change. Once that is answered or changed here, a day half typed there belongs to nothing.
  const answered = () => { for (const e of M.halves.waiting()) if (e.at === 'today') M.halves.drop(M.halves.take(e.id)); };
  const pick = v => { answered(); A.set({ ...M.pickSituation(A.data.settings, v, A.today), tips: A.data.settings.tips.filter(t => t !== 'pause-' + v) }); };
  M.situationChoice = label => { const now = A.data.settings.situation; return M.choice('sit', label, Object.entries(M.situations).filter(([k]) => k !== 'after' || now === 'after'), now, pick); };
  // The day of the change. Cycles that started before it are not used. No redraw while a date is typed.
  M.sinceField = () => {
    const f = A.data.settings.fresh, ask = f && f.why === A.data.settings.situation && M.changes[f.why].since;
    return ask && M.field(ask, M.dateField('since', ask, f.from, v => { if (D.valid(v) && v <= A.today) { answered(); const { ask: _, ...rest } = A.data.settings.fresh; A.set({ fresh: { ...rest, from: v } }, true); } }, { max: A.today }), 'About is fine. I only learn from cycles that start on this day or later.');
  };
  M.screens.about = () => {
    const s = A.data.settings, pause = s.pauses.find(p => p.to === null);
    // Paused and turned on again the same day, like by mistake: as if it never happened.
    const resume = () => A.set({ pauses: pause.from === A.today ? s.pauses.filter(p => p !== pause) : s.pauses.map(p => (p === pause ? { ...p, to: D.max(A.today, p.from) } : p)) });
    return [M.head('About me'),
      M.card({}, M.field('Name', h('input', { type: 'text', maxlength: 40, value: s.name, 'data-k': 'name', autocomplete: 'off', onchange: e => A.set({ name: e.target.value.trim() }, true) }), 'Only shown here in the app.')),
      M.card({}, M.situationChoice('Is one of these true right now?'), M.sinceField(),
        M.undoChange(s) && M.button('That was a mistake', async () => { if (await M.confirm('Use your older cycles again?', 'Do this only if nothing changed for your body. I go back to what was picked before.', 'Yes, go back')) { answered(); A.set(M.undoChange(A.data.settings)); } }, 'quiet')),
      M.card({}, h('h2', {}, 'Guesses'), h('p', {}, pause ? `Paused since ${D.full(pause.from)}. You can still save everything.` : M.summary(A.data, A.today).fresh ? M.freshLine(M.summary(A.data, A.today).fresh) + (M.testLine(A.data) ? ' ' + M.testLine(A.data) : '') : 'On. You can pause them if they don\'t fit you now.'),
        pause ? M.button('Turn guesses on again', resume, 'main') : M.button('Pause guesses', () => A.set({ pauses: [...s.pauses, { from: A.today, to: null, why: M.pausable[s.situation] ? s.situation : null }], tips: [...new Set([...s.tips, 'pause-' + s.situation])] })))];
  };

  M.screens.look = () => {
    const s = A.data.settings;
    return [M.head('How it looks'),
      M.card({ 'data-at': 'size' }, M.choice('size', 'Text size', [['normal', 'Normal'], ['big', 'Big'], ['biggest', 'Biggest']], s.size, v => A.set({ size: v }))),
      M.card({}, M.choice('theme', 'Colors', [['auto', 'Same as my phone'], ['light', 'Light'], ['dark', 'Dark']], s.theme, v => A.set({ theme: v }))),
      M.card({}, M.choice('week', 'The week starts on', [[null, 'Same as my phone'], [0, 'Sunday'], [1, 'Monday'], [6, 'Saturday']], s.weekStart, v => A.set({ weekStart: v })))];
  };

  M.screens.track = () => {
    const s = A.data.settings, set = custom => A.set({ custom });
    const add = async e => {
      e.preventDefault(); const input = e.target.elements.sym, name = input.value.trim(); if (!name) return input.focus();
      const same = s.custom.find(c => c.name.toLowerCase() === name.toLowerCase());
      if (same && !same.off) return M.toast('You already have that one.');
      if (await A.use(() => set(same ? s.custom.map(c => (c === same ? { ...c, off: false } : c)) : [...s.custom, { id: M.newId(), name, off: false }]))) M.toast(`Added. You find "${name}" when you save a day.`);
    };
    const remove = async c => {
      const used = Object.values(A.data.days).filter(d => d.s?.[c.id]).length;
      if (used && !await M.confirm(`Hide "${c.name}"?`, `You saved it on ${M.days(used)}. Those days stay as they are. Add the same name again to bring it back.`, 'Hide it')) return;
      set(used ? s.custom.map(x => (x.id === c.id ? { ...x, off: true } : x)) : s.custom.filter(x => x.id !== c.id));
    };
    const mine = s.custom.filter(c => !c.off);
    return [M.head('What I track'),
      M.card({ 'data-at': 'custom' }, h('h2', {}, 'My own symptoms'), h('form', { class: 'add', onsubmit: add }, h('input', { type: 'text', name: 'sym', 'data-half': 'sym', 'data-k': 'sym', maxlength: 40, placeholder: 'Like: Eye twitch', 'aria-label': 'Name of the symptom', autocomplete: 'off' }), h('button', { class: 'btn main' }, 'Add')),
        mine.map(c => h('div', { class: 'item' }, h('span', { class: 'grow' }, c.name), M.button('Remove', () => remove(c), 'small', { 'aria-label': `Remove ${c.name}` })))),
      M.card({ 'data-at': 'groups' }, h('h2', {}, 'Show when I save a day'), h('p', { class: 'muted' }, 'Hiding something never deletes it.'),
        Object.entries(T.groups).map(([id, text]) => h('label', { class: 'switch' }, h('span', { class: 'grow' }, text), h('input', { type: 'checkbox', role: 'switch', checked: !s.hidden.includes(id), 'data-k': 'g' + id, onchange: e => A.set({ hidden: e.target.checked ? s.hidden.filter(x => x !== id) : [...s.hidden, id] }) }))))];
  };

  // --- passcode ---
  // Asks for a new password twice. Resolves with it, or nothing.
  const newPass = (title, text, min) => M.sheet(title, close => {
    const err = h('p', { class: 'error', role: 'alert' });
    return h('form', { onsubmit: e => { e.preventDefault(); const { a, b } = e.target.elements; if (a.value.length < min) err.textContent = `Use at least ${min} characters.`; else if (a.value !== b.value) err.textContent = 'The two are not the same.'; else close(a.value); } },
      h('p', {}, text), M.field('Choose it', h('input', { type: 'password', name: 'a', autocomplete: 'new-password', autofocus: true })), M.field('Type it again', h('input', { type: 'password', name: 'b', autocomplete: 'new-password' })), err,
      h('div', { class: 'stack' }, h('button', { class: 'btn main' }, 'Go on'), M.button('Cancel', () => close(), 'quiet')));
  });
  const busy = async (text, job) => { const d = h('dialog', { class: 'busy' }, h('p', { role: 'status' }, text)); d.addEventListener('cancel', e => e.preventDefault()); document.body.append(d); d.showModal(); try { return await job(); } finally { d.close(); d.remove(); } };
  const setPass = async pass => {
    try { await busy('One moment...', () => S.replace(A.data, pass)); } catch (e) { if (e.message === 'stale') await A.reload(); else console.warn(e); M.toast(e.message === 'stale' ? OTHER : 'That did not work. Nothing was changed.'); return; }
    A.render(); M.toast(pass ? 'Passcode is on.' : 'Passcode is off.');
  };
  // Changing or removing the passcode needs the old one, so a borrowed, open phone can't do it.
  const checkOld = () => M.sheet('Your passcode now', close => {
    const err = h('p', { class: 'error', role: 'alert' });
    return h('form', { onsubmit: async e => { e.preventDefault(); try { await C.unlock(e.target.elements.a.value, await S.lockInfo()); close(true); } catch { err.textContent = 'That is not right.'; } } },
      M.field('Passcode', h('input', { type: 'password', name: 'a', autocomplete: 'current-password', autofocus: true })), err, h('div', { class: 'stack' }, h('button', { class: 'btn main' }, 'Go on'), M.button('Cancel', () => close(), 'quiet')));
  });
  M.screens.lock = () => {
    const on = S.hasKey(), s = A.data.settings;
    const turnOn = async () => { const p = await newPass('New passcode', 'Letters and numbers both work. Longer is safer. If you forget it, only a backup can bring your data back.', 4); if (p) setPass(p); };
    return [M.head('Passcode'), M.card({}, h('h2', {}, on ? 'Passcode is on' : 'Passcode is off'), !C.works() ? noCrypt() : on
        ? h('div', { class: 'stack' }, M.button('Lock now', () => A.lockNow(true), 'main'), M.button('Change it', async () => { if (await checkOld()) turnOn(); }), M.button('Turn it off', async () => { if (await checkOld()) setPass(null); }))
        : M.button('Set a passcode', turnOn, 'main')),
      on && M.card({}, M.choice('after', 'Lock when I leave the app', [[0, 'Right away'], [1, 'After 1 minute'], [5, 'After 5 minutes']], s.lockAfter, v => A.set({ lockAfter: v }))),
      M.card({}, h('h2', {}, 'What it does'), h('ul', { class: 'bullets' }, h('li', {}, 'People who pick up your phone can\'t open the app.'), h('li', {}, 'Everything saved on this device is scrambled. Without the passcode it can\'t be read.')),
        h('h2', {}, 'What it doesn\'t do'), h('ul', { class: 'bullets' }, h('li', {}, 'It can\'t help if someone knows your passcode, or looks while the app is open.'), h('li', {}, 'A short one, like 4 numbers, can be guessed by an expert who has your device.'), h('li', {}, 'Words you saved before you set it can stay in the browser\'s own files for a while. The app can\'t see them, but an expert with your device could find them.'), h('li', {}, 'It doesn\'t lock backup files. Those have their own password.'), h('li', {}, 'Nobody can reset it. If you forget it, only a backup helps. So make a backup first.')))];
  };
  M.lockScreen = () => {
    const err = h('p', { class: 'error', role: 'alert' });
    const go = async e => { e.preventDefault(); const f = e.target, b = f.querySelector('button'); b.disabled = true; err.textContent = '';
      try { await S.unlock(f.elements.pass.value); } catch (x) { b.disabled = false; err.textContent = x.message === 'format' ? 'The lock is damaged. Only a backup can bring your data back.' : 'That is not right. Try again.'; f.elements.pass.select(); return; }
      A.unlocked(); };
    return h('div', { class: 'hello', 'data-step': 0 }, h('div', { class: 'mark', 'aria-hidden': 'true' }, M.icon('lock', 44)), h('h1', {}, 'Meander is locked'), h('form', { onsubmit: go }, M.field('Passcode', h('input', { type: 'password', name: 'pass', autocomplete: 'current-password' })), err, h('button', { class: 'btn main wide' }, 'Open')),
      M.button('I forgot it', forgot, 'quiet wide'));
  };
  const forgot = async () => { if (await M.confirm('Nobody can reset the passcode', 'Not even the maker of the app. You can delete everything here and start again. If you have a backup file, you can then open it. If you might still remember the passcode, go back and try again.', 'Delete everything here', 'danger', 'Go back')) eraseAll(); };

  // --- backup ---
  // A web page is never told if a file really arrived. So it says what should happen, asks, and only believes a Yes.
  // Gives true after Yes. copy: the text can also be copied, for when saving files does not work. doubt: what to say when the app locks before the answer.
  const give = M.giveFile = async (name, text, type, { copy, doubt } = {}) => {
    const file = new File([text], name, { type }), phone = navigator.maxTouchPoints > 0 && /iP(hone|ad|od)|Mac/.test(navigator.userAgent);
    let shares = false; try { shares = !!navigator.share && !!navigator.canShare?.({ files: [file] }); } catch { /* then not */ }
    const SAVING = `Your ${phone || /Mobi|Android/.test(navigator.userAgent) ? 'phone' : 'browser'} should be saving a file now. Did it work?`;
    // Each way gives { ok } or { error }, in words.
    const link = () => { try { const url = URL.createObjectURL(file), a = h('a', { href: url, download: name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 600000); return { ok: SAVING }; } catch (e) { console.warn(e); return { error: 'That did not work. No file was made. Please try another way.' }; } };
    const share = async () => { try { await navigator.share({ files: [file] }); return { ok: 'Did the file arrive where you wanted it?' }; } catch (e) { return e.name === 'AbortError' ? { error: 'The share menu was closed. I think no file was saved.' } : { error: 'Sharing did not work. No file was saved.', failed: true }; } };
    const main = async () => { if (!phone || !shares) return link(); const r = await share(); return r.failed ? link() : r; };
    A.doing = doubt || null; const first = await main(); if (A.locked) return false;
    const yes = await M.sheet('Is the file there?', close => {
      const say = h('p', { role: 'status', 'data-t': 'file-say' }), err = h('p', { class: 'error', role: 'alert' }), more = h('div', {}), hint = h('p', { class: 'muted' }, `Its name is ${name}. It is often in "Files" or "Downloads". I can't see it from here, so please look.`);
      const tell = r => { say.textContent = r.ok || ''; err.textContent = r.error || ''; hint.hidden = r.ok !== SAVING; }, run = way => async () => { more.replaceChildren(); tell({}); tell(await way()); }; tell(first);
      const copied = async () => { try { await navigator.clipboard.writeText(text); return { ok: 'Copied. Paste it somewhere safe, like a note or a message to yourself. Look if it is there, then tap Yes.' }; } catch {
        const t = h('textarea', { readonly: true, rows: 4, 'aria-label': 'The file as text' }, text); more.replaceChildren(t); t.focus(); t.select(); return { error: 'I could not copy it by myself. Mark all of this text and copy it.' }; } };
      return [say, err, hint, more, h('div', { class: 'stack' }, M.button('Yes, I have it', () => close(true), 'main'), M.button('Try again', run(main)),
        shares && !phone && M.button('Share it instead', run(share)), copy && M.button('Copy it as text', run(copied)), M.button('No, stop here', () => close(false), 'quiet'))];
    });
    A.doing = null; return yes === true;
  };
  const DOUBT = 'I don\'t know if your backup file arrived, because the app locked. Please look. If it is not there, make it again.';
  const made = async (ok, day) => { if (A.locked) return; if (!ok) return M.toast('No backup was written down. You can make one any time.'); if (await A.set({ lastBackup: day, backupLater: null })) { M.toast('Good. Keep it somewhere safe.'); A.emit('backup'); } };
  const locked = async () => {
    const pass = await newPass('Password for this backup', 'You need it to open the backup. Nobody can reset it, so write it down.', 8); if (!pass) return;
    const day = A.today, run = A.doing = 'The backup was not finished, because the app locked. Please make it again.'; let text;
    try { text = await busy('Locking your backup...', () => M.backup.locked(A.data, day, pass)); } catch (e) { console.warn(e); A.doing = null; return M.toast('That did not work. No backup was made. Please try again.'); }
    if (A.doing !== run) return; // locked in the meantime
    // iPhone only opens the share menu right after a tap, and locking takes a moment. So one more tap here.
    if (!await M.confirm('Your backup is ready', 'Tap Save, then pick a place, like Files.', 'Save the file')) { A.doing = null; return made(false); }
    made(await give(`meander-backup-${day}.json`, text, 'application/json', { copy: true, doubt: DOUBT }), day);
  };
  const plain = async () => { const day = A.today; if (await M.confirm('Make a file anyone can read?', 'It has everything in it, also your notes, and no password. Only do this if you keep it private.', 'Make the file')) made(await give(`meander-plain-${day}.json`, M.backup.plain(A.data, day), 'application/json', { copy: true, doubt: DOUBT }), day); };
  const table = async () => { if (await M.confirm('Make a table?', 'This opens in Numbers or Excel. Nice to print or show a doctor. Anyone can read it. It can\'t be used as a backup.', 'Make the table')) (await give(`meander-table-${A.today}.csv`, M.backup.csv(A.data, A.today), 'text/csv')) && M.toast('Good.'); };

  const restore = async e => {
    const file = e.target.files[0]; e.target.value = ''; if (file) await openBackup(() => { if (file.size > 50e6) throw new Error('notours'); return file.text(); });
  };
  const pasted = async () => { const t = await M.sheet('Open a copied backup', close => h('form', { class: 'stack', onsubmit: e => { e.preventDefault(); close(e.target.elements.text.value.trim()); } }, h('p', {}, 'Put in the whole text you copied before.'), h('textarea', { name: 'text', rows: 4, 'aria-label': 'Text of the backup', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false' }), h('button', { class: 'btn main' }, 'Open'), M.button('Cancel', () => close(), 'quiet'))); if (t) await openBackup(() => t); };
  const openBackup = async take => {
    let got;
    try {
      got = M.backup.read(await take());
      if (got.kind === 'locked') { if (!C.works()) return M.toast('Opening a locked backup needs an address that starts with https.'); got = await askPass(got.box); if (!got) return; }
    } catch (x) { return M.toast(x.message === 'newer' ? 'This file is from a newer version of the app.' : 'This is not a Meander backup, or it is damaged. Nothing was changed.'); }
    const mine = A.data.periods.length + Object.keys(A.data.days).length, { periods, days } = got.counts;
    const how = await M.sheet('Open this backup?', close => [h('p', {}, `It has ${periods} period${periods === 1 ? '' : 's'} and ${days} saved day${days === 1 ? '' : 's'}${got.made ? `, from ${D.full(got.made)}` : ''}.`), got.skipped > 0 && h('p', { class: 'ask' }, `${got.skipped} damaged part${got.skipped === 1 ? '' : 's'} will be left out.`),
      h('div', { class: 'stack' }, mine > 0 ? [M.button('Add it to what I have', () => close('add'), 'main'), M.button('Delete what I have and use this', () => close('swap'), 'danger')] : M.button('Open it', () => close('swap'), 'main'), M.button('Cancel', () => close(), 'quiet'))]);
    if (!how || (how === 'swap' && mine > 0 && !await M.confirm('Are you sure?', 'What is in the app now will be gone for good.', 'Yes, replace it', 'danger'))) return;
    const m = how === 'add' ? M.backup.merge(A.data, got.data, D.min(got.made || A.today, A.today)) : { data: got.data, keptMine: 0 };
    m.data.settings = { ...m.data.settings, welcomed: true, created: m.data.settings.created || A.today, lastBackup: D.max(m.data.settings.lastBackup || got.made || A.today, got.made && got.made <= A.today ? got.made : '') };
    try { await busy('One moment...', () => S.replace(m.data)); } catch (e) { if (e.message === 'stale') await A.reload(); return M.toast(e.message === 'stale' ? OTHER : 'That could not be saved. Nothing was changed.'); }
    if (A.locked) return; // locked from another window in the meantime. The backup is in.
    const { why } = A.data.settings.fresh || {}; A.data = m.data; A.version++; A.askChange();
    const f = A.data.settings.fresh; if (!f?.ask || f.why !== why) answered();
    A.look(); A.go('today'); A.render();
    M.toast(m.keptMine ? `Done. ${m.keptMine} period${m.keptMine === 1 ? '' : 's'} did not fit with yours and ${m.keptMine === 1 ? 'was' : 'were'} left out.` : 'Done. Everything is back.');
  };
  const askPass = box => M.sheet('This backup is locked', close => {
    const err = h('p', { class: 'error', role: 'alert' });
    return h('form', { onsubmit: async e => { e.preventDefault(); const b = e.target.querySelector('button'); b.disabled = true; err.textContent = '';
      let j; try { j = await C.unlock(e.target.elements.a.value, box); } catch { b.disabled = false; err.textContent = 'The password is wrong, or the file is damaged.'; return; }
      try { close(M.backup.check(j)); } catch { b.disabled = false; err.textContent = 'This file is not a Meander backup, or it is from a newer version.'; } } },
      M.field('Password of the backup', h('input', { type: 'password', name: 'a', autocomplete: 'off', autofocus: true })), err, h('div', { class: 'stack' }, h('button', { class: 'btn main' }, 'Open'), M.button('Cancel', () => close(), 'quiet')));
  });
  const eraseAll = async () => { M.halves.forget(); A.mine = null; try { await S.wipe(); } catch { A.seek(); return M.toast('That did not work. Please try again.'); } A.data = M.empty(); A.aside = 0; A.locked = false; M.helloReset(); M.coach.stop(); A.look(); location.hash = ''; A.show(); A.ready = true; M.toast('Everything is deleted.'); };
  const erase = M.eraseAsk = () => M.sheet('Delete everything?', close => {
    const yes = M.button('Delete everything', () => close(true), 'danger', { disabled: true });
    return [h('p', {}, 'All periods, days, notes and settings on this device will be gone for good. Backup files you made are not touched. Old words can stay in the browser\'s own files for a while, until the browser cleans up.'), A.data.settings.widget.sent && h('p', { 'data-t': 'widget-too' }, 'This does not reach your iPhone widget. To empty it, open Scriptable, tap Meander and pick "Delete what the widget knows".'), h('label', { class: 'tick' }, h('input', { type: 'checkbox', 'data-k': 'sure', onchange: e => { yes.disabled = !e.target.checked; } }), h('span', {}, 'I understand that this can\'t be undone')), h('div', { class: 'stack' }, yes, M.button('Cancel', () => close(), 'quiet'))];
  }).then(ok => ok && eraseAll());

  M.screens.backup = () => {
    const s = A.data.settings, any = A.data.periods.length + Object.keys(A.data.days).length > 0;
    return [M.head('Backup', any ? (s.lastBackup ? `Last one: ${D.full(s.lastBackup)}` : 'You have no backup yet.') : null),
      A.aside > 0 && M.card({ class: 'sign' }, h('h2', {}, 'Some parts were damaged'), h('p', {}, `${A.aside} saved ${A.aside === 1 ? 'thing' : 'things'} could not be read fully. I put a copy aside and kept the good part. If something is missing, open an older backup and pick "Add it to what I have".`)),
      s.welcomed && M.card({ 'data-at': 'locked' }, h('h2', {}, 'Make a backup'), h('p', {}, 'Everything is only on this device. A backup is a file you keep somewhere else.'), any ? (C.works() ? M.button('Make a locked backup', locked, 'main') : noCrypt()) : h('p', { class: 'muted' }, 'There is nothing to back up yet.')),
      M.card({ 'data-at': 'restore' }, h('h2', {}, 'Open a backup'), h('p', {}, 'Pick the file you saved before. You will see what is in it first.'), h('label', { class: 'btn file' }, 'Pick a file', h('input', { type: 'file', accept: '.json,application/json', id: 'restore', onchange: restore })), M.button('I copied it as text', pasted, 'quiet')),
      s.welcomed && any && M.card({}, h('h2', {}, 'Files anyone can read'), h('div', { class: 'stack' }, M.button('Table for a doctor or for me', table), M.button('Backup without a password', plain))),
      s.welcomed && M.card({}, h('h2', {}, 'Delete everything'), h('p', {}, 'Takes everything off this device.'), M.button('Delete everything', erase, 'danger'))];
  };
})(globalThis.Meander ||= {});
