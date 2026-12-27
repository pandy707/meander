// Words for the partner side. General facts (sources in README.md), written for a partner of any gender.
// It never says why somebody feels something, and never that a mood is "only the period".
(function (M) {
  'use strict';
  M.partnerParts = {
    general: { title: 'Good to know any day', what: 'A cycle has a period, and the time in between. Everybody\'s is different, and some change a lot from month to month.', may: ['Some people have strong pain. Others notice very little.', 'It can be different each time.'],
      help: ['Ask what helps. Then remember the answer.', 'Do a chore before anyone has to ask.', 'If plans change, be easy about it.'] },
    period: { title: 'On their period', what: 'The lining of the womb is leaving the body as bleeding. The first two days are often the heaviest.', may: ['Cramps in the belly, back or legs', 'Feeling very tired', 'A headache or an upset tummy', 'Or nothing much at all'],
      help: ['Put a heating pad and a warm drink within reach.', 'Take over the cooking or the dishes.', 'Check if there are enough pads or tampons at home.', 'Ask: "Company, or quiet?" Both answers are fine.'] },
    soon: { title: 'A period may come soon', what: 'A period may start in the next days. This is a guess, and it can be wrong.', may: ['Bloating or sore breasts', 'Bad sleep, or being hungry more often', 'Feeling more sensitive', 'Or nothing at all'],
      help: ['Have the things they like at home.', 'Keep the next evenings calm, if you can.', 'Don\'t count the days out loud.'] },
    between: { title: 'Between periods', what: 'There is no period right now.', may: ['Many people feel like they always do.', 'Some still have pain or feel tired. That is just as real.'],
      help: ['A good time to ask: "What helped you last time? What didn\'t?"', 'Do something nice together, just because.'] },
    late: { title: 'The period is later than the guess', what: 'This is common, above all when cycles are not regular. There can be many reasons.', may: ['Some people don\'t mind. Others worry.'],
      help: ['Stay calm, and don\'t ask about it every day.', 'Let them bring it up. Then listen.', 'Offer to come along if they want to see a doctor.'] },
  };
  // One small idea for each thing they said about today.
  M.partnerTips = {
    cramps: 'Offer a heating pad or a warm bath.', headache: 'Keep light and noise low.', back: 'Offer a pillow, or ask if a gentle massage would be nice.', breasts: 'Be careful with hugs. Ask first.', joints: 'Carry the heavy things.',
    bloating: 'Comfy clothes and a slow evening. No remarks about the belly.', tired: 'Do one of their chores, so they can rest.', nausea: 'Offer water and plain food. Avoid strong smells.', tummy: 'Offer water and something light to eat.', dizzy: 'Let them sit down and bring water. If they faint or feel very ill, get medical help.', hot: 'Open a window and bring something cool to drink.',
    low: 'Keep plans small today.', badsleep: 'Let them rest when they can.',
    calm: 'Enjoy a quiet moment together.', happy: 'Enjoy it with them.', sensitive: 'Be gentle, and listen first.', irritable: 'Give a bit of room. If something is wrong, talk about it later, calmly.', anxious: 'Ask: "Do you want to talk, or do something else?"', sad: 'Sit with them. You don\'t have to fix it.', swings: 'Be patient, and ask instead of guessing.', foggy: 'Help with remembering things, without teasing.',
  };
  M.partnerIdeas = [
    { title: 'Small things that feel big', list: ['Fill a hot water bottle before they ask.', 'Cook their favorite easy meal.', 'Put a clean blanket on the sofa.', 'Run a warm bath.', 'Take the kids, the dog or the phone calls for an hour.', 'Write a short, kind note.'] },
    { title: 'Good to have at home', list: ['The pads, tampons or cup they use. Ask which ones.', 'A heating pad', 'Tea, soup and a snack they like', 'The painkiller they normally take'] },
    { title: 'Words that help', good: true, list: ['"How can I help today?"', '"Company, or quiet?"', '"I believe you."', '"I\'ll take care of dinner."', '"You don\'t have to explain."'] },
    { title: 'Better not to say', bad: true, list: ['"Is it that time of the month?"', '"You are only being emotional."', '"It can\'t be that bad."', '"Others don\'t complain about it."', '"When will it be over?"'] },
  ];
  const NHS = n => 'NHS, ' + n;
  M.partnerLessons = {
    'p-cycle': { title: 'What is a cycle?', words: 'basics period hormones', src: ['MedlinePlus, Menstruation'], pages: [
      ['ring', 'A cycle starts on the first day of a period. It ends the day before the next one.', 'The womb builds a soft lining. If there is no pregnancy, the lining leaves the body. That is the period.'],
      ['lengths', 'There is no "right" number of days. For many people it changes from cycle to cycle.', 'So nobody can tell you the exact day. Also not this app.']] },
    'p-period': { title: 'During a period', words: 'bleeding cramps pain heat', src: [NHS('Periods'), NHS('Period pain')], pages: [
      ['drops', 'A period often lasts between 2 and 7 days. The first two days are often the heaviest.', 'Cramps come from the womb. It squeezes to push the lining out. The pain can go into the back and legs.'],
      ['warm', 'Warmth, a gentle walk or a massage help some people. Others just want to be left alone. Ask.', 'If the pain is strong, believe it. If it is worse than usual and painkillers don\'t help, help them get medical advice the same day.']] },
    'p-before': { title: 'The days after a period', words: 'phase before ovulation egg energy', src: [NHS('Periods'), 'Harvard, Apple Women\'s Health Study'], pages: [
      ['stretch', 'After a period, an egg gets ready in the ovary. This part can be short or very long.', 'It is the main reason why some cycles are much longer than others.'],
      ['wave', 'Some people have more energy now. Others don\'t notice anything.', 'It is a good time to talk about what helped last time. Just don\'t expect them to feel great.']] },
    'p-egg': { title: 'Around ovulation', words: 'phase ovulation egg middle', src: [NHS('Periods')], pages: [
      ['egg', 'Once in most cycles, an egg leaves the ovary. That is called ovulation. Some people feel a small pain on one side. Most feel nothing.', 'You can\'t see this day from the outside.'],
      ['talk', 'This app never shows a partner "fertile" or "safe" days. A guess like that can be wrong by weeks.', 'If you want to have a baby together, or don\'t, talk about it. A doctor or pharmacist can help you both.']] },
    'p-after': { title: 'The days before a period', words: 'phase after ovulation luteal pms mood', src: [NHS('PMS')], pages: [
      ['cloud', 'In the days before a period some people get sore breasts, bloating, bad sleep or changes in mood. This is often called PMS.', 'Not everyone gets it, and not every time.'],
      ['talk', 'A feeling is real, also in these days. If they are angry or sad about something, it is about that thing.', 'So never say "that\'s just your period". Ask, and listen.']] },
    'p-uneven': { title: 'When cycles are not regular', words: 'irregular late pcos stress', src: [NHS('Irregular periods')], pages: [
      ['bends', 'For some people the days between periods change a lot. There can be many reasons, like stress, some health conditions, or the years before periods stop.', 'It is nobody\'s fault.'],
      ['range', 'So the app only gives a range of days. Sometimes it says nothing at all. That is honest.', 'A late period is not a reason to push with questions.']] },
    'p-listen': { title: 'How to ask, how to listen', words: 'talk help support space', src: [], pages: [
      ['talk', 'Short questions work best: "Do you need anything?" "Company, or quiet?"', 'Then do what they say. If they want space, give it, and don\'t be hurt.'],
      ['wave', 'You don\'t have to fix it. Being kind and doing the dishes is often the best help there is.', 'What helps can change from day to day. So ask again next time.']] },
    'p-respect': { title: 'What a share is, and what it isn\'t', words: 'privacy share trust control old', src: [], pages: [
      ['stones', 'A share is a small picture of one moment. They pick what is in it. It gets old and runs out.', 'The app doesn\'t tell you when they save something, or don\'t. It can\'t show you more than what they picked.'],
      ['dots', 'Something missing? That is their choice. Don\'t ask why, and don\'t ask for more.', 'Never look into their app in secret. Trust helps more than knowing.']] },
    'p-doctor': { title: 'When to get help', words: 'doctor emergency heavy faint pain', src: [NHS('Heavy periods'), NHS('Period pain')], pages: [
      ['drops', 'Good reasons to talk to a doctor: bleeding for more than 7 days, changing a pad or tampon every hour or two, or pain that stops normal life.', 'You can offer to call, or to come along. They decide.'],
      ['warm', 'If somebody bleeds very much and feels faint, or has sudden very strong pain, get medical help right away.', 'It is better to ask once too often.']] },
  };
  M.partnerOrder = Object.keys(M.partnerLessons);
})(globalThis.Meander ||= {});
