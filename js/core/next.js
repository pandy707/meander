// Picks the one thing to do next. Always exactly one, or 'done'.
(function (M) {
  'use strict';
  const D = M.dates, P = M.periods;
  M.nextStep = (data, today, installed) => {
    const s = data.settings, q = P.questions(data, today)[0];
    if (q) return { type: 'question', q };
    const paused = s.pauses.some(p => p.to === null);
    if (s.fresh?.ask) return { type: 'freshDay', why: s.fresh.why };
    const fresh = M.freshStart(s), used = P.cycles(data).filter(c => c.use).length, waits = fresh && used < M.needCycles; // older periods don't help then
    if (!paused && !waits && M.offerPause.includes(s.situation) && !s.tips.includes('pause-' + s.situation)) return { type: 'offerPause', why: s.situation };
    if (!s.lessons.includes('start')) return { type: 'lesson', id: 'start' };
    if (!data.periods.length && !paused && !waits) return { type: 'firstPeriod' };
    if (!data.days[today]) return { type: 'logToday' };
    const saved = Object.keys(data.days).length + data.periods.length;
    const since = s.lastBackup || s.created || today;
    if (saved >= 5 && D.diff(since, today) >= (s.lastBackup ? 30 : 7) && !(s.backupLater > today)) return { type: 'backup' };
    if (!paused && !fresh && used < M.needCycles && !s.tips.includes('no-older')) return { type: 'older' };
    const lesson = (M.lessonOrder || []).find(id => !s.lessons.includes(id));
    if (lesson && !s.tips.includes('no-lessons')) return { type: 'lesson', id: lesson };
    if (!installed && !s.tips.includes('no-install')) return { type: 'install' };
    const read = M.nextRead?.(s);
    if (read && !s.tips.includes('no-read')) return { type: 'read', id: read };
    return { type: 'done' };
  };
})(globalThis.Meander ||= {});
