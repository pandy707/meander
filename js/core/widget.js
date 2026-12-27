// The iPhone widget. A web app can't make one, so a small script for the free app Scriptable does it.
// The person copies a short text from here to there. Nothing goes over the internet, and nothing is ever put in a web address.
// The text holds only the dates needed for what was switched on. Off means it is not in the text.
(function (M) {
  'use strict';
  const D = M.dates, NAME = M.widgetName = 'Meander';
  M.widgetShows = {
    day: ['Which day of my cycle', 'Needs the first day of your last period'], next: ['When my next period may start', 'Needs the first and last day of the guess'],
    period: ['If I am on my period', 'Needs the first and last day of your last period'], phase: ['The part of my cycle', 'Needs both, and the days around ovulation if there is a guess'], line: ['A kind line for the day', 'Needs no dates'],
  };
  M.widgetColors = { plum: 'Plum', river: 'River', rose: 'Rose', sage: 'Sage', sand: 'Sand' };
  M.widgetLooks = { auto: 'Like the phone', light: 'Always light', dark: 'Always dark' };
  M.widgetEmpty = () => ({ show: [], open: false, lock: false, color: 'plum', look: 'auto', river: true, sent: null, sentOn: null });
  M.cleanWidget = raw => {
    const w = M.widgetEmpty(); if (!raw || typeof raw !== 'object') return w;
    if (Array.isArray(raw.show)) w.show = Object.keys(M.widgetShows).filter(k => raw.show.includes(k));
    for (const k of ['open', 'lock', 'river']) if (typeof raw[k] === 'boolean') w[k] = raw[k];
    if (Object.hasOwn(M.widgetColors, raw.color)) w.color = raw.color; if (Object.hasOwn(M.widgetLooks, raw.look)) w.look = raw.look;
    if (typeof raw.sent === 'string' && raw.sent.length < 600 && D.valid(raw.sentOn)) { w.sent = raw.sent; w.sentOn = raw.sentOn; }
    return w;
  };

  // A period that is still going counts on in the widget until the day the app itself would ask "did it end?".
  const stillUntil = (data, today) => { const last = M.periods.latest(data); let d = today; for (let i = 0; i < 20 && !M.periods.askOpen(last, D.add(d, 1)); i++) d = D.add(d, 1); return d; };

  // Keys: v version, m made on, k what shows, a first day of the last period, z its last day (and if it is still going), n the guess, e days around ovulation,
  // o open words, l may show on the Lock Screen, c color, t look, r river picture.
  M.widgetData = (data, today) => {
    const w = data.settings.widget, s = M.summary(data, today), on = k => w.show.includes(k), r = { v: 1, m: today, k: Object.keys(M.widgetShows).filter(on) };
    if (s.start && s.start <= today && s.state !== 'paused' && !s.fresh?.quiet) { // paused, or like when pregnant: no dates at all
      if (on('day') || on('period') || on('phase')) r.a = s.start;
      if (on('period') || on('phase')) r.z = [s.open ? stillUntil(data, today) : s.lastDay, s.open ? 1 : 0];
      if (s.state === 'ready' && (on('next') || on('phase'))) r.n = [s.next.from, s.next.to];
      if (on('phase') && s.state === 'ready' && s.egg) r.e = [s.egg.from, s.egg.to, s.egg.clear ? 1 : 0];
    }
    return { ...r, ...(w.open && { o: 1 }), ...(w.lock && { l: 1 }), c: w.color, t: w.look, ...(w.river && { r: 1 }) };
  };
  const check = t => { let x = 0x811c9dc5; for (let i = 0; i < t.length; i++) x = Math.imul(x ^ t.charCodeAt(i), 0x01000193) >>> 0; return x.toString(36); };
  // Only plain letters and numbers are ever in it, so btoa is enough.
  M.widgetText = r => { const b = btoa(JSON.stringify(r)); return `MEANDERW1.${b}.${check(b)}`; };
  const key = r => JSON.stringify({ ...r, m: r.n && r.m > r.n[1] ? 1 : 0 }); // when the guess has just run out, the widget needs a new text too
  M.widgetSent = r => key(r);
  // Is what the widget has no longer true? Only asked when it was filled once.
  M.widgetOld = (data, today) => { const w = data.settings.widget; return !!w.sent && w.sent !== key(M.widgetData(data, today)); };

  // ---- From here on: also inside the script. These functions must not use anything from outside themselves. ----
  M.widgetRead = function readText(text) {
    const m = /MEANDERW(\d+)\.([A-Za-z0-9+/=]+)\.([0-9a-z]+)/.exec(String(text || '').slice(0, 5000)); if (!m) return { error: 'none' };
    if (m[1] !== '1') return { error: 'newer' };
    let x = 0x811c9dc5; for (let i = 0; i < m[2].length; i++) x = Math.imul(x ^ m[2].charCodeAt(i), 0x01000193) >>> 0;
    if (x.toString(36) !== m[3]) return { error: 'broken' };
    // Own base64 reader: Scriptable has no atob.
    const abc = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'; let bits = 0, n = 0, out = '';
    for (const c of m[2].replace(/=+$/, '')) { bits = (bits << 6) | abc.indexOf(c); n += 6; if (n >= 8) { n -= 8; out += String.fromCharCode((bits >> n) & 255); bits &= (1 << n) - 1; } }
    try {
      const r = JSON.parse(out), day = d => typeof d === 'string' && /^\d{4}-\d\d-\d\d$/.test(d) && !isNaN(Date.parse(d)), good = { v: 1, m: r.m, k: Array.isArray(r.k) ? r.k.filter(k => ['day', 'next', 'period', 'phase', 'line'].includes(k)) : [] };
      if (r.v !== 1 || !day(r.m)) return { error: 'broken' };
      if (day(r.a)) good.a = r.a; for (const k of ['z', 'n', 'e']) if (Array.isArray(r[k]) && day(r[k][0]) && (k === 'z' || day(r[k][1]))) good[k] = r[k].slice(0, 3);
      for (const k of ['o', 'l', 'r']) if (r[k] === 1) good[k] = 1; for (const k of ['c', 't']) if (typeof r[k] === 'string') good[k] = r[k].slice(0, 10);
      return { data: good };
    } catch { return { error: 'broken' }; }
  };

  // What the widget says on a day. It counts the days itself, so it stays right between two updates.
  // lock: is it a Lock Screen widget? Then nothing shows unless that was switched on too.
  M.widgetModel = function model(s, today, lock) {
    const num = d => Math.round(Date.parse(d + 'T00:00:00Z') / 864e5), diff = (a, b) => num(b) - num(a), days = n => n + (n === 1 ? ' day' : ' days');
    const out = { title: 'Meander', big: 'Meander', label: '', lines: [], age: '', short: '', dots: [], plain: true, note: '' };
    const wave = i => ({ x: (i + 0.5) / 24, y: 0.5 + 0.3 * Math.sin((i + 0.5) / 24 * Math.PI * 3), c: 'water' });
    for (let i = 0; i < 24; i++) out.dots.push(wave(i));
    if (!s) { out.lines = ['Tap to set up']; return out; }
    const old = diff(s.m, today);
    out.age = old < 0 ? 'Please check the date' : old === 0 ? 'Updated today' : old === 1 ? 'Updated yesterday' : 'Updated ' + days(old) + ' ago'; out.short = old < 0 ? '?' : old + 'd old';
    if (lock && !s.l) { out.age = out.short = ''; return out; }
    if (old < 0) return out;
    if (old > 45) { out.lines = ['Too old to trust', 'Please update it']; return out; }
    const on = k => s.k.includes(k), open = !!s.o, day = s.a && diff(s.a, today) >= 0 ? diff(s.a, today) + 1 : 0, bleeding = !!(s.a && s.z && day && today <= s.z[0]), over = !!s.n && today > s.n[1];
    const next = !s.n ? 'No guess yet' : over ? (open ? 'Later than the guess' : 'No news yet') : today >= s.n[0] ? (open ? 'Period may start any day now' : 'Guess: any day now') : (open ? 'Period may start in ' : 'Guess: in ') + diff(today, s.n[0]) + ' to ' + days(diff(today, s.n[1]));
    if (on('period') && bleeding) { out.big = 'Day ' + day; out.label = open ? 'Period' : 'Slow days'; }
    else if (on('day') && day) { out.big = 'Day ' + day; out.label = open ? 'Cycle' : ''; }
    else if (on('next') && s.n && !over) { out.big = today >= s.n[0] ? 'Any day' : diff(today, s.n[0]) + '-' + diff(today, s.n[1]); out.label = today >= s.n[0] ? (open ? 'Next period' : 'Next') : (open ? 'Days to next period' : 'Days to go'); }
    if (over && s.m <= s.n[1]) { out.big = 'Please update'; out.label = ''; out.plain = true; out.lines = [open ? 'The guess is over' : 'It has old dates']; return out; } // the period may have come since: no day number then
    if (on('next') && !(out.label && /^(Next|Days)/.test(out.label))) out.lines.push(next);
    if (on('period') && !bleeding && !on('day') && s.a) out.lines.push(open ? 'No period right now' : 'All quiet');
    let part = '';
    if (on('phase') && s.a) {
      part = bleeding ? 'period' : !s.e || over ? '' : today < s.e[0] ? 'before' : today > s.e[1] ? 'after' : s.e[2] ? 'around' : '';
      out.lines.push(({ period: open ? 'During the period' : 'Slow days', before: open ? 'After the period' : 'First part', around: open ? 'Maybe around ovulation' : 'Middle part', after: open ? 'Before the next period' : 'Last part' })[part] || (open ? 'Part of the cycle: can\'t tell' : 'Part: can\'t tell'));
    }
    if (on('line')) {
      const kind = { period: ['Slow is fine today.', 'Something warm can feel good.', 'Rest counts too.'], after: ['Be easy on yourself.', 'Pack what you may need.', 'A quiet evening is allowed.'] }[part] || ['Drink a glass of water.', 'One small nice thing today.', 'A short walk, if you like.', 'Be kind to yourself.', 'Take one deep breath.'];
      out.lines.push(kind[num(today) % kind.length]);
    }
    if (on('next') && s.n && !over) out.note = 'A guess, not a promise'; // the words of the app (M.guessWord). Shown where there is room
    if (!s.k.length) out.lines = ['Pick in the app what shows here'];
    out.plain = out.big === 'Meander';
    // The river. Without the cycle day it is only a picture and tells nothing.
    if (on('day') && day) {
      const end = Math.max(s.n && on('next') ? diff(s.a, s.n[1]) + 2 : 0, day + 8), at = d => Math.min(23, Math.floor((d - 0.5) / end * 24)), here = at(day);
      out.dots.forEach((d, i) => { const n = Math.floor(i / 24 * end) + 1; if (i <= here) d.c = 'gone'; if (open && on('period') && s.z && i <= at(Math.max(1, diff(s.a, s.z[0]) + 1)) && i <= here) d.c = 'blood'; if (on('next') && s.n && !over && n > diff(s.a, s.n[0]) && n <= diff(s.a, s.n[1]) + 1 && i > here) d.c = 'maybe'; if (i === here) d.here = true; });
    }
    return out;
  };

  // light then dark: background, second background, words, quiet words, accent.
  M.widgetPaint = function paint(name) {
    const all = { plum: ['#f8f0f7', '#eddcec', '#3a1f42', '#6a5173', '#8a3a6e', '#2a1a33', '#3b2347', '#f6ecf8', '#c9b5d1', '#efb2d2'], river: ['#eef7f7', '#d5e9ea', '#17383b', '#3f6165', '#23666b', '#122a2e', '#1d3f44', '#e9f6f6', '#a9cccf', '#8fd6da'],
      rose: ['#fdf0f3', '#f8dbe3', '#4a1c2b', '#7b4a59', '#a8325a', '#331620', '#4c2130', '#fdeaef', '#dcb0bd', '#ff9dbb'], sage: ['#f1f6ef', '#dde9d8', '#22361f', '#4c6148', '#3f6b38', '#1a2618', '#2a3d27', '#edf5ea', '#b3c8ae', '#a5d69b'],
      sand: ['#fbf5ec', '#f1e3cd', '#40301a', '#6e5a3e', '#8a5a1c', '#2a2115', '#40331f', '#f9f0e0', '#d2bd9b', '#f0c37f'] };
    return Array.isArray(all[name]) ? all[name] : all.plum;
  };
  // These have to be seen on light and on dark: a picture in a widget can't change its colors by itself.
  M.widgetDots = function dots() { return { water: '#8fb4b8', gone: '#4f8a90', blood: '#cf4f76', maybe: '#e08aa5' }; };

  // The script itself. Uses only what the Scriptable docs list (address in CLAUDE-PROGRESS.md).
  M.widgetRun = async function run(readText, model, paint, dots) {
    const files = FileManager.local(), place = files.joinPath(files.libraryDirectory(), 'meander-widget.txt');
    const two = n => String(n).padStart(2, '0'), now = new Date(), today = now.getFullYear() + '-' + two(now.getMonth() + 1) + '-' + two(now.getDate());
    const load = () => { try { return files.fileExists(place) ? readText(files.readString(place)).data || null : null; } catch (e) { return null; } };
    const build = (family, saved) => {
      const lock = /^accessory/.test(family), m = model(saved, today, lock), w = new ListWidget();
      const wish = String(args.widgetParameter || '').trim().toLowerCase(), p = paint(['plum', 'river', 'rose', 'sage', 'sand'].includes(wish) ? wish : saved ? saved.c : 'plum'), look = saved ? saved.t : 'auto';
      const color = i => { const l = new Color(p[i]), d = new Color(p[i + 5]); return look === 'light' ? l : look === 'dark' ? d : Color.dynamic(l, d); };
      const text = (to, words, font, c, lines) => { const t = to.addText(words); t.font = font; if (!lock) t.textColor = c; t.lineLimit = lines || 1; t.minimumScaleFactor = 0.6; return t; };
      const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 1); w.refreshAfterDate = new Date(Math.min(midnight.getTime(), now.getTime() + 18e5)); // not before: the iPhone decides when
      w.url = URLScheme.forRunningScript();
      if (lock) {
        if (family === 'accessoryInline') { text(w, [m.label ? m.label + ': ' + m.big : m.big, m.lines[0], m.short].filter(Boolean).join(' · '), Font.body()); return w; }
        w.addAccessoryWidgetBackground = family === 'accessoryCircular';
        if (family === 'accessoryCircular') { const a = text(w, m.plain ? '~' : m.big.replace('Day ', ''), Font.boldSystemFont(m.plain ? 26 : 22)); a.centerAlignText(); if (m.short) text(w, m.short, Font.systemFont(10)).centerAlignText(); return w; }
        text(w, m.label ? m.label + ': ' + m.big : m.big, Font.boldSystemFont(16)); if (m.lines[0]) text(w, m.lines[0], Font.systemFont(12), null, 1); if (m.age) text(w, m.age, Font.systemFont(11));
        return w;
      }
      const g = new LinearGradient(); g.colors = [color(0), color(1)]; g.locations = [0, 1]; w.backgroundGradient = g; w.setPadding(14, 16, 12, 16);
      const picture = (to, width, height) => {
        if (!saved || !saved.r) return; const c = new DrawContext(), z = dots(), r = Math.min(height / 9, width / 58) * 1.0; c.size = new Size(width, height); c.opaque = false; c.respectScreenScale = true;
        for (const d of m.dots) { const x = d.x * width, y = d.y * height, k = d.here ? r * 2.1 : r * 1.25; c.setFillColor(new Color(z[d.c])); c.fillEllipse(new Rect(x - k, y - k, k * 2, k * 2)); if (d.here) { c.setFillColor(new Color('#ffffff')); c.fillEllipse(new Rect(x - k * 0.5, y - k * 0.5, k, k)); } }
        to.addImage(c.getImage()).imageSize = new Size(width, height);
      };
      const small = family === 'small', large = /arge/.test(family), words = (to, max) => {
        if (m.label) text(to, m.label, Font.mediumSystemFont(13), color(4)); text(to, m.big, Font.boldRoundedSystemFont(large ? 46 : m.plain ? 24 : small && m.lines.length > 1 ? 28 : 34), color(2));
        for (const l of m.lines.slice(0, max)) { to.addSpacer(3); text(to, l, Font.systemFont(large ? 17 : 13), color(2), 2); }
      };
      if (small) { words(w, 2); w.addSpacer(); if (m.lines.length < 2) { picture(w, 112, 28); w.addSpacer(4); } }
      else if (!large) { const row = w.addStack(), left = row.addStack(); left.layoutVertically(); words(left, 3); row.addSpacer(); if (m.lines.length < 3) picture(row, 116, 64); w.addSpacer(); }
      else { words(w, 4); w.addSpacer(); picture(w, 270, 104); w.addSpacer(); }
      if (m.age) text(w, m.age + (m.note && !small ? '. ' + m.note : ''), Font.systemFont(11), color(3));
      return w;
    };
    if (config.runsInWidget) { Script.setWidget(build(config.widgetFamily || 'small', load())); Script.complete(); return; }

    // Opened in Scriptable. The clipboard is only read when the person asked for that: here, or with the button in Meander (?take=1).
    const say = async (title, message, actions, danger) => { const a = new Alert(); a.title = title; a.message = message; for (const x of actions || []) if (x === danger) a.addDestructiveAction(x); else a.addAction(x); a.addCancelAction(actions ? 'Close' : 'OK'); return a.presentAlert(); };
    const take = async () => {
      const copied = Pasteboard.paste() || '', got = readText(copied);
      if (got.data) {
        files.writeString(place, copied.match(/MEANDERW\d+\.[A-Za-z0-9+/=]+\.[0-9a-z]+/)[0]); Pasteboard.copy(''); Script.setWidget(build('small', got.data));
        await say('Your widget is updated', 'The iPhone can take a few minutes to show it. The copied text is gone from the clipboard.'); await build('medium', got.data).presentMedium();
      } else await say(got.error === 'newer' ? 'This script is too old' : got.error === 'broken' ? 'The text is not complete' : 'No text found', got.error === 'newer' ? 'Copy the new script from Meander and put it here.' : 'Go to Meander, More, iPhone widget, and tap "Update my widget". Then come back.');
    };
    if (args.queryParameters && args.queryParameters.take === '1') { await take(); return Script.complete(); }
    const have = load();
    if (!have) { if (await say('Nothing here yet', 'In Meander, go to More, then iPhone widget, and tap "Update my widget". Did you do that?', ['Yes, use the copied text']) === 0) await take(); return Script.complete(); }
    const wipe = 'Delete what the widget knows', pick = await say('Meander widget', model(have, today, false).age, ['Use the copied text', 'Show small', 'Show medium', 'Show large', wipe], wipe);
    if (pick === 0) await take(); if (pick === 1) await build('small', have).presentSmall(); if (pick === 2) await build('medium', have).presentMedium(); if (pick === 3) await build('large', have).presentLarge();
    if (pick === 4) { files.remove(place); Script.setWidget(build('small', null)); await say('Deleted', 'The widget knows nothing now. The iPhone can take a few minutes to show it.'); }
    Script.complete();
  };
  M.widgetScript = () => `// ${NAME} widget, version 1. For the free app Scriptable (scriptable.app).
// It only reads the short text you copy over from Meander. It never uses the internet.
// Keep the name of this script: ${NAME}
const readText = ${M.widgetRead};
const model = ${M.widgetModel};
const paint = ${M.widgetPaint};
const dots = ${M.widgetDots};
await (${M.widgetRun})(readText, model, paint, dots);
`;
})(globalThis.Meander ||= {});
