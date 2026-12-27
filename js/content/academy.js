// The Cycle Academy: short lessons for cycles that don't follow the book. General facts, never "you have".
// `src` says which public page the facts come from. The addresses are in README.md.
(function (M) {
  'use strict';
  const NHS = n => 'NHS, ' + n;
  M.academy = {
    cycle: { title: 'What is a cycle?', words: 'basics first day start count', src: ['MedlinePlus, Menstruation'], pages: [
      ['ring', 'A cycle starts on the first day of a period. It ends the day before the next period starts.', 'So day 1 is the first day of real bleeding.'],
      ['wave', 'In each cycle the womb builds a soft lining. If there is no pregnancy, the lining leaves the body. That is the period.', 'Then it starts again. Like a river, it always flows, but not always at the same speed.']] },
    parts: { title: 'The four parts', words: 'phase follicular luteal ovulation menstruation hormones', src: [NHS('Periods'), 'Office on Women\'s Health, Your menstrual cycle', 'Harvard, Apple Women\'s Health Study'], pages: [
      ['parts', '1. The period. The lining leaves the body.', '2. Before ovulation. An egg gets ready.', '3. Ovulation. The egg leaves the ovary.', '4. After ovulation. The body waits, then hormones drop.'],
      ['stretch', 'Part 2 can be short or very long. It is the part that changes the most.', 'Part 4 changes less. So in a long cycle, ovulation often comes later. Some cycles have no ovulation at all.']] },
    uneven: { title: 'When cycles are not regular', words: 'irregular uneven unpredictable normal length 21 35 days', src: [NHS('Irregular periods'), NHS('Periods')], pages: [
      ['lengths', 'Many people don\'t have the same number of days each time. A few days more or less is very common.', 'Doctors often call cycles irregular when they are shorter than 21 days or longer than 35 days.'],
      ['bends', 'Irregular is a word about dates. It is not a word about you, and it is not an illness by itself.', 'It is still good to ask a doctor about it once, above all when it is new. Often no treatment is needed.']] },
    egg: { title: 'Ovulation is hard to see', words: 'egg fertile fertility discharge mucus pregnant calendar', src: [NHS('Periods'), 'Office on Women\'s Health, Your menstrual cycle'], pages: [
      ['egg', 'The egg leaves the ovary once in most cycles. For many people that is 12 to 16 days before the next period. For some it is as few as 7 or as many as 19.', 'You only know the next period afterwards. So a calendar can only guess.'],
      ['wave', 'Some people see clear and slippery discharge around that time, or feel a small pain on one side.', 'Please don\'t use this app to avoid a pregnancy. With uneven cycles the guess can be wrong by weeks.']] },
    stress: { title: 'Stress, weight and sport', words: 'stressed worry travel exercise illness weight food late', src: [NHS('Irregular periods'), NHS('Missed or late periods'), 'Office on Women\'s Health, Your menstrual cycle'], pages: [
      ['stones', 'Stones in a river make it slow down. A cycle can slow down too.', 'Things that can make a period late or stay away: a lot of stress, losing or gaining a lot of weight, and very much sport.'],
      ['after', 'The app can\'t know the reason for a late period. A note like "exams" or "moved house" can help you see it later.', 'No period for about three months, and not pregnant? Then it is good to ask a doctor.']] },
    pcos: { title: 'PMOS, the new name for PCOS', words: 'pcos pmos polycystic ovary syndrome hair acne long gaps', src: [NHS('PMOS (PCOS)')], pages: [
      ['far', 'PMOS is a hormone condition. Until 2026 it was called PCOS, and many people still say that. It can make cycles long, or make periods stay away for a long time.', 'Other signs can be acne, oily skin, more hair on the face or body, thinner hair on the head, or being very tired. All of these can have other reasons too.'],
      ['talk', 'This app can\'t tell if someone has it. A doctor can check with questions, a blood test and sometimes a scan.', 'If you wonder about it, take your list of cycles with you. There are treatments that help.']] },
    peri: { title: 'The years before periods stop', words: 'perimenopause menopause older hot flushes 40 45 50', src: [NHS('Menopause symptoms'), NHS('Menopause')], pages: [
      ['fork', 'Before periods stop for good, they often change. They can come closer together or further apart, and be lighter or heavier. This time is called perimenopause.', 'It often happens between 45 and 55, and sometimes earlier.'],
      ['wave', 'Some people get hot flushes, bad sleep, mood changes or trouble thinking clearly. Others notice very little.', 'Twelve months without a period is called menopause. Any bleeding after that should be checked by a doctor, even a little.']] },
    pill: { title: 'Birth control and bleeding', words: 'pill iud hormonal contraception stop stopped after coil implant injection', src: [NHS('Combined pill, side effects'), NHS('Irregular periods'), NHS('When periods return after the pill')], pages: [
      ['canal', 'Hormonal birth control changes how you bleed. It is more like a canal than a river. Some people bleed less, some not at all.', 'Bleeding in between is common in the first months with the pill. If it goes on for more than 3 months and bothers you, ask a pharmacist or doctor.'],
      ['after', 'After stopping, old cycles may not tell much about the next ones. So this app starts to count again.', 'You can get pregnant soon after stopping.']] },
    birth: { title: 'After a baby', words: 'baby birth pregnancy breastfeeding postpartum nursing', src: [NHS('Sex and contraception after birth')], pages: [
      ['spring', 'After a birth, periods can take a while to come back. With full breastfeeding it can take longer.', 'When they come back, they can be different from before.'],
      ['wave', 'You can get pregnant 3 weeks after a birth, also while breastfeeding, and also before the first period.', 'In this app you can pause the guesses for as long as you want.']] },
    pms: { title: 'The days before a period', words: 'pms pmdd mood sad angry bloating breasts premenstrual', src: [NHS('PMS')], pages: [
      ['cloud', 'Many people notice changes before a period: mood, sleep, sore breasts, bloating, skin or food cravings. This is often called PMS.', 'It can be different each time. It is real, and it is not "all in your head".'],
      ['dots', 'Good sleep, moving a bit and regular food help some people.', 'If it makes work, school or time with others hard, a doctor can help. Saving at least two cycles helps to see what comes when.']] },
    pain: { title: 'Period pain', words: 'cramps hurt ache heat painkillers endometriosis', src: [NHS('Period pain')], pages: [
      ['warm', 'Cramps can come just before or at the start of a period. The pain can go into the back and legs. It often lasts up to 3 days.', 'Things that help some people: a warm bath, a heat pad wrapped in a towel, rubbing the belly, a walk.'],
      ['talk', 'Pain that stops you from doing normal things is worth asking a doctor about. You don\'t have to just live with it.', 'If it is worse than usual and painkillers don\'t help, ask for help the same day.']] },
    heavy: { title: 'How heavy is heavy?', words: 'heavy bleeding clots flood pad tampon tired iron', src: [NHS('Heavy periods')], pages: [
      ['drops', 'Heavy can mean: you change a pad or tampon every one or two hours, you need two kinds at once, you bleed through your clothes, or you lose big clots.', 'More than 7 days is also a sign.'],
      ['wave', 'Heavy periods can make you tired or short of breath.', 'It is good to ask a doctor. Saving "Heavy", "Medium" or "Light" for each day makes it easy to show.']] },
    guess: { title: 'Why this app gives a range', words: 'guess prediction range irregular wide unsure', src: [], pages: [
      ['range', 'One exact day would look nice, but it would often be wrong. A range tells you what is really known.', 'If your cycles are different, the range is wide. If they are very different, the app says "I don\'t know yet". It learns only from you, so it can take a few cycles.'],
      ['dots', 'It is the same with patterns. The app only tells you about one when it is very clear, over at least 4 cycles.', 'It says "often came with". It never says why, because it can\'t know.']] },
    doctor: { title: 'Talking to a doctor', words: 'appointment nurse gp visit show print table questions', src: [NHS('PMS'), NHS('Irregular periods')], pages: [
      ['talk', 'You know your body. You can say: "This is not normal for me", or "This makes my days hard".', 'It helps to bring dates: when your periods started, how long they lasted, how heavy they were.'],
      ['dots', 'In More, Backup, you can make a table with everything you saved. You can print it or show it.', 'You can also write your questions in a note here, so you don\'t forget them.']] },
  };
  M.academyOrder = Object.keys(M.academy);
  // Fits what the person said about right now. Only used to pick what to offer first.
  const FIRST = { peri: 'peri', hormones: 'pill', changed: 'pill', stopped: 'pill', birth: 'birth', after: 'birth', breastfeeding: 'birth' };
  M.nextRead = s => [FIRST[s.situation], ...M.academyOrder].find(id => id && !s.read.includes(id)) || null;
})(globalThis.Meander ||= {});
