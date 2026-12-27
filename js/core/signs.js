// Calm "good to talk to a doctor" notes, from the NHS and MedlinePlus pages listed in README.md. Never a diagnosis.
(function (M) {
  'use strict';
  const D = M.dates, P = M.periods;
  // Where each note comes from (read on 26 December 2026).
  const SRC = {
    heavy: 'NHS, Heavy periods', // nhs.uk/conditions/heavy-periods
    missed: 'NHS, Missed or late periods', // nhs.uk/conditions/stopped-or-missed-periods
    irregular: 'NHS, Irregular periods', // nhs.uk/conditions/irregular-periods
    pain: 'NHS, Period pain', // nhs.uk/conditions/period-pain
    periods: 'NHS, Periods', // nhs.uk/conditions/periods
    pms: 'NHS, PMS', // nhs.uk/conditions/pre-menstrual-syndrome
  };
  M.signs = (data, today) => {
    const out = [], last = P.latest(data), s = data.settings;
    if (!last || s.pauses.some(p => p.to === null)) return out;
    const lastDay = P.lastDay(last, data, today), len = D.diff(last.start, lastDay) + 1;
    if (len > 7 && D.diff(lastDay, today) <= 14) out.push({ id: 'long-' + last.start, src: SRC.heavy, text: `This period has ${lastDay === today ? 'been going for' : 'lasted'} ${len} days. When a period lasts longer than a week, it is good to talk to a doctor.` });
    // After a change like a stop, the days count from then. While periods are known to stay away, like when pregnant, nothing is said.
    const fresh = M.freshStart(s), moved = fresh?.from > last.start, quiet = D.diff(moved ? fresh.from : last.start, today);
    const away = ['hormones', 'changed', 'pregnant', 'birth', 'after', 'breastfeeding'].some(x => x === s.situation || (moved && x === fresh.why)) || (fresh && !fresh.from);
    if (quiet >= 90 && !away && moved) out.push({ id: 'quiet-' + fresh.from, src: SRC.missed, text: `No period is saved since ${D.full(fresh.from)}. That is ${quiet} days. If you really had none for about three months, it is good to talk to a doctor. If you could be pregnant, a test can tell you.` });
    else if (quiet >= 90 && !away && !s.pauses.some(p => p.to >= last.start)) out.push({ id: 'quiet-' + last.start, src: SRC.missed, text: `It has been ${quiet} days since the last period you saved. If you really had none for about three months, it is good to talk to a doctor. If you could be pregnant, a test can tell you.` });
    const used = P.cycles(data).filter(c => c.use).slice(-6), odd = used.filter(c => c.days < 21 || c.days > 35);
    if (odd.length >= 3) out.push({ id: 'outside', calm: true, src: SRC.irregular, text: `${odd.length} of your last ${used.length} cycles were shorter than 21 or longer than 35 days. That can be how your body works. If it is new for you, or you never talked about it, a doctor can help you find out why.` });
    // Strong pain during a period, in at least 3 of the last 6 periods.
    const lately = data.periods.slice(-6), hurts = lately.filter(p => D.list(p.start, P.lastDay(p, data, today)).some(d => Object.keys(M.track.pain).some(k => data.days[d]?.s?.[k] === 3)));
    if (hurts.length >= 3) out.push({ id: 'pain-' + today.slice(0, 4), calm: true, src: SRC.pain, text: `You noted strong pain in ${hurts.length} of your last ${lately.length} periods. If pain stops you from doing normal things, it is worth asking a doctor. If it is worse than usual and painkillers don't help, ask for help the same day.` });
    // Bleeding the person said was not a period, in at least 2 different cycles of the last 6.
    const from = lately[0].start, spots = new Set(Object.values(data.days).filter(d => d.bleed === 'between' && d.date >= from).map(d => data.periods.filter(p => p.start <= d.date).length));
    if (spots.size >= 2) out.push({ id: 'between-' + today.slice(0, 4), calm: true, src: SRC.periods, text: `You saved bleeding between periods in ${spots.size} different cycles. It is worth asking a doctor about that.` });
    return out;
  };
  // A gentle line under a pattern with low or anxious mood before a period.
  M.moodNote = f => (f.kind === 'timing' && f.when === 'before' && ['mood:sad', 'mood:anxious', 'mood:irritable', 'mood:swings'].includes(f.item.key) ? { src: SRC.pms, text: 'Many people notice mood changes before a period. If they make your days hard, it is worth asking a doctor. What you saved here can help them.' } : null);
})(globalThis.Meander ||= {});
