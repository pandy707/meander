// Files that leave and come back: a plain one, a locked one, and a table for a spreadsheet.
(function (M) {
  'use strict';
  const D = M.dates, T = M.track;
  const B = M.backup = {
    make: (data, today) => ({ app: 'meander', kind: 'backup', v: 1, made: today, settings: { ...data.settings, half: [], got: null, gotOver: null, shared: null, widget: { ...data.settings.widget, sent: null, sentOn: null } }, // what a partner shared is theirs, and never goes into a file
      periods: data.periods, days: Object.values(data.days).sort((a, b) => (a.date < b.date ? -1 : 1)) }),
    plain: (data, today) => JSON.stringify(B.make(data, today), null, 2),
    locked: async (data, today, pass) => JSON.stringify({ app: 'meander', kind: 'locked', box: await M.crypt.lock(pass, B.make(data, today)) }),

    // Reads a file's text. Gives { kind:'locked', box } or { kind:'backup', data, skipped, counts }. Throws 'notours' or 'newer'.
    read(textIn) {
      let j; try { j = JSON.parse(textIn.replace(/^\uFEFF/, '')); } catch { throw new Error('notours'); }
      if (!j || j.app !== 'meander') throw new Error('notours');
      if (j.kind === 'locked') return { kind: 'locked', box: j.box };
      return B.check(j);
    },
    check(j) {
      if (!j || j.app !== 'meander' || j.kind !== 'backup') throw new Error('notours');
      if (j.v !== 1) throw new Error('newer');
      let skipped = 0;
      const data = M.empty(), take = (raw, clean, keep) => { const r = clean(raw); if (r.lost) skipped++; if (r.value) keep(r.value); };
      take(j.settings, M.cleanSettings, v => { data.settings = { ...v, half: [] }; });
      for (const raw of Array.isArray(j.days) ? j.days : []) take(raw, M.cleanDay, v => { if (!M.isEmptyDay(v)) data.days[v.date] = v; });
      for (const raw of Array.isArray(j.periods) ? j.periods : []) take(raw, M.cleanPeriod, v => { if (!B.clash(data.periods, v)) data.periods.push(v); else skipped++; });
      data.periods = M.sortPeriods(data.periods);
      return { kind: 'backup', data, skipped, made: D.valid(j.made) ? j.made : null, counts: { periods: data.periods.length, days: Object.keys(data.days).length } };
    },
    clash(list, p) {
      const end = x => x.end || x.start;
      return list.some(x => x.id === p.id || (p.start <= end(x) && x.start <= end(p)));
    },
    // Adds a backup to what is here. Same day in both: the one changed last wins. Clashing periods: what is here wins.
    // made: the day the backup was made. A change in it can't be newer than that. Not known: today.
    merge(mine, theirs, made = D.today()) {
      const out = { settings: { ...mine.settings }, periods: [...mine.periods], days: { ...mine.days } };
      let keptMine = 0;
      for (const d of Object.values(theirs.days)) if (!out.days[d.date] || out.days[d.date].updated < d.updated) out.days[d.date] = d;
      for (const p of theirs.periods) B.clash(out.periods, p) ? (mine.periods.some(x => x.id === p.id && x.start === p.start && x.end === p.end) || keptMine++) : out.periods.push(p);
      out.periods = M.sortPeriods(out.periods);
      // An answer about the time before a period only stays when nothing new came in between.
      const before = (list, id) => list[list.findIndex(p => p.id === id) - 1]?.start;
      out.periods = out.periods.map(p => {
        const home = mine.periods.some(m => m.id === p.id) ? mine.periods : theirs.periods;
        if (!p.gap || before(home, p.id) === before(out.periods, p.id)) return p;
        const { gap, ...rest } = p; return rest;
      });
      // A period with no last day that is no longer the newest one did end; we just don't know when.
      out.periods = out.periods.map((p, i) => (!p.end && !p.noEnd && i < out.periods.length - 1 ? { ...p, noEnd: true } : p));
      out.settings.custom = [...mine.settings.custom, ...theirs.settings.custom.filter(c => !mine.settings.custom.some(m => m.id === c.id))];
      out.settings.read = [...new Set([...mine.settings.read, ...theirs.settings.read])];
      out.settings.helps = [...new Set([...mine.settings.helps, ...theirs.settings.helps])].slice(0, 12);
      const own = r => r.kind === 'own';
      out.settings.reminders = [...mine.settings.reminders, ...theirs.settings.reminders.filter(t => !mine.settings.reminders.some(m => m.id === t.id || (!own(t) && m.kind === t.kind)))];
      if (!mine.settings.name) out.settings.name = theirs.settings.name;
      Object.assign(out.settings, B.mergeChange(mine.settings, theirs.settings, made));
      return { data: out, keptMine };
    },

    // Changes from both sides count, and the latest day wins (M.freshStart). When it is not sure if one counts, it does: then the app is quiet and asks.
    mergeChange(mine, theirs, made) {
      const known = p => mine.pauses.some(x => x.from === p.from && x.why === p.why);
      // A pause that was still on in the backup ends on the day the backup was made, unless there is no pause here at all.
      const more = theirs.pauses.filter(p => !known(p)).map(p => (p.to || !mine.pauses.length ? p : { ...p, to: D.max(p.from, made) }));
      const open = mine.pauses.some(p => !p.to), pauses = [...mine.pauses, ...more.filter(p => p.to || !open)].sort((a, b) => (a.from < b.from ? -1 : a.from > b.from ? 1 : 0));
      const out = { pauses, situation: mine.situation, fresh: mine.fresh }, a = M.freshStart(mine), b = M.freshStart(theirs), f = mine.fresh, none = mine.situation === 'none';
      if (!b) { if (none && !a) out.situation = theirs.situation; return out; }
      const from = b.from || made, floor = f && D.max(from, f.floor || from);
      if (!b.from) { // picked in the backup, day not known
        if (f && D.max(f.from, f.floor || f.from) >= made) return out; // the day here is newer than everything in the backup
        // The same kind of change could be a second one, like another loss. So the app asks for the day again.
        if (mine.situation === theirs.situation) return f ? { ...out, fresh: M.newFresh(mine, f.why, from, { ask: true }) } : out;
        if (none && !(f?.set >= made)) return { ...out, situation: theirs.situation, fresh: M.newFresh(mine, theirs.situation, from, { ask: true }) };
        if (f) return { ...out, fresh: { ...f, floor } };
        return M.changes[mine.situation] ? out : { ...out, fresh: M.newFresh(mine, 'other', from) };
      }
      const g = theirs.fresh, newer = none || (f && g && (f.set || f.from) < (g.set || g.from)); // when it was picked decides which choice stays
      if (g && newer && (!a || (a.from && b.from > a.from))) return { ...out, situation: theirs.situation, fresh: { ...g, floor: a ? D.max(a.from, g.floor || a.from) : g.floor } };
      if (f) return { ...out, fresh: { ...f, floor } };
      return { ...out, situation: none && !a ? theirs.situation : mine.situation, fresh: g }; // what is picked here stays. When it is another change, the app asks for its day
    },

    csv(data, today) {
      const cols = ['Date', 'Period day', 'Bleeding', 'Pain and body', 'Mood', 'Energy', 'Sleep', 'Skin', 'Cravings', 'Discharge', 'Note'];
      // A cell that starts like a formula gets a ' in front, so a spreadsheet can't run it.
      const cell = v => { let s = String(v ?? ''); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
      const names = (list, set) => (list || []).map(x => set[x]).join('; ');
      const dates = new Set(Object.keys(data.days));
      for (const p of data.periods) D.list(p.start, M.periods.lastDay(p, data, today)).forEach(d => dates.add(d));
      const rows = [...dates].sort().map(date => {
        const d = data.days[date] || {}, p = M.periods.on(date, data, today);
        return [date, p ? D.diff(p.start, date) + 1 : '', T.flow[d.flow], Object.entries(d.s || {}).map(([k, l]) => `${M.symptomName(k, data.settings)} (${T.level[l].toLowerCase()})`).concat((d.no || []).map(g => `${T.groups[g]}: none of these`)).join('; '),
          names(d.mood, T.mood), T.energy[d.energy], T.sleep[d.sleep], names(d.skin, T.skin), names(d.craving, T.craving), T.discharge[d.discharge], d.note];
      });
      return '\uFEFF' + [cols, ...rows].map(r => r.map(cell).join(',')).join('\r\n') + '\r\n';
    },
  };
})(globalThis.Meander ||= {});
