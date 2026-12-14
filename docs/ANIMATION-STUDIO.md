# SCLLLT15 Motion (the animation studio)

Makes short videos for the conference: Reels and Stories (9:16), feed posts (4:5), square (1:1) and
landscape for the hall screens (16:9), in English, Arabic or both. It runs in the browser; nothing is
uploaded. Open it at `/animation-studio/` (with `npm run dev`: http://localhost:8080/animation-studio/),
or from the **Motion** button in the still studio.

## Using it

1. **New** shows ten ready-made videos: call for papers, days to go, last call, speaker announcement,
   I'm presenting, word of the day, thank you, photo recap, hall screen loop, or one layout to start from.
2. Click a scene on the left to change its words, colours, artwork, motion, length and the transition
   into the next scene. **Add a layout** adds any of the still studio's layouts as a scene; **Add a photo
   scene** adds a full-screen photo with a caption.
3. The shape (9:16, 4:5, 1:1, 16:9), the language and, if you like, one colour theme for every scene are
   chosen at the top. Every scene reflows to the shape.
4. **Sound**: *Made here* composes original music in five moods (Calm, Bright, Pulse, Maqam in Hijaz
   with a frame drum, Clock); it is ours to use anywhere. *Your file* takes any audio file, finds its
   beat and makes a credit line from the title, artist and licence you type in. **Cut on the beat**
   changes the scene lengths so every cut lands on a beat.
5. **Make the video** writes an MP4 frame by frame (exact timing, usually faster than the video plays,
   with sound). Where the browser cannot do that, it records the video while it plays. A single frame
   can be saved as PNG.

Keys: Space plays and pauses, the arrows step a frame (Shift: a second), Home goes to the start,
Ctrl+Z and Ctrl+Shift+Z undo and redo, N opens New.

## How it is built

- `src/animation-studio/`, copied to `dist/animation-studio/` by `build.mjs`. It loads the still studio's
  engine, artwork, layouts, fonts and conference facts from `../studio/`, so a change there reaches both.
- `js/motion.js`: the timeline. `renderFrame(ctx, project, t)` draws any moment; the preview and the
  export call the same function. A scene is a still-studio state plus `motion` (calm, rise, wipe, focus,
  still), `dur`, `trans` (fade, wipe, push, zoom, cut) and `transDur`. Parts enter in reading order
  (right to left in Arabic); text enters line by line in masked bands, so Arabic lines stay joined;
  backgrounds drift slowly; numbers count up.
- `js/mp4.js`: a small MP4 writer for H.264 and AAC from WebCodecs (no library). `js/export.js`: the
  frame-by-frame encoder, the capability probe and the MediaRecorder fallback.
- `js/sound.js`: the music made with Web Audio, file import, beat finding and the final mix.
- `js/reels.js`: the ready-made videos. `js/app.js`: the editor.
- The project saves itself in the browser (`localStorage`, key `sclllt15-motion`). Audio files are
  not kept between visits; photos are, unless they are too big for the browser's storage.

Checked on 14 December 2026 in Chrome: an exported MP4 read by ffprobe as H.264 High, 30 fps, with
AAC-LC 48 kHz stereo, decoding without errors. Not yet tried on a real iPad or uploaded to Instagram.
