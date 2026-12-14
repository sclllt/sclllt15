# SCLLLT15 Motion (the animation studio)

Makes short videos for the conference: Reels and Stories (9:16), feed posts (4:5), square (1:1) and
landscape for the hall screens (16:9), in English, Arabic or both. It runs in the browser; nothing is
uploaded. Open it at `/studio/animated/` (with `npm run dev`: http://localhost:8080/studio/animated/), from the Animated tab of the library at `/studio/`,
or from the **Motion** button in the still studio.

## Using it

1. **New** shows ten ready-made videos: call for papers, days to go, last call, speaker announcement,
   I'm presenting, word of the day, thank you, photo recap, hall screen loop, or one layout to start from.
2. Click a scene to change its words, colours, artwork, motion, camera, length and the transition into
   the next scene. **Right-click** a scene, in the list, on the timeline or on the picture, for everything
   else: edit, play just this scene, motion, camera, transition, length, words leaving before the next
   scene, change the layout (keeping the words and timing), duplicate, move, delete.
3. **Drag** a scene on the timeline or in the list to move it; drag the right edge of a timeline block
   to change its length (it snaps to the beat; hold Alt to stop it). The label between two scenes in the
   list changes the transition. Drop photos anywhere to add photo scenes; drop an audio file to use it.
4. **Motion** (how the parts arrive): Calm, Rise, Words, Typewriter, Wipe, Focus pull, Pop, Count up,
   Still. **Camera** (how the whole scene moves): Still, Push in, Drift, Depth. **Transitions**: Fade,
   Slide up, Push, Wipe, Iris, Zoom, Blinds, Flash, Cut; moves get motion blur in the exported video.
5. The shape (9:16, 4:5, 1:1, 16:9), the language and, if you like, one colour theme for every scene are
   chosen at the top. Every scene reflows to the shape.
6. **Sound**: *Made here* composes original music in seven moods (Calm, Bright, Pulse, Cinematic,
   Lo-fi, Maqam in Hijaz with a frame drum, Clock), arranged around the video: a swell into each cut and
   a held chord at the end. It is ours to use anywhere. *Your file* takes any audio file, finds its beat
   and makes a credit line. **Picture and sound together**: a whoosh on every transition, words arriving
   on the beat, and how much the picture reacts to the music (the background and headline pulse with it).
   **Cut on the beat** changes the scene lengths so every cut lands on a beat.
7. **Make the video** writes an MP4 frame by frame (exact timing, usually faster than the video plays,
   with sound). Where the browser cannot do that, it records the video while it plays. A single frame
   can be saved as PNG.

Keys (press **?** for the list): Space play or pause, P play the selected scene, arrows step a frame
(Shift: a second), [ and ] previous or next scene, Enter edit the words, Ctrl+D duplicate, Delete,
Alt+arrows move the scene, M sound, L loop, Ctrl+Z and Ctrl+Shift+Z undo and redo, Ctrl+E make the
video, N new.

## How it is built

- `src/studio/animated/`, copied with the rest of `src/studio/` by `build.mjs`. It loads the engine, artwork,
  layouts, fonts, photos and conference facts from `../shared/`, so a change there reaches both studios.
- `js/motion.js`: the timeline. `renderFrame(ctx, project, t)` draws any moment; the preview and the
  export call the same function. A scene is a still-studio state plus `motion` (calm, rise, wipe, focus,
  still), `dur`, `trans` (fade, wipe, push, zoom, cut) and `transDur`. Parts enter in reading order
  (right to left in Arabic); text enters line by line in masked bands, so Arabic lines stay joined;
  backgrounds drift slowly; numbers count up.
- `js/mp4.js`: a small MP4 writer for H.264 and AAC from WebCodecs (no library). `js/export.js`: the
  frame-by-frame encoder, the capability probe and the MediaRecorder fallback.
- `js/sound.js`: the music made with Web Audio (arranged around the cuts), file import, beat finding,
  transition sounds, the final mix, and the energy curve (60 a second) the picture reacts to. The mix the
  preview plays is the same one the export writes.
- `js/reels.js`: the ready-made videos. `js/app.js`: the editor.
- The project saves itself in the browser (`localStorage`, key `sclllt15-motion`). Audio files are
  not kept between visits; photos are, unless they are too big for the browser's storage.

Checked on 14 December 2026 in Chrome: an exported MP4 read by ffprobe as H.264 High, 30 fps, with
AAC-LC 48 kHz stereo, decoding without errors. Not yet tried on a real iPad or uploaded to Instagram.
