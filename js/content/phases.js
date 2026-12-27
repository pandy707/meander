// General facts about each part of a cycle. Written for this app. Sources are in README.md.
(function (M) {
  'use strict';
  M.phases = {
    period: { name: 'Period', kind: 'You saved this', what: 'The lining of the womb is leaving the body as bleeding. The first two days are often the heaviest.',
      tips: ['Some people get cramps because the womb squeezes to push the lining out. Warmth on the belly can feel nice.', 'Feeling more tired than usual is common. A slower day is fine.', 'Gentle movement, like a short walk, helps some people with cramps. Only if you feel like it.', 'Saving how heavy it is each day helps you see what is normal for you.'] },
    before: { name: 'Before ovulation', kind: 'An estimate from the calendar', what: 'An egg is getting ready in the ovary, and the lining of the womb grows again.',
      tips: ['This is the part that changes length the most. When a period comes late, this part was often longer.', 'Some people have more energy in these days. Others notice nothing. Both are normal.', 'Discharge can change in these days, and often gets wetter later on.'] },
    around: { name: 'Around ovulation', kind: 'An estimate from the calendar', what: 'An egg may leave the ovary around these days. The app can\'t see when it really happens.',
      tips: ['Some people see clear and stretchy discharge now.', 'Some people feel a small, short pain on one side of the lower belly.', 'The calendar can be wrong about this by many days, so please don\'t use it to avoid or plan a pregnancy.'] },
    after: { name: 'After ovulation', kind: 'An estimate from the calendar', what: 'The body waits to see if there is a pregnancy. If not, hormones drop and the next period comes.',
      tips: ['Sore breasts, bloating, spots or mood changes are common in these days. Not everyone gets them.', 'Sleep or appetite can change a bit before a period.', 'If your mood gets very low in these days, again and again, a doctor can help with that.'] },
  };
  // Changes with the day, not at random, so it stays the same all day.
  M.tipFor = (phase, date) => { const t = M.phases[phase].tips; return t[M.dates.diff('2026-01-01', date) % t.length]; };
})(globalThis.Meander ||= {});
