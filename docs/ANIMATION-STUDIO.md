# SCLLLT15 Motion (the animation studio)

Makes short videos for the conference: Reels and Stories (9:16), feed posts (4:5), square (1:1) and
landscape (16:9), in English or Arabic. It runs in the browser; nothing is uploaded. Open it at
`/studio/animated/` (with `npm run dev`: http://localhost:8080/studio/animated/), from the Animated tab
of the library at `/studio/`, or from the Motion link in the still studio.

## Using it

1. **The wizard** (New, or N) asks four things:
   - what the video is for: call for papers, last call, days to go, speaker announcement, I'm presenting,
     welcome to Oman, photo recap, thank you, save the date, or your own lines;
   - its shape and length (15, 30, 45 or 60 seconds) and its language;
   - its words and photos, already written from the conference's facts (change anything; put `*stars*`
     around words to make them gold; untick optional scenes);
   - its feel: Epic, Uplifting, Omani heritage, Energetic, or Calm and elegant, and the music (chosen for
     you, picked from the library, or none).
   **Make my video** writes the scenes, remixes the music to them and plays the result.
2. **Remix** (R) draws a new take from the same feel: another cut of the music, other backgrounds, word
   moves and transitions. Your words, scenes and track stay. Undo brings the last take back.
3. **The editor.** Scenes on the left; the picture, the timeline and the music under it; on the right the
   selected scene (**Scene**), the whole video's **Look** and the **Music**.
   - Scene: its kind, words, photo, how the words move (Rise, Swirl in, Punch on the beat, One word at a
     time, Assemble, Trailer, Gold sweep, Words, Typewriter, Flicker), its moving background (Swirl, Gold
     galaxy, Silk, Light rays, Ink, Aurora, Soft colour, Dunes, Star tunnel, Plain, Photo), the transition
     into the next scene (Swirl, Liquid, Gold burn, Zoom punch, Whip pan, Push up, Ripple, Star iris,
     Kaleidoscope, Glitch, Flash, Fade, Cut), its length in bars, and whether it is **the climax**.
   - Look: the feel, the colours, the type, glow, film grain, vignette, the flash on the climax, and the
     SCLLLT15 line at the top.
   - Music: what is playing and its credit (Copy the credit), the shape of the remix, Another cut, Cut on
     the beat, volumes, how much the picture reacts, the library (listen to the strongest part of any
     track), and your own music file.
   Right-click a scene (in the list or on the timeline) for everything else; drag scenes in the list to
   reorder them and drag the right edge of a timeline block to change its length. Drop photos on the page
   to add photo scenes, or an audio file to use it as the music.
4. **Make the video** (Ctrl+E) writes an MP4 frame by frame (exact timing, usually faster than the video
   plays, with sound) or, where the browser cannot, records it while it plays. A frame can be saved as
   PNG. The dialog lists the credits to put in the caption.

Keys (press **?**): Space, arrows (Shift: a second), Home/End, [ and ], R remix, N new, Ctrl+D,
Delete, Alt+arrows, M, L, Ctrl+Z / Ctrl+Shift+Z, Ctrl+E.

## How the music works

The library (`music/`) is 39 real recordings: Kevin MacLeod (incompetech, CC BY 4.0), Alexander
Nakarada (CC BY 4.0) and OpenGameArt composers (CC BY 3.0 and CC0). Credits: `docs/STUDIO-CREDITS.md`.
Each track was loudness-matched to -14 LUFS and mapped offline by `tools/music/analyze.py` (librosa):
its beats and bars, how big each bar is, how much each bar rises over the ones before it, and the
**joins**: pairs of bars where one can follow the other without a seam you hear (compared beat by beat
on timbre, harmony and loudness).

For a video, every scene lasts whole bars, so every cut lands on a downbeat. The remix (`audio.js`,
`arrange`) is a search over the bars: it starts at the track's start, takes exactly as many bars as the
scenes need, follows a shape (rise to the climax, big all the way, slow build, gentle), puts the biggest
rise of the music on the first bar of the scene marked as the climax, and ends on the track's own last
bars and ring-out. When the joins cannot reach the ending, it ends on a big bar with a hit and a reverb
tail instead. The mix then adds what an editor would: the music dips and closes before the climax and
opens on it, a reversed swell made from the climax's own first beat leads into it, an impact lands on it,
whooshes sit under the transitions, ticks and pops under words that land on the beat. Nothing is
synthesised. People's own music is mapped in the browser in the same way (beats, bars, joins).

## How it is built

- `js/gl.js`: WebGL2. Background shaders in the theme's colours, transition shaders, and a finishing pass
  (glow from the bright parts at a quarter size, grain, vignette, colour fringing and a zoom on the beat
  and the climax).
- `js/kinetic.js`: the words and shapes of each scene on a transparent 2D canvas: the scene kinds, their
  layout for each shape, the word moves, the mark, rings, arches and the brand line. Arabic moves by word
  or line, so its letters stay joined.
- `js/render.js`: `plan(project, remix)` is the timeline (cuts on bars, transitions centred on their
  cuts); `player(canvas).frame(project, t, …)` draws any moment. The preview, the thumbnails and the
  export all use it.
- `js/audio.js`: the library, the maps, `arrange` (the remix), `render` (the mix), and the curves the
  picture reacts to.
- `js/director.js`: the purposes, the feels, `script` (the wizard's answers to scenes and bars),
  `dress` and `remix` (looks drawn from a feel) and `music` (remix, plan and mix for a project).
- `js/app.js`: the wizard and the editor. `js/export.js` + `js/mp4.js`: MP4 through WebCodecs.
- `js/motion.js`: the first motion engine, kept so projects made with it still open (their scenes become
  still-studio layout scenes) and for the library's still-layout previews.
- Projects save in the browser's IndexedDB with the studio library (kind `animated`, `v: 2`); your own
  music is kept there too, and included in backups made from the library.

To add or change music: put the files in a folder, add them to `tools/music/manifest.json` (id, file,
title, artist, mood, licence, licence_url, source, credit, desc) and run
`python tools/music/analyze.py SRC_DIR src/studio/animated/music tools/music/manifest.json`
(needs ffmpeg and librosa; uses beat_this for beats and downbeats when it is installed).

Checked on 14 December 2026 in headless Chrome: the wizard from start to a playing video in about 4 s;
a 29 s reel exported in 3.5 s at 540 × 960, read by ffprobe as H.264 with AAC and decoding without
errors; the remix tested on every track at 15, 30 and 60 s, landing the climax on the hero bar. Not yet
tried on a real iPad, Safari or Instagram.
