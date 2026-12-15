// Local preview server for the SCLLLT15 site. No packages needed (Node 18 or newer).
//   npm run dev          build, serve on http://localhost:8080, rebuild and reload the browser when src/ changes
//   node dev.mjs 3000    the same on another port
//   flags: --open (open the browser), --no-watch (serve only)
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { watch, readdirSync, statSync } from 'node:fs';
import { spawn, execFile } from 'node:child_process';
import { join, normalize, extname, dirname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const DIST = join(here, 'dist');
const args = process.argv.slice(2);
const WATCH = !args.includes('--no-watch');
const OPEN = args.includes('--open');
let port = Number(args.find(a => /^\d+$/.test(a))) || Number(process.env.PORT) || 8080;

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.woff': 'font/woff',
  '.txt': 'text/plain; charset=utf-8', '.xml': 'application/xml', '.pdf': 'application/pdf',
  '.pptx': 'application/vnd.openxmlformats-officedocument.presentationml.presentation'
};

// ---------- build ----------
let building = null, again = false;
function build() {
  if (building) { again = true; return building; }
  const t = Date.now();
  building = new Promise(done => {
    const p = spawn(process.execPath, [join(here, 'build.mjs')], { cwd: here, stdio: ['ignore', 'pipe', 'pipe'] });
    let err = '';
    p.stdout.on('data', d => process.stdout.write(d));
    p.stderr.on('data', d => { err += d; });
    p.on('close', code => {
      if (code === 0) { console.log(`  rebuilt in ${Date.now() - t} ms`); reloadAll(); }
      else console.error(`\n  Build failed, still showing the last good version:\n${err.trim().split('\n').slice(0, 8).join('\n')}\n`);
      building = null; done(code === 0);
      if (again) { again = false; build(); }
    });
  });
  return building;
}

// ---------- live reload ----------
const clients = new Set();
function reloadAll() { for (const res of clients) res.write('data: reload\n\n'); }
const RELOAD = `<script>(function(){var s=new EventSource('/__reload');s.onmessage=function(){location.reload()};})();</script>`;

// ---------- server ----------
async function send(res, file, status = 200) {
  let body = await readFile(file);
  const type = TYPES[extname(file).toLowerCase()] || 'application/octet-stream';
  if (WATCH && type.startsWith('text/html')) body = Buffer.from(body.toString('utf8').replace(/<\/body>/i, RELOAD + '</body>'));
  res.writeHead(status, { 'Content-Type': type, 'Cache-Control': 'no-store' });
  res.end(body);
}
const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://localhost');
    if (url.pathname === '/__reload') {
      res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store', Connection: 'keep-alive' });
      res.write(': connected\n\n'); clients.add(res); req.on('close', () => clients.delete(res));
      return;
    }
    let rel = decodeURIComponent(url.pathname);
    if (rel.endsWith('/')) rel += 'index.html';
    const file = normalize(join(DIST, rel));
    if (file !== DIST && !file.startsWith(DIST + sep)) { res.writeHead(403); return res.end('Forbidden'); }
    const s = await stat(file).catch(() => null);
    if (s && s.isFile()) return await send(res, file);
    if (s && s.isDirectory()) { res.writeHead(301, { Location: url.pathname + '/' }); return res.end(); }
    const html = await stat(file + '.html').catch(() => null);
    if (html) return await send(res, file + '.html');
    return await send(res, join(DIST, '404.html'), 404);
  } catch (e) {
    // a request that lands while dist/ is being rebuilt finds nothing: answer it, never crash the server
    if (!res.headersSent) res.writeHead(e.code === 'ENOENT' ? 404 : 500, { 'Content-Type': 'text/plain' });
    res.end(e.code === 'ENOENT' ? 'Not found (the site may be rebuilding: reload in a moment)' : 'Server error: ' + e.message);
  }
});

function listen() {
  server.once('error', e => {
    if (e.code === 'EADDRINUSE' && port < 8100) { port++; listen(); }
    else { console.error(e.message); process.exit(1); }
  });
  server.listen(port, () => {
    const url = `http://localhost:${port}/`;
    console.log(`\n  SCLLLT15 site running at ${url}`);
    console.log(WATCH ? '  Edit anything in src/ and the browser reloads by itself. Press Ctrl+C to stop.\n' : '  Press Ctrl+C to stop.\n');
    if (OPEN) openBrowser(url);
  });
}
function openBrowser(url) {
  const cmd = process.platform === 'win32' ? ['cmd', ['/c', 'start', '', url]] : process.platform === 'darwin' ? ['open', [url]] : ['xdg-open', [url]];
  execFile(cmd[0], cmd[1], () => {});
}

// ---------- watch src/ and build.mjs ----------
function watchSources() {
  let timer;
  const kick = (_, name) => {
    if (name && /(^|[\\/])\.|~$|\.swp$/.test(String(name))) return;   // editor temp files
    clearTimeout(timer); timer = setTimeout(build, 120);
  };
  watch(join(here, 'build.mjs'), kick);
  try { watch(join(here, 'src'), { recursive: true }, kick); }
  catch {
    // older Node on Linux has no recursive watch: watch each folder
    const walk = d => { watch(d, kick); for (const f of readdirSync(d)) { const p = join(d, f); if (statSync(p).isDirectory()) walk(p); } };
    walk(join(here, 'src'));
  }
}

const ok = await build();
if (!ok) { console.error('  Fix the error above, then run it again.'); process.exit(1); }
listen();
if (WATCH) watchSources();
