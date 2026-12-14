# Animation studio: plan

From report 5 (GPT 6.2 Sol, 14 December 2026). A sibling of the design studio at `/animation-studio/`
where committee members and students make Reels and Stories (1080x1920), landscape videos (1920x1080)
and square loops, in English, Arabic or both, and export them in the browser.

## Decisions

- **Same foundations as the still studio.** Canvas 2D through the studio's own engine (`engine.js`,
  `art.js`, `templates.js`, fonts, themes and conference facts), copied unwrapped by `build.mjs`.
- **Frame-addressed rendering.** `renderFrame(project, frame)` with time = frame / fps. Preview and
  export call the same function, so what you scrub is what you get. Fonts and photos load before frame 0;
  dates and seeds are frozen when export starts.
- **Own small timeline, no animation library.** Scenes with durations, layers with tracks, easing from
  the site's family (slow, eased, no bounce).
- **Export.** MP4 through WebCodecs + `mp4-muxer` 5.2.2 (MIT, vendored); WebM through `webm-muxer` 5.1.4
  (MIT); `MediaRecorder` as the real-time fallback; GIF through `gifenc` 1.0.3 (MIT) for short silent
  loops. One export interface, because both muxers are deprecated upstream. Not used: Mediabunny
  (MPL-2.0), ffmpeg.wasm (about 31 MB, LGPL or GPL), GSAP (licence restricts builders), Theatre.js
  Studio (AGPL).
- **Arabic.** Whole shaped lines animated with masks or wipes; never letter by letter, which breaks
  the joins. English may go word by word or letter by letter.
- **Music.** Local import plus original sounds made with Web Audio. Every track carries title, creator,
  source and licence, and the studio writes the credit line. No bundled tracks without a redistribution
  grant; ND and NC licences excluded. Pixabay, Freesound, Jamendo and the YouTube Audio Library are
  linked out, not fetched.

## Version 1, ranked

1. Template picker with playable previews and the few fields that matter
2. MP4 export with a capability probe and the MediaRecorder fallback
3. English, Arabic and both, with overflow checks
4. Story, landscape and square, with safe-area guides
5. Scrubbing, looping preview, scene durations
6. Brand kit and countdowns bound to the site's dates
7. Photos: import, reorder, focal point, slow pan and zoom
8. Autosave, undo, reopen
9. WebM and short GIF
10. Soundtrack: trim, volume, fades, credit
11. Timed captions burned in
12. Seeded variations (Ideas) with words and logos locked
13. Beat markers from the soundtrack, with snap-to-beat for recaps

## Template ideas

- Recruitment: call-for-papers mark reveal, the 250-word abstract checklist, a creative writing
  invitation, one week to go, the last day, acceptance day.
- Promotion: days to go, keynote portrait reveal, invited speaker, "I'm presenting" name reveal, a
  bilingual welcome loop, how to reach CASS.
- Language and literature: word of the day with its root, an IPA sound card, a translation comparison
  wipe, a false friend, a literary quote, one term in two disciplines.
- On the day and after: hall opening loop, up next, poster-session carousel, break and return time,
  photo recap, thank-you to committee and volunteers.

## To test on real devices

Export speed and memory at 1080x1920, Safari and iPad recording under load, and that Instagram accepts
the files. None of this was device-tested in the research.
