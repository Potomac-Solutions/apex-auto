// A Potomac Solutions preview: a visitor's own business on this demo, from a link that
// potomac.solutions/your-place/ made. The same file is in every demo app.
//
// The link is this app's address plus ?preview=<token>. The token is signed by potomac.solutions
// and expires (24 hours by default). This server checks it with potomac.solutions, keeps it in a
// cookie so every page and the back office show the visitor's business, and drops it when it
// expires or the visitor presses "Show the original". Nothing else changes: the demo's own data,
// sign-ins and orders are the same for everyone, and nothing the visitor does is sent anywhere.
//
// How it fits in, in each app:
//   1. The objects that hold the business's words are wrapped: `previewable('shop', shop)`.
//      Inside a preview request, reading `shop.name` gives the visitor's name; otherwise the demo's.
//   2. The server runs every request through `withPreview(req, res, handle)`.
//   3. `configurePreview({ overrides, css })` says, for this app, which words and colours change.
// HTML pages get a banner at the top and a stylesheet with the business's colour; everything is
// escaped, never put in as markup.
import { AsyncLocalStorage } from 'node:async_hooks';

const current = new AsyncLocalStorage();
const COOKIE = 'potomac_preview';
const TOKEN = /^[\w-]{16}\.[0-9a-z]{1,10}\.[\w-]{22}$/;
const API = process.env.PREVIEW_API || 'https://potomac.solutions/api/preview';

let settings = { overrides: () => ({}), css: () => '' };

/** This app's mapping from a preview ({ business, copy }) to its own words and colours. */
export function configurePreview({ overrides, css }) {
  settings = { overrides: overrides ?? settings.overrides, css: css ?? settings.css };
}

/** The preview this request is showing, or null. */
export const activePreview = () => current.getStore()?.preview ?? null;

const isPlain = (value) => value !== null && typeof value === 'object' && !Array.isArray(value) && Object.getPrototypeOf(value) === Object.prototype;

function layer(base, path) {
  // The target is an unfrozen copy, so a frozen config can still answer with a preview's words.
  return new Proxy({ ...base }, {
    get(_, key) {
      const value = base[key];
      if (typeof key === 'symbol') return value;
      let over = current.getStore()?.overrides;
      for (const part of [...path, key]) over = over?.[part];
      if (over === undefined) return value; // nothing changes here: the real object, which clones and compares as usual
      if (!isPlain(over)) return over;
      return isPlain(value) ? layer(value, [...path, key]) : value;
    },
    has: (_, key) => key in base,
    ownKeys: () => Reflect.ownKeys(base),
    getOwnPropertyDescriptor: (_, key) => {
      const found = Object.getOwnPropertyDescriptor(base, key);
      return found && { ...found, configurable: true, writable: true };
    },
    // The app's own settings (saved from its admin) still write through to the real object.
    set: (_, key, value) => { base[key] = value; return true; },
  });
}

/** Wrap a config object so a preview request reads the visitor's words from it. */
export const previewable = (name, base) => layer(base, [name]);

export const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

// ---- Fetching and remembering previews ----------------------------------------------------

const cache = new Map();
async function load(token) {
  const hit = cache.get(token);
  if (hit && hit.until > Date.now()) return hit.data;
  let data = null;
  try {
    const response = await fetch(`${API}?t=${encodeURIComponent(token)}`, { signal: AbortSignal.timeout(4000) });
    const body = response.ok ? await response.json() : null;
    if (body?.ok && body.business && body.copy) data = body;
  } catch {
    // potomac.solutions unreachable: show the demo as it is, and ask again in a minute.
  }
  if (cache.size > 300) cache.delete(cache.keys().next().value);
  cache.set(token, { data, until: Date.now() + (data ? 5 : 1) * 60_000 });
  return data;
}

const readCookie = (req) => (req.headers.cookie || '').split(/;\s*/).map((pair) => pair.split('=')).find(([name]) => name === COOKIE)?.[1] ?? '';
const secure = (req) => String(req.headers['x-forwarded-proto'] || '').startsWith('https');
const cookie = (req, value, maxAge) => `${COOKIE}=${value}; Path=/; Max-Age=${maxAge}; HttpOnly; SameSite=Lax${secure(req) ? '; Secure' : ''}`;

// ---- The banner and the colours ----------------------------------------------------------

const BANNER_CSS = `.potomac-preview{position:relative;z-index:1000;display:flex;flex-wrap:wrap;gap:.3rem .8rem;align-items:center;justify-content:center;padding:.55rem 1rem;background:#111;color:#fff;font:500 .85rem/1.4 system-ui,sans-serif;text-align:center}
.potomac-preview a{color:#fff}.potomac-preview .off{font-weight:700;padding:.15rem .7rem;border:1px solid #fff;border-radius:999px;text-decoration:none}`;

