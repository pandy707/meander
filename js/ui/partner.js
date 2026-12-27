// The partner side: its own calm screens. They work without any share, and show only what is in the share.
(function (M) {
  'use strict';
  const D = M.dates, h = M.h, A = M.app, list = (items, cls = 'bullets') => h('ul', { class: cls }, items.map(x => h('li', {}, x)));
  M.isPartner = () => A.data.settings.role === 'partner';
  const live = () => { const g = A.data.settings.got; return g && g.u >= A.today ? g : null; };
  // A share that has run out is deleted from this phone.
  A.tidy = () => { const g = A.data.settings.got; if (g && g.u < A.today) A.set({ got: null, gotOver: g.u }, true); };

  // Everything a share shows. The owner's preview uses the very same function.
  M.partnerCards = r => {
    const who = r.n || 'your partner', part = r.w && M.partnerParts[r.w], feels = Object.entries(r.f || {}), moods = feels.some(([k]) => M.track.mood[k]);
    return [
      h('p', { class: 'stamp' }, h('b', {}, `From ${who}, ${D.fmt(r.m)}.`), ' This was true on that day. It may be different now, so ask. ', `It runs out after ${D.fmt(r.u)}.`),
      r.a && M.card({ class: 'remind', 'data-t': 'asks' }, h('p', { class: 'eyebrow' }, r.a.length > 1 ? 'What they asked for' : 'They asked for'), r.a.map(x => h('p', { class: 'say' }, M.shareLine(x)))),
      part && M.card({ 'data-t': 'part' }, h('p', { class: 'eyebrow' }, r.m === A.today ? 'What is happening' : `What was happening on ${D.fmt(r.m)}`), h('h2', {}, part.title), r.d && h('p', {}, `It was day ${r.d}.`), h('p', {}, part.what), h('h3', {}, 'What it can be like'), list(part.may), h('h3', {}, 'What may help'), list(part.help)),
      r.x && M.card({ 'data-t': 'next' }, h('h2', {}, 'Next period'), h('p', {}, `It may start between ${D.fmt(r.x[0])} and ${D.fmt(r.x[1])}. ${M.guessWord}.`)),
      feels.length > 0 && M.card({ 'data-t': 'feel' }, h('h2', {}, 'What they told you about that day'), h('ul', { class: 'found' }, feels.map(([k, l]) => h('li', {}, h('b', {}, M.shareFeel[k] + (l > 1 ? ` (${M.track.level[l].toLowerCase()})` : '')), h('p', {}, M.partnerTips[k])))), moods && h('p', { class: 'muted' }, 'Feelings are real, whatever the day is. The app doesn\'t know the reason. Ask, and listen.')),
      r.h && M.card({ 'data-t': 'helps' }, h('h2', {}, 'What helps them'), list(r.h.map(M.shareLine))),
    ];
  };
  const general = () => { const g = M.partnerParts.general; return M.card({ 'data-t': 'general' }, h('h2', {}, g.title), h('p', {}, g.what), list(g.may), h('h3', {}, 'What may help'), list(g.help)); };

  M.screens.partner = () => {
    const r = live(), s = A.data.settings, top = M.isPartner() ? h('header', { class: 'top' }, h('p', { class: 'muted' }, D.long(A.today)), h('h1', {}, 'For partners')) : M.head('For partners', 'What a partner sees in this app');
    const idea = M.partnerIdeas[0].list; // changes with the day, so there is something new without asking for anything
    return [top,
      h('div', { class: 'group', 'data-at': 'now' }, r ? M.partnerCards(r) : [M.card({ 'data-t': 'noshare' }, h('h2', {}, s.gotOver ? 'The last share has run out' : 'No share yet'), h('p', {}, s.gotOver ? `It ended after ${D.fmt(s.gotOver)}, and it is gone from this phone. Below is help that fits any day.` : 'If your partner wants to, they can share a few things with you. Until then, here is help that fits any day.')), general()]),
      M.card({ class: 'next', 'data-t': 'idea' }, h('p', { class: 'eyebrow' }, 'A small idea for today'), h('p', { class: 'say' }, idea[((D.diff('2026-01-01', A.today) % idea.length) + idea.length) % idea.length]), M.button('More ideas', () => A.go('ideas'))),
      M.card({ 'data-at': 'take' }, h('h2', {}, r ? 'Got a new one?' : 'Take in a share'), h('p', {}, 'Your partner makes it in their app. It is their choice, each time.'), M.button('Take in a share', () => A.go('take'), r ? '' : 'main'), r && M.button('Delete this share', async () => { if (await M.confirm('Delete this share?', 'It will be gone from this phone.', 'Delete it', 'danger')) { A.set({ got: null, gotOver: null }); M.toast('Deleted.'); } }, 'quiet')),
      h('p', { class: 'fine' }, 'General information, not medical advice.')];
  };
  M.screens.ideas = () => [M.isPartner() ? h('header', { class: 'top' }, h('h1', {}, 'Ideas'), h('p', { class: 'muted' }, 'Pick one. Small is fine.')) : M.head('Ideas for partners'),
    h('div', { class: 'group', 'data-at': 'ideas' }, M.partnerIdeas.map(x => M.card({}, h('h2', {}, x.title), list(x.list, x.good ? 'dodo yes' : x.bad ? 'dodo no' : 'bullets')))), h('p', { class: 'fine' }, 'Everybody is different. The best idea is the one they told you.')];
  M.screens.plearn = () => {
    const read = A.data.settings.read, own = M.isPartner();
    return [own ? h('header', { class: 'top' }, h('h1', {}, 'Learn'), h('p', { class: 'muted' }, 'Short lessons for partners. They work without internet.')) : M.head('Lessons for partners'),
      M.card({ class: 'flat', 'data-at': 'plessons' }, M.partnerOrder.map(id => { const ok = read.includes(id); return M.link(M.partnerLessons[id].title, ok ? 'Read' : null, () => A.go('lesson', id), { 'data-read': id, class: 'row' + (ok ? ' ok' : '') }); })),
      own && M.card({ class: 'flat' }, h('h2', {}, 'Help'), M.link('Show me around', 'A short tour. 1 minute.', () => M.coach.start('partner'), { 'data-lesson': 'partner' }), M.help.filter(x => x.p).map(x => M.link(x.q, null, () => A.go('help', x.id), { 'data-help': x.id })))];
  };
  M.screens.pmore = () => [h('header', { class: 'top' }, h('h1', {}, 'More')),
    M.card({ class: 'flat' }, M.link('How it looks', 'Text size, light or dark', () => A.go('look')), M.link('Passcode', M.store.hasKey() ? 'On' : 'Off', () => A.go('lock')), M.link('Put it on your Home Screen', null, () => A.go('help', 'install'))),
    M.card({}, h('h2', {}, 'Do you have a cycle too?'), h('p', {}, 'You can use this app for yourself. What was shared with you stays, under More.'), M.button('Use it for my own cycle', () => { A.set({ role: 'me', welcomed: A.data.periods.length > 0 }, true); M.helloReset(); A.go('today'); A.render(); })),
    M.card({}, h('h2', {}, 'Delete everything'), h('p', {}, 'Takes everything off this phone.'), M.button('Delete everything', M.eraseAsk, 'danger'))];

  // --- taking a share in ---
  let cam = null;
  const stop = () => { cam?.getTracks().forEach(t => t.stop()); cam = null; }; M.onLock.push(stop);
  document.addEventListener('visibilitychange', () => { if (document.hidden && cam) { stop(); if (A.route.name === 'take' && !A.locked) A.render(); } });
  const WRONG = { none: 'I can\'t find a Meander share in this.', newer: 'This share is from a newer version of the app. Update this app first.', broken: 'This share is not complete. Copy the whole text, or make a new one.' };
  const accept = async (text, typed) => {
    const { share: r, error } = M.readShare(text); if (error) { M.toast(WRONG[error]); return false; }
    if (r.u < A.today) { M.toast(`This share ran out after ${D.fmt(r.u)}. Ask for a new one, if they want to.`); return true; }
    const old = live(), older = old && r.m < old.m;
    if (await M.confirm(older ? 'This one is older' : 'Take this in?', `From ${r.n || 'your partner'}, made on ${D.fmt(r.m)}. ${older ? 'The one you have now is newer.' : old ? 'It replaces the one you have now.' : `It runs out after ${D.fmt(r.u)}.`}`, 'Take it in')) { const save = () => A.set({ got: r, gotOver: null }, true); if (await (typed ? A.use(save) : save())) { A.go('partner'); M.toast('Done.'); } }
    return true;
  };
  const pixels = (src, w, hh) => { const k = Math.min(1, 1000 / Math.max(w, hh)), c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(hh * k); const x = c.getContext('2d', { willReadFrequently: true }); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(src, 0, 0, c.width, c.height); return x.getImageData(0, 0, c.width, c.height); };
  const scan = async () => {
    const visit = A.visit, video = h('video', { muted: true, playsinline: true, class: 'cam', 'aria-label': 'Camera picture' }); video.muted = true; let mine;
    try { mine = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 960 } } }); } catch { return M.toast('I can\'t use the camera. Use a photo or the text instead.'); }
    if (visit !== A.visit || A.locked) return mine.getTracks().forEach(t => t.stop());
    stop(); cam = mine; video.srcObject = cam; document.getElementById('cam').replaceChildren(video, h('p', { role: 'status' }, 'Hold the code in the middle. Not too close.'), M.button('Stop the camera', () => { stop(); A.render(); }, 'quiet')); await video.play().catch(() => {});
    while (cam === mine) {
      if (visit !== A.visit || A.locked || !video.isConnected) return stop();
      const text = video.videoWidth ? M.readQr(pixels(video, video.videoWidth, video.videoHeight)) : null;
      if (text) { stop(); A.render(); await accept(text); return; }
      await new Promise(r => setTimeout(r, 150));
    }
  };
  const photo = async e => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return; const url = URL.createObjectURL(f), img = new Image();
    try { img.src = url; await img.decode(); const text = M.readQr(pixels(img, img.naturalWidth, img.naturalHeight)); text ? await accept(text) : M.toast('I can\'t see a code in this picture. Try again, closer and with more light.'); } catch { M.toast('I can\'t open this picture.'); } finally { URL.revokeObjectURL(url); }
  };
  M.screens.take = () => {
    const go = async e => { e.preventDefault(); const f = e.target.elements.text; if (!f.value.trim()) { f.focus(); return M.toast('Put the text in first.'); } await accept(f.value, true); };
    return [M.head('Take in a share'),
      M.card({ 'data-at': 'scan' }, h('h2', {}, 'From their screen'), h('p', {}, 'They open the code in their app. You scan it here.'), h('div', { id: 'cam', class: 'stack' }, navigator.mediaDevices?.getUserMedia ? M.button('Scan with the camera', scan, 'main') : h('p', { class: 'muted' }, 'The camera can\'t be used here. Pick a photo of the code instead.')),
        h('label', { class: 'btn file' }, 'Pick a photo of the code', h('input', { type: 'file', accept: 'image/*', id: 'photo', onchange: photo })),
        h('p', { class: 'ask' }, 'Please don\'t use the normal Camera app. It may offer to search the web for what is in the code.')),
      M.card({}, h('h2', {}, 'From a message'), h('p', {}, 'Copy the whole message and put it here.'), h('form', { class: 'stack', onsubmit: go }, h('textarea', { name: 'text', 'data-half': 'text', rows: 3, 'aria-label': 'Text of the share', placeholder: 'MEANDER1...', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', 'data-k': 'paste' }), h('button', { class: 'btn' }, 'Use this text')))];
  };
})(globalThis.Meander ||= {});
