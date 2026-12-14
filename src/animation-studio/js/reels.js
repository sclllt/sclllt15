/* SCLLLT15 Motion: ready-made videos. Each is a few scenes built from the still studio's layouts, with one
   motion idea each, a readable hold, and music that suits it. People change the words and post. */
(function (G) {
  'use strict';
  const M = G.MOTION;
  const S = (tpl, o) => () => M.sceneFrom(tpl, o);
  const P = o => () => M.photoScene(o);
  G.MOTION_REELS = [
    { id: 'cfp', name: 'Call for papers', note: 'Four scenes that end on the deadline.', fmt: 'story', mood: 'bright', scenes: [
      S('story-bold', { motion: 'rise', dur: 3.2, trans: 'wipe', theme: 'navy', art: 'marbling', seed: 7 }),
      S('story-editorial', { motion: 'calm', dur: 4.4, trans: 'push', theme: 'paper', art: 'kufic', seed: 3 }),
      S('deadline-numeral', { motion: 'focus', dur: 3.6, trans: 'zoom', theme: 'gold' }),
      S('story-minimal', { motion: 'rise', dur: 4, trans: 'fade', theme: 'navy', art: 'phyllo', content: { kicker: 'Send your abstract' } })] },
    { id: 'countdown', name: 'Days to go', note: 'The number counts up to the days left, worked out from the date.', fmt: 'story', mood: 'ticks', scenes: [
      S('countdown-numeral', { motion: 'focus', dur: 5, trans: 'wipe', art: 'contours' }),
      S('countdown-ring', { motion: 'calm', dur: 4.5, trans: 'fade' })] },
    { id: 'deadline', name: 'Last call', note: 'A short, firm reminder before abstracts close.', fmt: 'story', mood: 'pulse', scenes: [
      S('deadline-bold', { motion: 'rise', dur: 3, trans: 'wipe', art: 'truchet' }),
      S('deadline-numeral', { motion: 'focus', dur: 3.4, trans: 'push' }),
      S('deadline-card', { motion: 'calm', dur: 3.6, trans: 'fade' })] },
    { id: 'speaker', name: 'Speaker announcement', note: 'Add the portrait and the name; the arch frames them.', fmt: 'story', mood: 'calm', scenes: [
      S('story-minimal', { motion: 'rise', dur: 3, trans: 'zoom', theme: 'midnight', art: 'phyllo', content: { title: 'Our *keynote* speaker', kicker: 'Announcing' } }),
      S('speaker-arch', { motion: 'calm', dur: 5.5, trans: 'fade' })] },
    { id: 'presenter', name: "I'm presenting", note: 'For every presenter to share their talk.', fmt: 'story', mood: 'bright', scenes: [
      S('presenter-big', { motion: 'rise', dur: 3.6, trans: 'push', art: 'mosaic' }),
      S('presenter-card', { motion: 'calm', dur: 4.4, trans: 'fade' })] },
    { id: 'word', name: 'Word of the day', note: 'One word and its meaning: a light post for the weeks before.', fmt: 'post', mood: 'maqam', scenes: [
      S('quote-calm', { motion: 'wipe', dur: 6, trans: 'fade', art: 'packing', content: { quote: '*Serendipity*', author: 'noun: finding something good without looking for it' } })] },
    { id: 'thanks', name: 'Thank you', note: 'For the day after: presenters, volunteers and guests.', fmt: 'story', mood: 'calm', scenes: [
      S('thanks-big', { motion: 'rise', dur: 3.6, trans: 'fade', art: 'tree' }),
      S('thanks-names', { motion: 'calm', dur: 5, trans: 'fade' })] },
    { id: 'recap', name: 'Photo recap', note: 'Your photos, slowly pushing in, cut to the beat.', fmt: 'story', mood: 'pulse', scenes: [
      P({ dur: 2.4, trans: 'push', content: { caption: 'Sixteen March.', sub: 'College of Arts & Social Sciences' } }),
      P({ dur: 2.4, trans: 'push', content: { caption: 'Talks and posters.', sub: 'Research, translation and new writing' } }),
      P({ dur: 2.4, trans: 'zoom', content: { caption: 'One conversation.', sub: 'SCLLLT15' } }),
      S('thanks-big', { motion: 'rise', dur: 3.2, trans: 'fade' })] },
    { id: 'hall', name: 'Hall screen loop', note: 'Welcome, up next and the break, for the screens on the day.', fmt: 'land', mood: 'calm', scenes: [
      S('slide-welcome', { motion: 'calm', dur: 7, trans: 'fade', loop: true }),
      S('slide-next', { motion: 'rise', dur: 7, trans: 'wipe' }),
      S('slide-break', { motion: 'calm', dur: 7, trans: 'fade', loop: true })] },
    { id: 'blank', name: 'Start from one layout', note: 'One scene; add more from any of the studio’s layouts.', fmt: 'story', mood: 'none', scenes: [
      S('story-editorial', { motion: 'calm', dur: 5 })] }
  ];
})(window);