function banner(data) {
  const until = new Date(data.expires).toLocaleString('en-US', { weekday: 'short', hour: 'numeric', minute: '2-digit', timeZone: 'America/New_York' });
  return `<div class="potomac-preview" role="note"><span>A first-draft preview of <b>${escapeHtml(data.business.name)}</b> by <a href="https://potomac.solutions/your-place/">Potomac Solutions</a>, until ${escapeHtml(until)}. The demo's own orders and sign-ins are the same for everyone.</span><a class="off" href="/preview/off">Show the original</a></div>`;
}

/** `#1f5f8b` → `31 95 139`, for apps that keep a colour as an rgb() triple. */
export function rgb(hex) {
  const n = parseInt(String(hex).replace('#', ''), 16);
  return `${(n >> 16) & 255} ${(n >> 8) & 255} ${n & 255}`;
}

/** A darker shade of `hex` (amount 0..1), as #rrggbb. */
export function darker(hex, amount = 0.3) {
  const n = parseInt(String(hex).replace('#', ''), 16);
  const part = (shift) => Math.round(((n >> shift) & 255) * (1 - amount)).toString(16).padStart(2, '0');
  return `#${part(16)}${part(8)}${part(0)}`;
}

/**
 * Change an HTML page as it goes out: `transform(page)` gets the whole page and returns it changed.
 * Anything that isn't HTML passes through untouched. The demo strip (src/demo.js) uses it too.
 */
export function injectHtml(res, transform) {
  const chunks = [];
  let html = null;
  const { write, end, writeHead } = res;
  const decide = () => {
    if (html === null) html = /text\/html/i.test(String(res.getHeader('content-type') || ''));
    return html;
  };
  res.writeHead = function (status, ...rest) {
    const headers = typeof rest[0] === 'object' ? rest[0] : rest[1];
    if (headers) for (const [name, value] of Object.entries(headers)) if (!/^content-length$/i.test(name)) res.setHeader(name, value);
    res.statusCode = status;
    return res;
  };
  res.write = function (chunk, encoding, done) {
    if (!decide()) { writeHead.call(res, res.statusCode); res.writeHead = writeHead; res.write = write; res.end = end; return write.call(res, chunk, encoding, done); }
    chunks.push(Buffer.from(chunk, typeof encoding === 'string' ? encoding : undefined));
    if (typeof encoding === 'function') encoding(); else if (typeof done === 'function') done();
    return true;
  };
  res.end = function (chunk, encoding, done) {
    if (!decide()) { res.writeHead = writeHead; res.write = write; res.end = end; if (!res.headersSent) writeHead.call(res, res.statusCode); return end.call(res, chunk, encoding, done); }
    if (chunk && typeof chunk !== 'function') chunks.push(Buffer.from(chunk, typeof encoding === 'string' ? encoding : undefined));
    const page = transform(Buffer.concat(chunks).toString('utf8'));
    res.removeHeader('content-length');
    res.setHeader('content-length', Buffer.byteLength(page));
    res.writeHead = writeHead; res.write = write; res.end = end;
    writeHead.call(res, res.statusCode);
    return end.call(res, page, 'utf8', typeof chunk === 'function' ? chunk : typeof encoding === 'function' ? encoding : done);
  };
}

/** Put the banner and the colour stylesheet into an HTML page as it goes out. */
function injectInto(res, data) {
  injectHtml(res, (page) => page
    .replace(/<\/head>/i, '<link rel="stylesheet" href="/preview.css"></head>')
    .replace(/<body([^>]*)>/i, (tag) => `${tag}${banner(data)}`));
}

/**
 * Run one request, inside the visitor's preview if they have one. Answers /preview/off and
 * /preview.css itself, and turns ?preview=<token> into the cookie (then drops it from the address).
 */
export async function withPreview(req, res, handle) {
  const url = new URL(req.url, 'http://localhost');
  if (url.pathname === '/preview/off') {
    res.writeHead(303, { location: '/', 'set-cookie': cookie(req, '', 0), 'cache-control': 'no-store' });
    return res.end();
  }
  const given = url.searchParams.get('preview');
  if (given !== null) {
    url.searchParams.delete('preview');
    const back = `${url.pathname}${url.search}`;
    const data = TOKEN.test(given) ? await load(given) : null;
    const maxAge = data ? Math.max(0, Math.floor((Date.parse(data.expires) - Date.now()) / 1000)) : 0;
    res.writeHead(303, { location: back, 'set-cookie': cookie(req, data ? given : '', maxAge), 'cache-control': 'no-store', 'referrer-policy': 'no-referrer' });
    return res.end();
  }
  const token = readCookie(req);
  const data = TOKEN.test(token) ? await load(token) : null;
  if (url.pathname === '/preview.css') {
    res.writeHead(200, { 'content-type': 'text/css; charset=utf-8', 'cache-control': 'no-store' });
    return res.end(data ? `${BANNER_CSS}\n${settings.css(data.business, data.copy)}` : '');
  }
  if (!data) {
    if (token) res.setHeader('set-cookie', cookie(req, '', 0));
    return handle(req, res);
  }
  res.setHeader('cache-control', 'no-store');
  injectInto(res, data);
  return current.run({ preview: data, overrides: settings.overrides(data.business, data.copy) }, () => handle(req, res));
}
