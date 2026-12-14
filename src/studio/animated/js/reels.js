/* SCLLLT15 Motion: ready-made videos. Each is a few scenes built from the still studio's layouts, with one
   motion idea each, a camera, a readable hold, and music that suits it. People change the words and post. */
(function (G) {
  'use strict';
  const M = G.MOTION;
  const S = (tpl, o) => () => M.sceneFrom(tpl, o);
  const P = o => () => M.photoScene(o);
  G.MOTION_REELS = [
    { id: 'cfp', name: 'Call for papers', note: 'Four scenes that end on the deadline.', fmt: 'story', mood: 'bright', scenes: [
      S('story-bold', { motion: 'rise', dur: 3.2, trans: 'slide', camera: 'push', theme: 'navy', art: 'marbling', seed: 7 }),
      S('story-editorial', { motion: 'words', dur: 4.4, trans: 'iris', camera: 'parallax', theme: 'paper', art: 'kufic', seed: 3 }),
      S('deadline-numeral', { motion: 'focus', dur: 3.6, trans: 'flash', camera: 'push', theme: 'gold' }),
      S('story-minimal', { motion: 'type', dur: 4.2, trans: 'fade', camera: 'drift', theme: 'navy', art: 'phyllo', content: { kicker: 'Send your abstract' } })] },
    { id: 'countdown', name: 'Days to go', note: 'The number counts up to the days left, worked out from the date.', fmt: 'story', mood: 'ticks', scenes: [
      S('countdown-numeral', { motion: 'focus', dur: 5, trans: 'wipe', camera: 'push', art: 'contours' }),
      S('countdown-ring', { motion: 'blur', dur: 4.5, trans: 'fade', camera: 'drift' })] },
    { id: 'deadline', name: 'Last call', note: 'A short, firm reminder before abstracts close.', fmt: 'story', mood: 'pulse', scenes: [
      S('deadline-bold', { motion: 'pop', dur: 3, trans: 'blinds', camera: 'push', art: 'truchet', exit: true }),
      S('deadline-numeral', { motion: 'focus', dur: 3.4, trans: 'push', camera: 'push' }),
      S('deadline-card', { motion: 'words', dur: 3.6, trans: 'fade', camera: 'parallax' })] },
    { id: 'speaker', name: 'Speaker announcement', note: 'Add the portrait and the name; the arch frames them.', fmt: 'story', mood: 'cinematic', scenes: [
      S('story-minimal', { motion: 'blur', dur: 3.2, trans: 'iris', camera: 'push', theme: 'midnight', art: 'phyllo', content: { title: 'Our *keynote* speaker', kicker: 'Announcing' }, exit: true }),
      S('speaker-arch', { motion: 'words', dur: 5.5, trans: 'fade', camera: 'parallax' })] },
    { id: 'presenter', name: "I'm presenting", note: 'For every presenter to share their talk.', fmt: 'story', mood: 'bright', scenes: [
      S('presenter-big', { motion: 'pop', dur: 3.6, trans: 'push', camera: 'push', art: 'mosaic' }),
      S('presenter-card', { motion: 'rise', dur: 4.4, trans: 'fade', camera: 'parallax' })] },
    { id: 'word', name: 'Word of the day', note: 'One word and its meaning: a light post for the weeks before.', fmt: 'post', mood: 'maqam', scenes: [
      S('quote-calm', { motion: 'type', dur: 6, trans: 'fade', camera: 'drift', art: 'packing', content: { quote: '*Serendipity*', author: 'noun: finding something good without looking for it' } })] },
    { id: 'thanks', name: 'Thank you', note: 'For the day after: presenters, volunteers and guests.', fmt: 'story', mood: 'lofi', scenes: [
      S('thanks-big', { motion: 'words', dur: 3.6, trans: 'slide', camera: 'push', art: 'tree' }),
      S('thanks-names', { motion: 'calm', dur: 5, trans: 'fade', camera: 'parallax' })] },
    { id: 'recap', name: 'Photo recap', note: 'Your photos, slowly pushing in, cut to the beat. Drop photos on the page to add more.', fmt: 'story', mood: 'pulse', scenes: [
      P({ dur: 2.4, trans: 'slide', camera: 'push', photo: 'photo:door-jabreen', content: { caption: 'Sixteen March.', sub: 'College of Arts & Social Sciences' } }),
      P({ dur: 2.4, trans: 'push', camera: 'push', photo: 'photo:muscat-gate', content: { caption: 'Talks and posters.', sub: 'Research, translation and new writing' } }),
      P({ dur: 2.4, trans: 'zoom', camera: 'push', photo: 'photo:grand-mosque-dome', content: { caption: 'One conversation.', sub: 'SCLLLT15' } }),
      S('thanks-big', { motion: 'words', dur: 3.2, trans: 'fade', camera: 'push' })] },
    { id: 'welcome', name: 'Welcome to Oman', note: 'For guests coming from abroad: forts, palms and the sea, then the date.', fmt: 'story', mood: 'maqam', scenes: [
      S('story-arch', { motion: 'blur', dur: 3.4, trans: 'slide', camera: 'push', theme: 'sand', art: 'fort', seed: 4, content: { kicker: 'Welcome', title: 'Welcome to *Muscat*.' } }),
      P({ dur: 2.8, trans: 'push', camera: 'push', photo: 'photo:palm-grove', content: { caption: 'Palms and falaj.', sub: 'Nakhl, in the Batinah' } }),
      P({ dur: 2.8, trans: 'zoom', camera: 'push', photo: 'photo:sur-dhow', content: { caption: 'Dhows and the sea.', sub: 'Sur, on the eastern coast' } }),
      S('story-editorial', { motion: 'words', dur: 4.4, trans: 'fade', camera: 'parallax', theme: 'paper', art: 'palms', seed: 9 })] },
    { id: 'heritage', name: 'Omani patterns loop', note: 'A calm loop of studded doors, stars and battlements behind the conference name.', fmt: 'square', mood: 'calm', scenes: [
      S('post-markhero', { motion: 'still', dur: 4, trans: 'wipe', camera: 'drift', theme: 'navy', art: 'studs', loop: true }),
      S('post-markhero', { motion: 'still', dur: 4, trans: 'wipe', camera: 'drift', theme: 'dusk', art: 'khatam', loop: true }),
      S('post-markhero', { motion: 'still', dur: 4, trans: 'wipe', camera: 'drift', theme: 'sand', art: 'shurfat', loop: true })] },
    { id: 'hall', name: 'Hall screen loop', note: 'Welcome, up next and the break, for the screens on the day.', fmt: 'land', mood: 'calm', scenes: [
      S('slide-welcome', { motion: 'blur', dur: 7, trans: 'fade', loop: true, camera: 'drift' }),
      S('slide-next', { motion: 'rise', dur: 7, trans: 'wipe', camera: 'parallax' }),
      S('slide-break', { motion: 'calm', dur: 7, trans: 'fade', loop: true, camera: 'drift' })] },
    { id: 'blank', name: 'Start from one layout', note: 'One scene; add more from any of the studio’s layouts.', fmt: 'story', mood: 'none', scenes: [
      S('story-editorial', { motion: 'calm', dur: 5 })] }
  ];
})(window);
