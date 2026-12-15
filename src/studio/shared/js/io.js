/* SCLLLT15 Studio: files in and out. A small PDF writer (one picture per page, print sizes in mm,
   optional 3 mm bleed with crop marks), a ZIP writer (stored, no compression needed for PNG/JPG),
   saved designs in the browser (IndexedDB), and downloads. No outside libraries. */
(function (G) {
  'use strict';
  const SCL = G.SCL = G.SCL || {};
  const IO = SCL.io = {};
  const enc = s => new TextEncoder().encode(s);
  const PT = 72 / 25.4;   // points per mm

  IO.b64ToBytes = b64 => { const bin = G.atob ? G.atob(b64) : Buffer.from(b64, 'base64').toString('binary'); const u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u; };
  IO.dataUrlBytes = d => IO.b64ToBytes(d.slice(d.indexOf(',') + 1));
  function concat(parts) { let n = 0; for (const p of parts) n += p.length; const o = new Uint8Array(n); let i = 0; for (const p of parts) { o.set(p, i); i += p.length; } return o; }
  function jpegSize(b) { // read width and height from a JPEG's SOF marker
    let i = 2; while (i < b.length) { if (b[i] !== 0xFF) { i++; continue; } const m = b[i + 1], L = (b[i + 2] << 8) | b[i + 3];
      if (m >= 0xC0 && m <= 0xCF && m !== 0xC4 && m !== 0xC8 && m !== 0xCC) return { h: (b[i + 5] << 8) | b[i + 6], w: (b[i + 7] << 8) | b[i + 8] }; i += 2 + L; }
    return null;
  }
  /* pages: [{ jpeg: Uint8Array, wMm, hMm, bleedMm, marks }]. The picture covers trim plus bleed. */
  IO.pdf = function (pages, meta = {}) {
    const objs = []; const add = o => (objs.push(o), objs.length);
    const catalog = add(null), pagesId = add(null), kids = [];
    const info = add(enc(`<< /Title (${(meta.title || 'SCLLLT15').replace(/[()\\]/g, '')}) /Creator (SCLLLT15 Studio) /Producer (SCLLLT15 Studio) >>`));
    for (const p of pages) {
      const sz = jpegSize(p.jpeg) || { w: 1000, h: 1000 };
      const b = p.bleedMm || 0, slug = p.marks ? 8 : 0;
      const W = (p.wMm + 2 * b + 2 * slug) * PT, H = (p.hMm + 2 * b + 2 * slug) * PT;
      const iw = (p.wMm + 2 * b) * PT, ih = (p.hMm + 2 * b) * PT, ox = slug * PT, oy = slug * PT;
      const img = add(concat([enc(`<< /Type /XObject /Subtype /Image /Width ${sz.w} /Height ${sz.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${p.jpeg.length} >>\nstream\n`), p.jpeg, enc('\nendstream')]));
      let cs = `q ${iw.toFixed(3)} 0 0 ${ih.toFixed(3)} ${ox.toFixed(3)} ${oy.toFixed(3)} cm /Im0 Do Q\n`;
      if (p.marks) {
        // crop marks at the trim corners, kept outside the bleed
        const tx0 = (slug + b) * PT, ty0 = (slug + b) * PT, tx1 = W - tx0, ty1 = H - ty0, gap = (b + 1) * PT, len = 5 * PT;
        cs += '0.25 w 0 0 0 RG\n';
        for (const x of [tx0, tx1]) for (const y of [ty0, ty1]) {
          const sx = x === tx0 ? -1 : 1, sy = y === ty0 ? -1 : 1;
          cs += `${(x + sx * gap).toFixed(2)} ${y.toFixed(2)} m ${(x + sx * (gap + len)).toFixed(2)} ${y.toFixed(2)} l S\n`;
          cs += `${x.toFixed(2)} ${(y + sy * gap).toFixed(2)} m ${x.toFixed(2)} ${(y + sy * (gap + len)).toFixed(2)} l S\n`;
        }
      }
      const content = add(concat([enc(`<< /Length ${cs.length} >>\nstream\n`), enc(cs), enc('endstream')]));
      const tb = (slug + b) * PT;
      const box = `/MediaBox [0 0 ${W.toFixed(3)} ${H.toFixed(3)}]` + (b || slug ? ` /BleedBox [${(slug * PT).toFixed(3)} ${(slug * PT).toFixed(3)} ${(W - slug * PT).toFixed(3)} ${(H - slug * PT).toFixed(3)}] /TrimBox [${tb.toFixed(3)} ${tb.toFixed(3)} ${(W - tb).toFixed(3)} ${(H - tb).toFixed(3)}]` : '');
      kids.push(add(enc(`<< /Type /Page /Parent ${pagesId} 0 R ${box} /Resources << /XObject << /Im0 ${img} 0 R >> >> /Contents ${content} 0 R >>`)));
    }
    objs[catalog - 1] = enc(`<< /Type /Catalog /Pages ${pagesId} 0 R >>`);
    objs[pagesId - 1] = enc(`<< /Type /Pages /Kids [${kids.map(k => k + ' 0 R').join(' ')}] /Count ${kids.length} >>`);
    const parts = [enc('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n')]; let off = parts[0].length; const xref = [];
    objs.forEach((o, i) => { xref.push(off); const head = enc(`${i + 1} 0 obj\n`), tail = enc('\nendobj\n'); parts.push(head, o, tail); off += head.length + o.length + tail.length; });
    let x = `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n` + xref.map(o => String(o).padStart(10, '0') + ' 00000 n \n').join('');
    x += `trailer\n<< /Size ${objs.length + 1} /Root ${catalog} 0 R /Info ${info} 0 R >>\nstartxref\n${off}\n%%EOF\n`;
    parts.push(enc(x));
    return concat(parts);
  };

  /* ZIP (stored) */
  const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  const crc32 = b => { let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
  IO.zip = function (files) { // files: [{ name, data: Uint8Array }]
    const local = [], central = []; let off = 0;
    const d = new Date(), dt = ((d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1)) & 0xFFFF, dd = (((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate()) & 0xFFFF;
    for (const f of files) {
      const name = enc(f.name), data = f.data, crc = crc32(data);
      const h = new DataView(new ArrayBuffer(30)); h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(8, 0, true);
      h.setUint16(10, dt, true); h.setUint16(12, dd, true); h.setUint32(14, crc, true); h.setUint32(18, data.length, true); h.setUint32(22, data.length, true); h.setUint16(26, name.length, true); h.setUint16(28, 0, true);
      local.push(new Uint8Array(h.buffer), name, data);
      const c = new DataView(new ArrayBuffer(46)); c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true); c.setUint16(10, 0, true);
      c.setUint16(12, dt, true); c.setUint16(14, dd, true); c.setUint32(16, crc, true); c.setUint32(20, data.length, true); c.setUint32(24, data.length, true); c.setUint16(28, name.length, true); c.setUint32(42, off, true);
      central.push(new Uint8Array(c.buffer), name);
      off += 30 + name.length + data.length;
    }
    const cd = concat(central), e = new DataView(new ArrayBuffer(22));
    e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, cd.length, true); e.setUint32(16, off, true);
    return concat([...local, cd, new Uint8Array(e.buffer)]);
  };
  IO.crc32 = crc32;

  /* canvas to bytes */
  IO.canvasBytes = function (cv, type = 'image/png', q = 0.92) {
    if (cv.toBuffer) return Promise.resolve(new Uint8Array(cv.toBuffer(type === 'image/jpeg' ? 'image/jpeg' : 'image/png', type === 'image/jpeg' ? Math.round(q * 100) : undefined)));
    return new Promise((res, rej) => cv.toBlob(b => b ? b.arrayBuffer().then(a => res(new Uint8Array(a))) : rej(new Error('Your browser could not make the picture. Try a smaller size.')), type, q));
  };
  IO.download = function (bytes, name, type) {
    const blob = bytes instanceof Blob ? bytes : new Blob([bytes], { type: type || 'application/octet-stream' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
  };
  IO.slug = s => String(s || 'design').normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^\w؀-ۿ]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'design';

  /* saved projects (IndexedDB), with a localStorage fallback for very old browsers. Projects have kind
     'static' (older records have no kind); 'animated' records come from the retired motion studio and are only
     offered as a backup. The media store held that studio's music and is kept so those backups stay whole. */
  const DB = 'scllt15-studio', STORE = 'designs', MEDIA = 'media';
  let dbp = null;
  function db() {
    if (dbp) return dbp;
    dbp = new Promise((res, rej) => { if (!G.indexedDB) return rej(new Error('no idb')); const r = G.indexedDB.open(DB, 2);
      r.onupgradeneeded = () => { const d = r.result; if (!d.objectStoreNames.contains(STORE)) d.createObjectStore(STORE, { keyPath: 'id' }); if (!d.objectStoreNames.contains(MEDIA)) d.createObjectStore(MEDIA, { keyPath: 'id' }); };
      r.onsuccess = () => { const d = r.result; d.onversionchange = () => { d.close(); dbp = null; }; res(d); }; r.onerror = () => rej(r.error);
      // an older studio tab holds the old version open: wait for it, and ask the person to close it
      r.onblocked = () => { try { G.dispatchEvent(new G.CustomEvent('sclstudio:blocked')); } catch (e) { } }; });
    dbp.catch(() => { dbp = null; });
    return dbp;
  }
  function tx(mode, f, store = STORE) { return db().then(d => new Promise((res, rej) => { const t = d.transaction(store, mode), s = t.objectStore(store), r = f(s); t.oncomplete = () => res(r && r.result); t.onerror = () => rej(t.error); t.onabort = () => rej(t.error || new Error('aborted')); })); }
  const lsAll = () => JSON.parse(localStorage.getItem(DB) || '{}');
  const kindOf = r => r.kind || 'static';
  IO.saveDesign = rec => tx('readwrite', s => s.put(rec)).catch(() => { const all = lsAll(); all[rec.id] = rec; localStorage.setItem(DB, JSON.stringify(all)); });
  IO.listDesigns = kind => tx('readonly', s => s.getAll()).catch(() => Object.values(lsAll()))
    .then(r => (r || []).filter(x => !kind || kindOf(x) === kind).sort((a, b) => b.updated - a.updated));
  IO.getDesign = id => tx('readonly', s => s.get(id)).catch(() => lsAll()[id]);
  IO.deleteDesign = id => tx('readwrite', s => s.delete(id)).catch(() => { const all = lsAll(); delete all[id]; localStorage.setItem(DB, JSON.stringify(all)); });
  IO.kindOf = kindOf;
  IO.uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  /* people's own media (music): { id, name, type, data: ArrayBuffer, meta } */
  IO.saveMedia = rec => tx('readwrite', s => s.put(rec), MEDIA);
  IO.bytesToB64 = u8 => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return G.btoa(s); };
  IO.listMedia = () => tx('readonly', s => s.getAll(), MEDIA).then(r => (r || []).sort((a, b) => (b.added || 0) - (a.added || 0))).catch(() => []);
  IO.deleteMedia = id => tx('readwrite', s => s.delete(id), MEDIA);
  /* ask the browser not to clear these when space runs short, and say how much is used */
  IO.persist = () => (navigator.storage && navigator.storage.persist ? navigator.storage.persist() : Promise.resolve(false)).catch(() => false);
  IO.usage = () => (navigator.storage && navigator.storage.estimate ? navigator.storage.estimate() : Promise.resolve(null)).catch(() => null);

  /* read an uploaded file as a data address (photos are shrunk to keep saved designs small) */
  IO.readImage = function (file, max = 2400) {
    return new Promise((res, rej) => {
      const fr = new FileReader(); fr.onerror = () => rej(fr.error);
      fr.onload = () => { const img = new Image(); img.onload = () => {
        const s = Math.min(1, max / Math.max(img.width, img.height)); if (s >= 1 && file.size < 1.5e6) return res(fr.result);
        const c = document.createElement('canvas'); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        res(c.toDataURL(file.type === 'image/png' ? 'image/png' : 'image/jpeg', 0.9)); }; img.onerror = () => rej(new Error('That file is not a picture this browser can open.')); img.src = fr.result; };
      fr.readAsDataURL(file);
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
