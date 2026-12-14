# Brief: take SCLLLT15 Motion from good to unforgettable

You are taking over **SCLLLT15 Motion**, the browser animation studio inside this repository. Your job is to turn it into the best free video maker a university conference has ever had: a tool where a student with no design or editing experience makes a reel that looks like a professional motion studio cut it, to the beat of real music, in under a minute, and where a designer can still reach in and control every detail.

Read this whole brief before you change anything. Then read `AGENTS.md`, `docs/ANIMATION-STUDIO.md`, and every file in `src/studio/animated/js/`.

---

## 1. What exists today (do not break it)

**Where:** `src/studio/animated/`, served at `/studio/animated/`, built by `build.mjs` (copied as is). Run `npm run dev` (http://localhost:8080). Before you finish any change: `npm run build`, `npm test`, `python tools/check-links.py dist`.

**Stack:** plain HTML, CSS and JS, no framework, no bundler, no npm dependencies at runtime. WebGL2 for the picture, Canvas 2D for type, Web Audio for sound, WebCodecs plus a hand-written MP4 muxer for export. It must keep working when the site is hosted as static files (GitHub Pages).

**Files:**
- `gl.js`: WebGL2 renderer.
  - 15 background shaders: swirl, galaxy, silk, rays, ink, aurora, mesh, dunes, stars (khatam tunnel), bokeh, contours, mosaic, liquid gold, flat, photo.
  - 13 transition shaders: swirl, liquid, burn, zoom, whip, push, ripple, star iris, kaleido, glitch, flash, fade, cut.
  - A post pass with bloom, grain, vignette, chromatic punch, flash, letterbox bars and fade.
- `kinetic.js`: layout and kinetic type on a 2D canvas.
  - Scene types: hook, title, date, countdown, list, photo, speaker, quote, logo, cta, plus the legacy `layout`.
  - 14 word moves: rise, swirl, punch, stack, assemble, trailer, sweep, words, type, flicker, wave, drop, split, zoom.
  - 9 font sets. Arabic is laid out right to left and only ever animated by word or line, so letters stay joined. `*stars*` make a word gold, and mixed runs within one word are supported.
- `render.js`:
  - `plan()` builds the timeline. With music, every scene lasts whole bars and every cut lands on a downbeat; transitions are centred on their cut.
  - `player().frame()` draws any moment. It is used by the preview, the thumbnails and the export.
- `audio.js`: the music library and the remix.
  - `arrange()` is a dynamic-programming search over bars. It follows an energy arc, forces the climax onto the hero scene's bar and ends on the track's own ending (or on a hit with a reverb tail).
  - `render()` is the offline mix: equal-power crossfades at the joins, a low-pass dip before the climax, a reversed swell made from the climax's own first beat, an impact, whooshes and pops placed on the picture's cues, a compressor and a limiter.
  - Also: `analyse()` (beats, bars and joins for people's own files, in the browser), `envelope()`, `intensity()`.
- `director.js`:
  - 10 purposes (call for papers, last call, countdown, speaker, presenter, welcome to Oman, recap, thanks, save the date, custom).
  - 5 feels (epic, uplifting, heritage, energetic, calm), each with pools of backgrounds, moves, transitions, fonts, themes, an arc and a look.
  - `script()` turns wizard answers into scenes and bars; `dress()` and `remix()` redraw the looks.
  - `autoTrack()` remixes every candidate track against the actual video and scores the results.
  - `music()` runs remix, plan and mix together.
- `app.js`:
  - The four-step wizard.
  - The editor: a scene list with live thumbnails, a timeline over the waveform with bars, joins and the climax, and Scene, Look and Music panels.
  - Right-click menus, keys, drag and drop, saving to IndexedDB through `../shared/js/io.js`, and export.
- `motion.js`: the first engine, kept so old projects open.
- `export.js`, `mp4.js`: frame-exact MP4 (H.264 and AAC) through WebCodecs, with a real-time MediaRecorder fallback.
- `music/`: 39 real tracks (Kevin MacLeod, Alexander Nakarada, OpenGameArt; CC BY and CC0), loudness-matched to -14 LUFS.
  - Each track has a `<id>.json` map from `tools/music/analyze.py`: beats, bars, per-bar energy, lift, seamless joins, intro, ending and tail.
  - `catalog.json` holds credits and moods.
  - `tools/music/add-buckley.py` adds hand-downloaded Scott Buckley tracks.
- `sfx/`: CC0 whooshes, keys, pops, dings, a boom, a riser and a tick.

**Test harness ideas already proven:**
- A geometric layout audit that lays out every scene type for every purpose, format (9:16, 4:5, 1:1, 16:9), language and font set, and flags text outside the safe area, overlaps and tiny text. It is currently at 0 problems across 3,312 scenes; keep it at 0.
- Headless Chrome screenshots of settled frames.
- `ffprobe` on exported MP4s.

## 2. Hard rules

1. **No synthesised music, ever.** Music is real recordings, remixed algorithmically. Effects such as filters, reverb, reversed swells and time-stretching are fine; generated melodies or drums are not.
2. **Licences:** only CC0 or CC BY (or OFL for fonts), with credits kept in `docs/CREDITS.md`, `docs/STUDIO-CREDITS.md` and `catalog.json`. Never bypass a site's download protection. Never ship NC/ND material.
3. **Arabic is first-class:** right to left, letters always joined, real Arabic typefaces, and no letter-by-letter animation of Arabic.
4. **No invented facts:** dates, names and numbers come from `window.SITE` (site data) or from the person.
5. **Commit only, never push** (the site deploys on push). Small, well-described commits.
6. **Nothing may look sloppy:**
   - no overlaps, cut-off words or wrong spacing;
   - no promotional filler text in the interface;
   - no decorative coloured edge bars or ornaments on buttons;
   - no middle-dot separators.
   The interface font is Google Sans.
7. **Easy stays easy:** every new power must be optional, discoverable and reversible. The wizard path must stay under a minute, ending with a good video.
8. **Fast:** the preview runs at 60 fps on a mid-range laptop and smoothly on an iPad. Export is faster than real time where WebCodecs exists. Lazy-load anything heavy.

## 3. The vision

A person picks what the video is for and a feel. Seconds later they watch something that looks directed: words land on the beat, the camera breathes, the music rises to the moment that matters and ends on a real ending. Then they can make it theirs at any depth, from "Remix" to frame-level control, without ever meeting a confusing panel.

## 4. The idea bank (build the best of these, in the order of section 6)

### A. Direct manipulation and granularity (the biggest gap today)
1. **On-canvas editing:** click any word, photo, mark or shape in the preview to select it.
   - Drag it to move; pull the corner handles to scale and the rotate handle to rotate.
   - Snapping guides for centre, thirds, safe area and other elements; Shift to constrain.
   - Every element gets an override (`x`, `y`, `scale`, `rotate`, `opacity`) stored on the scene and applied on top of the auto layout, with a "back to auto" reset.
2. **Per-element layout panel:** size, letter spacing, line height, alignment, max width and vertical anchor, all with live preview.
3. **Layers:** add a logo, photo, sticker, shape, arrow, underline, highlight, emoji-free icon or QR code above any scene. Each layer has entrance, emphasis and exit moves.
4. **Keyframes without the pain:**
   - "Emphasise on beat": click a beat marker on the timeline and a word pulses, glows, underlines or shakes on it.
   - A simple curve editor for advanced users, with presets: ease out, overshoot, bounce, anticipate.
5. **Per-scene camera:** push-in, pull-out, pan, dolly-zoom, a handheld drift driven by noise, and a whip at the cut. All are beat-aware: camera moves start on a downbeat.
6. **Text styles:** outline, gradient fill, gold foil (a shader with a moving specular highlight), soft shadow, glass panel behind the words, highlight marker sweep, and a per-word colour override.

### B. Music intelligence (keep it real, make it smarter)
7. **Better beat and downbeat tracking:** run `beat_this` (CPJKU) offline when its checkpoint is reachable and store its downbeats. Fall back to the current librosa maps.
8. **Section detection:** structural segmentation (verse, build, drop, outro) from the self-similarity of beat-synchronous chroma and MFCCs. Arrangements then prefer whole sections and never cut in mid-phrase.
9. **Phrase-aware cuts:** scenes snap to 2-, 4- and 8-bar phrases where possible; the hero lands on the strongest section start.
10. **Stems by source separation, offline:** run Demucs once per track offline and ship the drums, bass, other and vocals stems.
    - Mix only drums under text-heavy scenes.
    - Drop to "other" in the calm moments.
    - Bring everything in on the climax.
    - Make real breakdowns and drops from the recording itself.
11. **Tempo and length fitting:** a high-quality time-stretch (phase vocoder or WSOLA in an AudioWorklet, or offline variants at ±4% and ±8%) to land an exact length without a visible join.
12. **Auto-ducking:** for voice-over (see D).
13. **"Hit points":** the person pins a moment ("the date appears here") and the remix search lands a downbeat, or the biggest lift, exactly on it.
14. **Music search by feel:**
    - Embed every track with a small audio descriptor offline (tempo, energy curve, brightness, instrumentation tags).
    - Rank by the video's needs: length, number of cuts and climax position.
    - Explain the pick in one line ("rises at 18 s, where your date lands").
15. **More real music:** curate more CC BY / CC0 tracks (Free Music Archive CC BY, OpenGameArt, Musopen public-domain recordings of classical works, Kevin MacLeod) across the moods. Add Arabic and Omani tracks especially (oud, qanun, frame drum), always credited.

### C. Picture: from pretty to cinematic
16. **A real 2.5D compositor:** each scene is a stack of depth layers (background, artwork, words, particles) with parallax under the camera, depth of field (a blur pass by depth) and light wrap.
17. **Particles as a design element:** glyph particles (Latin, Arabic, IPA) that form the title and disperse at the exit, gold dust on the beat, and confetti for the thanks videos.
18. **Shader looks per feel:**
    - film emulation (a LUT texture), halation, anamorphic streaks on highlights, light leaks timed to transitions;
    - a "paper" look (fibre texture, ink bleed) for literature-themed videos.
19. **Omani and SQU art as live layers:** the existing `../shared/js/art.js` kinds (khatam, shurfat, palms, forts, dhows, luban smoke and more) rendered and animated as backgrounds: drawn on, then breathing.
20. **Photo magic:**
    - Ken Burns with face- and saliency-aware framing (run a small saliency estimate on the canvas).
    - Duotone in theme colours.
    - A parallax depth "3D photo" from a cheap depth estimate, or simply manual foreground/background split masks.
    - Photo grids that fly in on the beat.
21. **Transitions that use the content:** a word that zooms into its own letter to reveal the next scene, a gold line that draws across and becomes the next scene's underline, a match cut on shape.

### D. Writing and voice
22. **Script writer:** from purpose and facts, offer three tone variants (formal, warm, punchy) for every line, in English and Arabic. Use a local rule-based generator from templates; no remote AI calls unless the user opts in. Lines are always checked against the layout audit before they are offered.
23. **Voice-over:** record your voice in the browser, with automatic silence trim, loudness match and a de-noise light (a spectral gate). Scenes align to phrases; the music ducks under speech.
24. **Captions:** an automatic burned-in caption style for voice-over, with word-by-word highlight, editable, and both Arabic and English.

### E. Formats, reuse and sharing
25. **One project, every shape:** the same video re-flowed to 9:16, 4:5, 1:1 and 16:9, each with layout overrides kept per format, exported in one go as a ZIP.
26. **Brand kit lock:** SCLLLT colours, fonts and marks locked; remixes never leave them.
27. **Your own templates:** save any video's look and timing and reuse it with new words.
28. **Variations:** Remix shows three playing thumbnails side by side; click one to keep it.
29. **Phone preview by QR:** open the same project on a phone (a local link with a URL hash carrying the project, or BroadcastChannel on one device) to see it at true size.
30. **Exports:** MP4 at 1080p and 4K, 30 and 60 fps; a GIF or WebM loop for the hall screens; a PNG sequence; a poster frame; and a `.sclllt.json` project file.

### F. Delight and polish
31. **Live music-reactive preview** with real-time beat lights on the timeline, and a "director's commentary" toast that explains why a cut sits where it does.
32. **Undo history as a visual strip** of thumbnails.
33. **Keyboard-first power use:** J/K/L shuttle, I/O in and out, command palette (Ctrl+K) for every action.
34. **Accessibility:** reduced-motion previews, captions, colour-contrast checks per scene (auto-fix when a theme and a photo clash), and screen-reader labels on all controls.

## 5. Algorithms worth using (with pointers)

- **Beat and downbeat tracking:** `beat_this` (CPJKU, MIT) offline; madmom-style DBN if needed. In the browser: spectral-flux onset detection plus tempo by autocorrelation (as in `audio.js`).
- **Structure:** a checkerboard novelty kernel on the self-similarity matrix of beat-synchronous chroma and MFCC (Foote), or Laplacian segmentation (McFee & Ellis).
- **Seamless joins:** beat-level feature matching (the current `jumps`), plus a cross-correlation of the waveform within ±10 ms at the join to align the phase before the equal-power crossfade.
- **Arrangement:** keep the DP or Viterbi search over (output bar, source bar) with costs for energy-arc error, join cost, loop penalty and hit points. Add section-boundary bonuses and stem-mix states.
- **Source separation:** Demucs v4 (MIT), offline only, with the stems shipped as compressed AAC.
- **Time-stretch:** WSOLA or a phase vocoder in an AudioWorklet, or offline Rubber Band variants (GPL tool, used offline only; the output audio is fine).
- **Layout:** the constraint-based auto layout already in `kinetic.js`. Overrides as deltas. The audit as a CI-style check: render every scene type, measure boxes, and fail on overlaps.
- **Saliency for photos:** a spectral-residual saliency map (Hou & Zhang), cheap on a small canvas.
- **Motion:** spring physics (critically damped) for UI and element moves; curl noise for particles; signed distance fields for shape morphs and text outlines in shaders.

## 6. Order of work

1. **On-canvas selection with move, scale and rotate,** plus the per-element layout panel (A1, A2). This is the biggest leap in control.
2. **Section detection and phrase-aware cuts, with hit points** (B8, B9, B13), and better downbeats (B7).
3. **Layers** (A3) and **emphasis on beat** (A4).
4. **Stems** (B10) and smarter **music search** with a one-line explanation (B14).
5. **Every-shape export** (E25) and **variations** (E28).
6. **Cinematic compositor:** depth layers, camera, depth of field and looks (C16, A5, C18).
7. **Voice-over and captions** (D23, D24).
8. Everything else, as time allows.

After each step:
- Run the layout audit (0 problems).
- Look at settled frames for every scene type in 9:16 and 16:9, in English and Arabic.
- Export a 30 s MP4 and check it with ffprobe.
- Play the remix at each join and listen for clicks. Programmatically, check the sample-step at the joins against the track's typical transients.
- Commit with a clear message.

## 7. Definition of done

- A first-time user makes a beat-synced, on-brand 30 s reel in under 60 seconds, and it looks directed.
- Every element can be moved, resized and restyled on the canvas, and every change can be undone and reset to auto.
- The music always ends properly, its climax lands on the chosen moment, and there are no audible joins.
- English and Arabic both look native.
- Nothing in the interface is filler, and nothing on screen overlaps or clips in any format.
- Export works in Chrome, Edge and Safari on laptops and iPad, and Instagram, TikTok and YouTube accept the files as they are.
