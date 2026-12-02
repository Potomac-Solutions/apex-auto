// A Potomac Solutions preview can show the shop as another kind of parts counter
// (src/domain/variants.js): what it carries, its photographs and its look.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';

// A plain HTTP client with a cookie jar.
function client(base) {
  const jar = new Map();
  return async (path) => {
    const response = await fetch(new URL(path, base), { redirect: 'manual', headers: { cookie: [...jar].map(([k, v]) => `${k}=${v}`).join('; ') } });
    for (const line of response.headers.getSetCookie()) {
      const [pair] = line.split(';');
      const at = pair.indexOf('=');
      if (pair.slice(at + 1)) jar.set(pair.slice(0, at), pair.slice(at + 1));
      else jar.delete(pair.slice(0, at));
    }
    return { status: response.status, text: await response.text() };
  };
}

// potomac.solutions, stood in for: it answers a preview token with the business and its wording.
const TOKEN = (kind) => `${kind.padEnd(16, 'x').slice(0, 16)}.zzzzzz.${'s'.repeat(22)}`;
const preview = (variant, extra = {}) => ({
  ok: true,
  expires: new Date(Date.now() + 3600_000).toISOString(),
  business: { name: 'Gormania Tire', town: 'Gormania, WV', colorValue: '#1F5F8B', colorChosen: false, variant, ...extra },
  copy: { ai: false, lede: 'Plain lede.', intro: 'Plain intro.', heroTitle: 'Plain title.', heroEm: 'Plain second line.', aboutTitle: 'About us.', aboutText: 'Plain about.', visitText: 'Plain visit.', action: 'Get in touch' },
});
const api = createServer((req, res) => {
  const token = new URL(req.url, 'http://x').searchParams.get('t') ?? '';
  const kind = token.split('.')[0].replace(/x+$/, '');
  res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify(preview(kind === 'none' ? '' : kind, kind === 'picked' ? { variant: 'tires', colorChosen: true } : {})));
});

let call;
let web;
let shop;
before(async () => {
  await new Promise((done) => api.listen(0, done));
  process.env.PREVIEW_API = `http://localhost:${api.address().port}/`;
  const { migrate, openDatabase } = await import('../src/infra/db.js');
  const { createWeb } = await import('../src/web/server.js');
  shop = await import('../src/domain/shop.js');
  const db = openDatabase(':memory:');
  migrate(db);
  web = await createWeb({ db, config: { production: false, port: 0, business: 'Apex Auto Supply', zone: 'America/New_York', secret: 'x'.repeat(40), proxies: 0, publicUrl: '' } });
  await new Promise((done) => web.server.listen(0, '127.0.0.1', done));
  call = client(`http://127.0.0.1:${web.server.address().port}`);
});
after(async () => {
  web?.server.closeAllConnections?.();
  if (web) await new Promise((done) => web.server.close(done));
  await new Promise((done) => api.close(done));
});

test('every kind of counter has everything the page reads', async () => {
  const { variants } = await import('../src/domain/variants.js');
  const base = shop.SHOP;
  assert.ok(Object.keys(variants).length >= 3);
  for (const [kindId, kind] of Object.entries(variants)) {
    assert.match(kind.css, /--accent:#[0-9a-f]{6}/, `${kindId}: its own colours`);
    const own = kind.shop('Name', 'Town');
    for (const part of ['tagline', 'intro', 'story']) assert.ok(own[part], `${kindId}: ${part}`);
    assert.equal(own.headline.length, 2);
    assert.deepEqual(own.featured.map(([slot]) => slot), base.featured.map(([slot]) => slot), `${kindId}: the shop's four photo slots`);
    for (const row of own.featured) assert.equal(row.filter(Boolean).length, 4, `${kindId}: ${row[0]}`);
    for (const slot of ['hero', ...own.featured.map(([name]) => name)]) {
      assert.match(own.photos[slot]?.id ?? '', /^photo-\d{10,13}-[0-9a-f]{12}$/, `${kindId}: the ${slot} photograph`);
      assert.ok(own.photos[slot].alt, `${kindId}: what the ${slot} photograph shows`);
    }
    for (const [name, count] of [['categories', 8], ['specialties', 4], ['commitments', 3], ['faq', 4]]) {
      assert.equal(own[name].length, count, `${kindId}: ${name}`);
      for (const row of own[name]) assert.ok(row[0] && row[1], `${kindId}: ${name}`);
    }
    assert.equal(own.professionals.length, base.professionals.length);
    for (const [name, value] of Object.entries(base.words)) {
      assert.ok(own.words[name], `${kindId}: words.${name}`);
      if (!Array.isArray(value) && typeof value === 'object') for (const inner of Object.keys(value)) assert.ok(own.words[name][inner], `${kindId}: words.${name}.${inner}`);
    }
  }
});

test('a preview shown as a tire shop reads as a tire shop, and the original comes back', async () => {
  const plain = (await call('/')).text;
  assert.match(plain, /Apex Auto Supply/);
  assert.match(plain, /Front brake pads and rotors/);

  await call(`/?preview=${TOKEN('tires')}`);
  const page = (await call('/')).text;
  assert.match(page, /<h1>Gormania Tire<\/h1>/);
  assert.match(page, /The right tire,/, 'the kind’s own wording when none was written for the business');
  assert.match(page, /Car and crossover tires/);
  assert.match(page, /Tires for the car, the truck and the tractor/);
  assert.match(page, /Mount and balance/);
  assert.match(page, /Four all-terrain tires, 265\/70R17/);
  assert.match(page, /"@type":"TireShop"/);
  assert.match(page, /Gormania Tire \| Tires in /);
  assert.match(page, /photo-1578844251758-2f71da64c96f/);
  assert.doesNotMatch(page, /brake pads|Tool loaner|battery and charging tests|Auto Parts in/i);
  const css = (await call('/preview.css')).text;
  assert.match(css, /--accent:#ffd400/);
  assert.doesNotMatch(css, /--primary:#1F5F8B/, 'the kind keeps its own colours when the visitor picked none');

  // A colour the visitor picked (Your Place) goes over the kind's.
  await call(`/?preview=${TOKEN('picked')}`);
  assert.match((await call('/preview.css')).text, /--primary:#1F5F8B/);

  // A kind this app doesn't know, or none: the name and wording change, what the shop carries doesn't.
  await call(`/?preview=${TOKEN('none')}`);
  const bare = (await call('/')).text;
  assert.match(bare, /<h1>Gormania Tire<\/h1>/);
  assert.match(bare, /Plain title\./);
  assert.match(bare, /Front brake pads and rotors/);

  await call('/preview/off');
  assert.match((await call('/')).text, /<h1>Apex Auto Supply<\/h1>/);
});
