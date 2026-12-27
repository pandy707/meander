// Reminders: which ones are due now, and a calendar file for real alerts.
(function (M) {
  'use strict';
  const D = M.dates;
  const NEUTRAL = 'Meander reminder';
  M.newReminder = (kind, more) => ({ id: M.newId(), kind, on: true, time: kind === 'day' ? '20:00' : '09:00', ...(kind === 'soon' ? { lead: 3 } : {}), ...more });
  const soonFrom = (r, s) => D.add(s.next.from, -r.lead);

  // Which reminders to show in the app. time is 'HH:MM' now.
  M.dueReminders = (data, s, today, time) => data.settings.reminders.filter(r => {
    if (!r.on) return false;
    if (r.kind === 'soon') return s.state === 'ready' && !M.view(s, today).onPeriod && today >= soonFrom(r, s) && today <= s.next.to && !(r.done >= soonFrom(r, s));
    if (r.done >= today || time < r.time) return false;
    return r.kind === 'day' ? !data.days[today] : r.days.includes(D.weekday(today));
  });
  M.reminderText = (r, s) => (r.kind === 'own' ? r.text : r.kind === 'day' ? 'Save how you feel today' : s?.next ? `Your period may start soon. My guess: ${D.range(s.next.from, s.next.to)}.` : 'Your period may start soon');

  // --- calendar file (RFC 5545) ---
  const esc = t => t.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
  // Lines may be 75 bytes long at most; the rest goes on the next line after a space. Never cuts a letter in half.
  const fold = line => {
    const enc = new TextEncoder(), out = []; let now = '', size = 0;
    for (const ch of line) { const n = enc.encode(ch).length; if (size + n > 75) { out.push(now); now = ' '; size = 1; } now += ch; size += n; }
    return [...out, now].join('\r\n');
  };
  const DAYS = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];
  // open: false keeps the title neutral, so a lock screen shows nothing private. Gives { text, count, left }.
  M.calendarFile = (data, s, now, open) => {
    const today = D.today(now), time = M.clock(now), lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Meander//Reminders//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH'], left = [];
    const stamp = now.toISOString().replace(/[-:]|\.\d+/g, ''), seq = Math.floor(now.getTime() / 60000) - 26000000; let count = 0;
    for (const r of data.settings.reminders.filter(x => x.on)) {
      let day = r.time > time ? today : D.add(today, 1), rule = null;
      if (r.kind === 'soon') {
        if (s.state !== 'ready') { left.push('The period reminder is not in the file, because I have no guess yet.'); continue; }
        if (soonFrom(r, s) < day) { left.push('The period reminder is not in the file, because that day is already over.'); continue; }
        day = soonFrom(r, s);
      } else if (r.kind === 'day') rule = 'FREQ=DAILY';
      else { while (!r.days.includes(D.weekday(day))) day = D.add(day, 1); rule = r.days.length === 7 ? 'FREQ=DAILY' : 'FREQ=WEEKLY;BYDAY=' + r.days.map(d => DAYS[d]).join(','); }
      const title = esc(open ? (r.kind === 'soon' ? 'Your period may start soon' : M.reminderText(r)) : NEUTRAL);
      // The time has no time zone on purpose: 9 in the morning stays 9 in the morning, also on a trip.
      lines.push('BEGIN:VEVENT', `UID:${r.id}@meander`, `SEQUENCE:${Math.max(0, seq)}`, `DTSTAMP:${stamp}`, `DTSTART:${day.replace(/-/g, '')}T${r.time.replace(':', '')}00`, 'DURATION:PT5M', ...(rule ? ['RRULE:' + rule] : []),
        `SUMMARY:${title}`, 'CLASS:PRIVATE', 'TRANSP:TRANSPARENT', 'BEGIN:VALARM', 'ACTION:DISPLAY', 'TRIGGER:PT0S', `DESCRIPTION:${title}`, 'END:VALARM', 'END:VEVENT');
      count++;
    }
    lines.push('END:VCALENDAR');
    return { text: lines.map(fold).join('\r\n') + '\r\n', count, left };
  };
  M.clock = now => `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
})(globalThis.Meander ||= {});
