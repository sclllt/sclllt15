/* SCLLLT15 Motion: making the video file. Frame by frame through WebCodecs into an MP4 (exact timing,
   usually faster than real time); where that is missing, a real-time recording of the canvas with
   MediaRecorder. The picture comes from draw(t), which paints a frame into the canvas given; the sound is
   the mix already made (audio.js), encoded alongside. */
(function (G) {
  'use strict';
  const X = G.MOTION_EXPORT = {};
  const AVC = ['avc1.640028', 'avc1.4d0028', 'avc1.42e028', 'avc1.640033', 'avc1.42001f'];

  /* what this browser can do, worked out once per size */
  X.probe = async function (w, h, fps) {
    const out = { webcodecs: false, codec: null, aac: false, recorder: null };
    if (G.VideoEncoder && G.VideoFrame) {
      for (const codec of AVC) {
        try { const r = await VideoEncoder.isConfigSupported({ codec, width: w, height: h, bitrate: 8e6, framerate: fps, avc: { format: 'avc' } }); if (r.supported) { out.webcodecs = true; out.codec = codec; break; } } catch (e) { }
      }
    }
    if (G.AudioEncoder) { try { const r = await AudioEncoder.isConfigSupported({ codec: 'mp4a.40.2', sampleRate: 48000, numberOfChannels: 2, bitrate: 192000 }); out.aac = !!r.supported; } catch (e) { } }
    if (G.MediaRecorder) for (const t of ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm']) if (MediaRecorder.isTypeSupported(t)) { out.recorder = t; break; }
    return out;
  };

  /* frame-exact MP4. o: { canvas, draw(t), total, fps, codec, audio (AudioBuffer), onProgress, cancelled } */
  X.mp4 = async function (o) {
    const cv = o.canvas, W = cv.width, H = cv.height, fps = o.fps || 30, n = Math.max(1, Math.round(o.total * fps));
    const vt = { video: true, w: W, h: H, scale: 90000, samples: [], desc: null };
    let err = null;
    const ve = new VideoEncoder({
      output: (chunk, meta) => { if (meta && meta.decoderConfig && meta.decoderConfig.description && !vt.desc) vt.desc = new Uint8Array(meta.decoderConfig.description);
        const data = new Uint8Array(chunk.byteLength); chunk.copyTo(data);
        vt.samples.push({ data, pts: Math.round(chunk.timestamp * 9 / 100), dur: Math.round(90000 / fps), key: chunk.type === 'key' }); },
      error: e => { err = e; }
    });
    ve.configure({ codec: o.codec, width: W, height: H, bitrate: o.bitrate || Math.round(W * H * fps * 0.16), framerate: fps, avc: { format: 'avc' }, latencyMode: 'quality' });
    for (let i = 0; i < n; i++) {
      if (o.cancelled && o.cancelled()) { try { ve.close(); } catch (e) { } throw new Error('cancelled'); }
      if (err) throw err;
      o.draw(i / fps);
      const vf = new VideoFrame(cv, { timestamp: Math.round(i * 1e6 / fps), duration: Math.round(1e6 / fps) });
      ve.encode(vf, { keyFrame: i % (fps * 2) === 0 }); vf.close();
      while (ve.encodeQueueSize > 6) await new Promise(r => setTimeout(r, 4));
      if (i % 3 === 0) { o.onProgress && o.onProgress(i / n * (o.audio ? 0.94 : 1)); await new Promise(r => setTimeout(r, 0)); }
    }
    await ve.flush(); ve.close();
    if (err) throw err;
    const tracks = [vt];
    if (o.audio) tracks.push(await aac(o.audio));
    o.onProgress && o.onProgress(1);
    return G.MP4(tracks);
  };

  /* AudioBuffer (already mixed to the video's length) to AAC samples */
  async function aac(buf) {
    const rate = buf.sampleRate, ch = Math.min(2, buf.numberOfChannels);
    const t = { video: false, rate, channels: 2, scale: rate, samples: [], desc: null, bitrate: 192000 };
    let err = null, n = 0;
    const ae = new AudioEncoder({
      output: (chunk, meta) => { if (meta && meta.decoderConfig && meta.decoderConfig.description && !t.desc) t.desc = new Uint8Array(meta.decoderConfig.description);
        const data = new Uint8Array(chunk.byteLength); chunk.copyTo(data); t.samples.push({ data, pts: n * 1024, dur: 1024 }); n++; },
      error: e => { err = e; }
    });
    ae.configure({ codec: 'mp4a.40.2', sampleRate: rate, numberOfChannels: 2, bitrate: t.bitrate });
    const L = buf.getChannelData(0), R = buf.getChannelData(ch > 1 ? 1 : 0), step = 4096;
    for (let i = 0; i < buf.length; i += step) {
      const len = Math.min(step, buf.length - i), d = new Float32Array(len * 2);
      d.set(L.subarray(i, i + len), 0); d.set(R.subarray(i, i + len), len);
      const ad = new AudioData({ format: 'f32-planar', sampleRate: rate, numberOfFrames: len, numberOfChannels: 2, timestamp: Math.round(i / rate * 1e6), data: d });
      ae.encode(ad); ad.close();
    }
    await ae.flush(); ae.close();
    if (err) throw err;
    if (!t.desc) { // AudioSpecificConfig for AAC-LC, worked out by hand when the encoder does not give one
      const idx = [96000, 88200, 64000, 48000, 44100, 32000, 24000, 22050, 16000, 12000, 11025, 8000].indexOf(rate);
      t.desc = new Uint8Array([(2 << 3) | (idx >> 1), ((idx & 1) << 7) | (2 << 3)]);
    }
    return t;
  }

  /* real time: play into the canvas and record it, with the sound from Web Audio */
  X.record = async function (o) {
    const cv = o.canvas, fps = o.fps || 30;
    o.draw(0);
    const stream = cv.captureStream(fps);
    let ac = null, src = null;
    if (o.audio) { ac = new AudioContext({ sampleRate: o.audio.sampleRate }); const dest = ac.createMediaStreamDestination(); src = ac.createBufferSource(); src.buffer = o.audio; src.connect(dest); dest.stream.getAudioTracks().forEach(t => stream.addTrack(t)); }
    const rec = new MediaRecorder(stream, { mimeType: o.mime, videoBitsPerSecond: Math.round(cv.width * cv.height * fps * 0.16) }), parts = [];
    rec.ondataavailable = e => e.data.size && parts.push(e.data);
    const done = new Promise(r => rec.onstop = r);
    rec.start(250); const t0 = performance.now(); if (src) src.start();
    await new Promise(res => { const tick = () => { const t = (performance.now() - t0) / 1000;
      if (t >= o.total || (o.cancelled && o.cancelled())) return res();
      o.draw(t); o.onProgress && o.onProgress(t / o.total); requestAnimationFrame(tick); }; tick(); });
    rec.stop(); await done; if (ac) ac.close();
    if (o.cancelled && o.cancelled()) throw new Error('cancelled');
    o.onProgress && o.onProgress(1);
    return new Blob(parts, { type: o.mime.split(';')[0] });
  };

  /* one frame as a PNG */
  X.png = function (o) { o.draw(o.t || 0); return new Promise(r => o.canvas.toBlob(r, 'image/png')); };
})(window);
