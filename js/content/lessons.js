// Lessons run inside the real app. A step ends with its button, or by itself when the person does the thing (`until`).
(function (M) {
  'use strict';
  M.lessons = {
    start: { title: 'Look around', sub: 'Your first steps. 1 minute.', steps: [
      { go: 'today', at: 'hero', text: 'This is Today. The river is your cycle. It shows where you are now.' },
      { go: 'today', at: 'period', text: 'When your period starts or ends, tap here. This is the most important button in the app.' },
      { go: 'today', at: 'next', text: 'Not sure what to do? This box always shows one next step.' },
      { go: 'today', at: 'nav', text: 'These five buttons are always here. With Add you save how you feel. Tap Calendar now to try.', until: 'route:calendar' },
      { go: 'calendar', at: 'month', text: 'Here you see all your days. Tap any day to look at it or change it.' },
      { go: 'today', at: 'nav', text: 'That is it! You can do any lesson again. Just tap Learn.' } ] },
    log: { title: 'Save how you feel', sub: 'Mood, pain, sleep and more. 1 minute.', steps: [
      { go: 'log', at: 'mood', text: 'Tap a word that fits today. It is saved right away. If nothing fits, tap Next.', until: 'saved' },
      { go: 'log', at: 'pain', text: 'Tap a pain if you have one. Then you can say how strong it is. No pain? Tap Next.' },
      { go: 'log', at: 'dates', text: 'Forgot a day? Use these arrows to go back and fill it in.' },
      { go: 'log', at: 'mood', text: 'Tapped something wrong? Tap it again and it is gone. You never have to fill in everything.' } ] },
    period: { title: 'Save a period', sub: 'Start, end, and how heavy. 1 minute.', steps: [
      { go: 'today', at: 'period', text: 'When a period starts, tap this button and pick the day. When it ends, the same button lets you say so.' },
      { go: 'log', at: 'flow', text: 'Each day you can also say how heavy it is. Spotting means only a few drops. It does not count as a period.' },
      { go: 'cycles', at: 'add', text: 'Here you can add older periods, or fix a wrong date. Even one or two old dates help.' } ] },
    calendar: { title: 'Read the calendar', sub: 'What the colors mean. 1 minute.', steps: [
      { go: 'calendar', at: 'legend', text: 'Full color is a period you saved. A dashed line is only a guess: the period may start on one of those days.' },
      { go: 'calendar', at: 'month', text: 'Tap a day now to see what is saved there.', until: 'pickday' },
      { go: 'calendar', at: 'panel', text: 'Here you can change that day.' } ] },
    guess: { title: 'How the guesses work', sub: 'Why the app is sometimes unsure. 1 minute.', steps: [
      { go: 'guess', at: 'guess', text: 'The app only learns from your own cycles. It needs three finished cycles before it guesses anything.' },
      { go: 'guess', at: 'guess', text: 'You always get a range of days, not one day. If your cycles change a lot, the range is wide, or I say "I don\'t know yet". That is honest, not broken.' },
      { go: 'guess', at: 'learned', text: 'If a cycle was not normal for you, you can tell the app not to learn from it here.' } ] },
    widget: { title: 'Your iPhone widget', sub: 'See it on your Home Screen. 1 minute.', steps: [
      { go: 'widget', at: 'wshow', text: 'You pick what shows. At the start it shows nothing about you, because anyone can see a Home Screen.' },
      { go: 'widget', at: 'wlook', text: 'Here you see about how it will look. Tap Medium or Lock Screen to see the other sizes.' },
      { go: 'widget', at: 'wget', text: 'The widget can\'t look into this app. When something changed, tap "Update my widget" here. The Today page reminds you.' } ] },
    backup: { title: 'Keep your data safe', sub: 'Make a copy, just in case. 1 minute.', steps: [
      { go: 'backup', at: 'locked', text: 'Everything is only on this device. If it breaks, or the browser clears its data, it is gone. A backup file saves you.' },
      { go: 'backup', at: 'locked', text: 'Pick a password you will remember, and tap the button. Keep the file somewhere safe. If you want, do it now.', until: 'backup' },
      { go: 'backup', at: 'restore', text: 'On a new phone, open the app and pick the file here. Everything comes back.' } ] },
    insight: { title: 'Find your patterns', sub: 'Good days count too. 1 minute.', steps: [
      { go: 'log', at: 'pain', text: 'No pain today? Tap "None of these". An empty card tells me nothing, but this does.' },
      { go: 'insights', at: 'patterns', text: 'Here I tell you what often came at the same time. I need at least 4 cycles, and I stay quiet when I am not sure.' },
      { go: 'reminders', at: 'day', text: 'Want help to remember? Switch on a reminder here.' } ] },
    share: { title: 'Share with a partner', sub: 'Only if you want to. You pick what they see. 1 minute.', steps: [
      { go: 'share', at: 'picks', text: 'Everything here is off. Switch on only what you want to share. Notes, sex and birth control are never in here.' },
      { go: 'share', at: 'preview', text: 'Below this line you see exactly what your partner will see. Nothing more goes out.' },
      { go: 'helps', at: 'helplist', text: 'Here you can make a list of what helps you. It stays with you until you pick from it.' },
      { go: 'share', at: 'picks', text: 'Then tap "Make the share" at the bottom. You get a code to scan, or a text to send. It runs out by itself. You can\'t take back what somebody already has.' } ] },
    partner: { title: 'For partners', sub: 'A short tour. 1 minute.', steps: [
      { go: 'partner', at: 'now', text: 'Welcome! This side is for you. It helps you understand and support your partner, also without any share.' },
      { go: 'partner', at: 'take', text: 'If your partner makes a share, you take it in here. They decide what is in it, and it runs out.' },
      { go: 'ideas', at: 'ideas', text: 'Here are small ideas, and words that help.' },
      { go: 'plearn', at: 'plessons', text: 'Short lessons, one for each part of a cycle. Start with any one.' } ] },
    yours: { title: 'Make it yours', sub: 'Bigger text, colors, your own symptoms. 1 minute.', steps: [
      { go: 'look', at: 'size', text: 'Is the text too small? Make it bigger here.' },
      { go: 'track', at: 'custom', text: 'Is something missing? Type it here, like "Eye twitch". Then it shows up every day.' },
      { go: 'track', at: 'groups', text: 'Don\'t need something? Switch it off. Nothing you saved gets lost.' } ] },
  };
  M.lessonOrder = Object.keys(M.lessons).filter(id => id !== 'partner'); // that one is only for the partner side
})(globalThis.Meander ||= {});
