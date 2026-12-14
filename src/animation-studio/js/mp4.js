/* SCLLLT15 Motion: a small MP4 writer (ISO base media file format) for H.264 video and AAC audio coming
   out of WebCodecs. Everything is held in memory and written once, with the index (moov) before the data,
   so the file starts playing straight away. Written for this project; no library. */
(function (G) {
  'use strict';
  const enc = new TextEncoder();
  const u8 = n => [n & 255], u16 = n => [(n >> 8) & 255, n & 255], u32 = n => [(n >>> 24) & 255, (n >> 16) & 255, (n >> 8) & 255, n & 255];
  const s32 = n => u32(n < 0 ? (n + 0x100000000) >>> 0 : n);
  const str = s => [...enc.encode(s)];
  const fixed16 = n => u32(Math.round(n * 65536));
  const MATRIX = [0x00010000, 0, 0, 0, 0x00010000, 0, 0, 0, 0x40000000].flatMap(u32);

  /* a box is [size][type][payload]; payload parts may be arrays of bytes, Uint8Arrays or other boxes */
  function box(type, ...parts) {
    const flat = []; let len = 8;
    for (const p of parts) { const a = p instanceof Uint8Array ? p : Uint8Array.from(p.flat ? p.flat(Infinity) : p); flat.push(a); len += a.length; }
    const out = new Uint8Array(len); out.set(u32(len), 0); out.set(str(type), 4);
    let o = 8; for (const a of flat) { out.set(a, o); o += a.length; }
    return out;
  }
  const full = (type, v, flags, ...parts) => box(type, [v, ...u32(flags).slice(1)], ...parts);

  /* MPEG-4 descriptors use a length written 7 bits at a time */
  const desc = (tag, bytes) => { const n = bytes.length; return [tag, 0x80 | ((n >> 21) & 127), 0x80 | ((n >> 14) & 127), 0x80 | ((n >> 7) & 127), n & 127, ...bytes]; };

  function stbl(t, entry) {
    const n = t.samples.length;
    // decode times are evenly spaced; when presentation order differs (B-frames), ctts carries the offset
    const deltas = []; for (let i = 0; i < n; i++) { const d = t.samples[i].dur; if (deltas.length && deltas[deltas.length - 1][1] === d) deltas[deltas.length - 1][0]++; else deltas.push([1, d]); }
    let dts = 0; const offs = t.samples.map(s => { const o = s.pts - dts; dts += s.dur; return o; });
    const parts = [
      full('stsd', 0, 0, u32(1), entry),
      full('stts', 0, 0, u32(deltas.length), deltas.flatMap(([c, d]) => [...u32(c), ...u32(d)]))
    ];
    if (offs.some(o => o !== 0)) parts.push(full('ctts', 1, 0, u32(n), offs.flatMap(o => [...u32(1), ...s32(o)])));
    if (t.video) { const keys = t.samples.map((s, i) => s.key ? i + 1 : 0).filter(Boolean); parts.push(full('stss', 0, 0, u32(keys.length), keys.flatMap(u32))); }
    parts.push(full('stsc', 0, 0, u32(1), u32(1), u32(n), u32(1)));
    parts.push(full('stsz', 0, 0, u32(0), u32(n), t.samples.flatMap(s => u32(s.data.length))));
    parts.push(full('stco', 0, 0, u32(1), u32(t.offset)));
    return box('stbl', ...parts);
  }

  function trak(t, id, movieScale) {
    const durT = t.samples.reduce((a, s) => a + s.dur, 0), durM = Math.round(durT / t.scale * movieScale);
    const tkhd = full('tkhd', 0, 3, u32(0), u32(0), u32(id), u32(0), u32(durM), u32(0), u32(0), u16(0), u16(0), u16(t.video ? 0 : 0x0100), u16(0), MATRIX, fixed16(t.video ? t.w : 0), fixed16(t.video ? t.h : 0));
    const mdhd = full('mdhd', 0, 0, u32(0), u32(0), u32(t.scale), u32(durT), u16(0x55c4), u16(0));
    const hdlr = full('hdlr', 0, 0, u32(0), str(t.video ? 'vide' : 'soun'), u32(0), u32(0), u32(0), str(t.video ? 'SCLLLT15 video\0' : 'SCLLLT15 sound\0'));
    const head = t.video ? full('vmhd', 0, 1, u16(0), u16(0), u16(0), u16(0)) : full('smhd', 0, 0, u16(0), u16(0));
    const dinf = box('dinf', full('dref', 0, 0, u32(1), full('url ', 0, 1)));
    let entry;
    if (t.video) {
      entry = box('avc1', new Array(6).fill(0), u16(1), new Array(16).fill(0), u16(t.w), u16(t.h), u32(0x00480000), u32(0x00480000), u32(0), u16(1),
        [8, ...str('SCLLLT15'), ...new Array(23).fill(0)], u16(0x0018), u16(0xffff), box('avcC', t.desc));
    } else {
      const asc = [...t.desc];
      const dcd = desc(0x04, [0x40, 0x15, 0, 0, 0, ...u32(t.bitrate), ...u32(t.bitrate), ...desc(0x05, asc)]);
      const es = desc(0x03, [...u16(2), 0, ...dcd, ...desc(0x06, [0x02])]);
      entry = box('mp4a', new Array(6).fill(0), u16(1), u32(0), u32(0), u16(t.channels), u16(16), u16(0), u16(0), u32(t.rate * 65536 >>> 0), full('esds', 0, 0, es));
    }
    return { box: box('trak', tkhd, box('mdia', mdhd, hdlr, box('minf', head, dinf, stbl(t, entry)))), durM };
  }

  /* tracks: [{ video:true, w, h, scale, desc, samples:[{data, dur, pts, key}] }, { video:false, rate, channels, scale, desc, bitrate, samples }] */
  G.MP4 = function write(tracks) {
    const movieScale = 1000, ftyp = box('ftyp', str('isom'), u32(512), str('isom'), str('iso2'), str('avc1'), str('mp41'));
    const build = () => {
      const traks = tracks.map((t, i) => trak(t, i + 1, movieScale));
      const mvhd = full('mvhd', 0, 0, u32(0), u32(0), u32(movieScale), u32(Math.max(...traks.map(x => x.durM))), u32(0x00010000), u16(0x0100), new Array(10).fill(0), MATRIX, new Array(24).fill(0), u32(tracks.length + 1));
      return box('moov', mvhd, ...traks.map(x => x.box));
    };
    // the chunk offsets depend on the size of moov, which does not change when the offsets do
    tracks.forEach(t => t.offset = 0);
    const moovSize = build().length, dataLen = tracks.reduce((a, t) => a + t.samples.reduce((b, s) => b + s.data.length, 0), 0);
    let o = ftyp.length + moovSize + 8;
    for (const t of tracks) { t.offset = o; o += t.samples.reduce((b, s) => b + s.data.length, 0); }
    const moov = build();
    const out = new Uint8Array(ftyp.length + moov.length + 8 + dataLen);
    out.set(ftyp, 0); out.set(moov, ftyp.length);
    let p = ftyp.length + moov.length; out.set(u32(dataLen + 8), p); out.set(str('mdat'), p + 4); p += 8;
    for (const t of tracks) for (const s of t.samples) { out.set(s.data, p); p += s.data.length; }
    return new Blob([out], { type: 'video/mp4' });
  };
})(window);
