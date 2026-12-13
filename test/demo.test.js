// The public demo (DEMO=1): seeded with a working store, the sign-ins are shown, and nobody can change them.
import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { migrate, openDatabase } from '../src/infra/db.js';
import { createWeb } from '../src/web/server.js';
import { seedDemo } from '../src/infra/demo-seed.js';
import { DEMO, nightly } from '../src/demo.js';

const config = { production: false, port: 0, business: 'Apex Auto Supply', zone: 'America/New_York', secret: 'x'.repeat(40), proxies: 0, publicUrl: '' };
let db, web, base, owner, counter, summary;

before(async () => {
  db = openDatabase(':memory:');
  migrate(db);
  summary = await seedDemo({ db });
  web = await createWeb({ db, config, demo: true, fetcher: async () => { throw new Error('no network'); }, ai: { enabled: false } });
  await new Promise((resolve) => web.server.listen(0, '127.0.0.1', resolve));
  base = `http://127.0.0.1:${web.server.address().port}`;
  const list = web.staff.list();
  owner = list.find((one) => one.email === DEMO.owner.email);
  counter = list.find((one) => one.email === DEMO.staff.email);
});
after(async () => {
  web.server.closeAllConnections?.();
  await new Promise((resolve) => web.server.close(resolve));
  db.close();
});

test('the seed makes a store that has been working: items, regulars, weeks of calls and a queue', () => {
  assert.ok(summary.calls > 100);
  const count = (sql) => db.prepare(sql).get().n;
  assert.ok(count('SELECT COUNT(*) AS n FROM items') >= 15);
  assert.ok(count('SELECT COUNT(*) AS n FROM customers') >= 8);
  assert.ok(count("SELECT COUNT(*) AS n FROM calls WHERE status IN ('open','working','parked')") >= 5, 'some calls are open today');
  assert.ok(count("SELECT COUNT(*) AS n FROM calls WHERE status IN ('resolved','closed')") > 100, 'and many are finished');
  assert.equal(count('SELECT COUNT(*) AS n FROM portal_accounts'), 1);
});

test('every demo sign-in works', async () => {
  for (const one of [DEMO.owner, DEMO.manager, DEMO.staff]) assert.ok((await web.staff.signIn(one.email, one.password)).ok, one.email);
  assert.ok((await web.app.portal.people.signIn(DEMO.customer.username, DEMO.customer.password)).ok);
});

test('the sign-in pages show the demo sign-ins', async () => {
  const staffPage = await (await fetch(`${base}/staff/sign-in`)).text();
  for (const shown of [DEMO.owner.email, DEMO.owner.password, DEMO.manager.password, DEMO.staff.password, 'cleared overnight']) assert.ok(staffPage.includes(shown), shown);
  const guestPage = await (await fetch(`${base}/portal/login`)).text();
  for (const shown of [DEMO.customer.username, DEMO.customer.password]) assert.ok(guestPage.includes(shown), shown);
});

test('nobody can change a demo staff account', async () => {
  assert.match((await web.staff.changePassword(owner, DEMO.owner.password, 'a brand new password')).error, /demo accounts/);
  assert.match((await web.staff.setDisabled(owner, counter.account, true)).error, /demo accounts/);
  assert.match((await web.staff.setRoles(owner, counter.account, ['owner'])).error, /demo accounts/);
  assert.match((await web.staff.resetLink(owner, counter.account)).error, /demo accounts/);
  assert.equal(await web.staff.endSessions(owner.account), 0);
  assert.ok((await web.staff.signIn(DEMO.owner.email, DEMO.owner.password)).ok, 'the password still works');
});

test('other staff can still be invited and changed', async () => {
  const invite = await web.staff.invite(owner, { email: 'new@example.com', name: 'New Hand', roles: ['staff'] });
  await web.staff.accept(invite.token, { name: 'New Hand', password: 'new hand password' });
  const added = web.staff.list().find((one) => one.email === 'new@example.com');
  assert.ok((await web.staff.setDisabled(owner, added.account, true)).ok);
});

test('the demo exits once a day at the reset hour, never in its first hour', () => {
  let exits = 0;
  let at = Date.parse('2026-11-23T08:30:00Z'); // 3:30 am in New York
  const reset = nightly({ now: () => at, exit: () => { exits += 1; }, log: () => {} });
  reset.stop();
  at += 45 * 60_000; // 4:15 am, but only 45 minutes in
  assert.equal(reset.check(), false);
  at += 60 * 60_000; // 5:15 am
  assert.equal(reset.check(), false);
  at += 23 * 60 * 60_000; // 4:15 am the next day
  assert.equal(reset.check(), true);
  assert.equal(exits, 1);
});

test('without DEMO, the sign-in pages show no demo sign-ins', async () => {
  const plainDb = openDatabase(':memory:');
  migrate(plainDb);
  const plain = await createWeb({ db: plainDb, config, demo: false, ai: { enabled: false } });
  await new Promise((resolve) => plain.server.listen(0, '127.0.0.1', resolve));
  const root = `http://127.0.0.1:${plain.server.address().port}`;
  const pages = [await (await fetch(`${root}/staff/sign-in`)).text(), await (await fetch(`${root}/portal/login`)).text()];
  plain.server.closeAllConnections?.();
  await new Promise((resolve) => plain.server.close(resolve));
  plainDb.close();
  for (const page of pages) assert.ok(!page.includes(DEMO.owner.password) && !page.includes(DEMO.customer.password));
});

test('the demo has the customer’s requests at every stage, deliveries on the board, and taught parts', async () => {
  const { migrate, openDatabase } = await import('../src/infra/db.js');
  const { seedDemo } = await import('../src/infra/demo-seed.js');
  const { createApp } = await import('../src/app/index.js');
  const db = openDatabase(':memory:');
  migrate(db);
  await seedDemo({ db, log: () => {} });
  const statuses = db.prepare('SELECT status FROM call_delivery ORDER BY status').all().map((r) => r.status);
  assert.deepEqual(statuses, ['delivered', 'out', 'ready']);
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM calls WHERE source = 'portal'").get().n, 3);
  const app = createApp({ db, business: 'Apex Auto Supply' });
  const counter = { email: 'counter@example.com', roles: ['staff'] };
  assert.deepEqual(app.parts.needsAi(counter, { vehicle: { year: '2008', make: 'Ford', model: 'F-150', engine: '5.4L' }, term: 'water pump' }), { ok: true, ai: false }, 'the tour’s example answers without the AI');
});

test('the tour on Today links to a real waiting call and points to the customer’s side', async () => {
  const { staffTour, DEMO: demo } = await import('../src/demo.js');
  const html = staffTour((s) => String(s).replace(/</g, '&lt;'), { call: { id: 42, title: 'Battery <for> a truck' }, reports: true });
  assert.match(html, /href="\/calls\/42"/);
  assert.match(html, /Battery &lt;for> a truck/);
  assert.ok(html.includes(demo.customer.business) && html.includes('/reports'));
  assert.match(html, /Take this call/, 'says the button the call page shows');
});

// ---- Getting to the back office: the strip and one-tap sign-ins (2026-12-12) ----

/** A fetch that keeps cookies, as a browser would, and posts from this site. */
function browser() {
  let jar = '';
  const keep = (res) => {
    for (const one of res.headers.getSetCookie?.() ?? []) {
      const pair = one.split(';')[0];
      const name = pair.split('=')[0];
      jar = jar.split('; ').filter((kv) => kv && !kv.startsWith(`${name}=`)).concat(pair).join('; ');
    }
    return res;
  };
  return {
    get: async (path) => keep(await fetch(`${base}${path}`, { headers: { cookie: jar }, redirect: 'manual' })),
    post: async (path, fields = {}, origin = base) => keep(await fetch(`${base}${path}`, { method: 'POST', headers: { cookie: jar, origin, 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(fields), redirect: 'manual' })),
  };
}
const strip = (html) => /<div class="demo-strip" id="demo-strip"[\s\S]*?<\/div><\/div>/.exec(html)?.[0] ?? '';

test('the public page says a back office comes with it, one tap away', async () => {
  const html = await (await fetch(`${base}/`)).text();
  assert.match(html, /<link rel="stylesheet" href="\/demo-strip.css">/);
  const said = strip(html);
  assert.match(said, /comes with a back office for the counter: phone calls, finding the right part, and deliveries/);
  assert.match(said, /action="\/demo\/sign-in"><input type="hidden" name="as" value="owner"><button type="submit" class="demo-btn demo-main">See the back office/);
  assert.match(said, /action="\/portal\/demo-sign-in"><button type="submit" class="demo-btn">Be a customer/);
  assert.match(said, /href="https:\/\/potomac.solutions\/"/);
  assert.equal((await fetch(`${base}/demo-strip.css`)).status, 200);
});

test('one tap signs in to the back office, which links back to the website and a customer’s account', async () => {
  const visitor = browser();
  const signed = await visitor.post('/demo/sign-in', { as: 'owner' });
  assert.equal(signed.status, 303);
  assert.equal(signed.headers.get('location'), '/');
  const today = await (await visitor.get('/')).text();
  assert.match(today, /Marcy Brooks/, 'signed in as the demo owner');
  const said = strip(today);
  assert.match(said, /You’re in the back office/);
  assert.match(said, /href="\/website">The website/);
  assert.match(said, /action="\/portal\/demo-sign-in"/);
  // The website, while signed in: its strip goes back, it doesn't sign in again.
  const site = await (await visitor.get('/website')).text();
  assert.match(site, /What are you working on\?/);
  assert.match(strip(site), /href="\/">Back to the back office/);
  // Each role.
  for (const [as, name] of [['manager', 'Tom Reyes'], ['staff', 'Jo Kimura']]) {
    const other = browser();
    await other.post('/demo/sign-in', { as });
    assert.match(await (await other.get('/')).text(), new RegExp(name), as);
  }
});

test('one tap signs in as the demo customer, and the back office stays signed in beside it', async () => {
  const visitor = browser();
  await visitor.post('/demo/sign-in', { as: 'owner' });
  const tapped = await visitor.post('/portal/demo-sign-in');
  assert.equal(tapped.status, 303);
  assert.equal(tapped.headers.get('location'), '/portal');
  const portal = await (await visitor.get('/portal')).text();
  assert.match(portal, new RegExp(DEMO.customer.business.toUpperCase().replace(/ /g, '\\s+'), 'i'));
  assert.match(strip(portal), /You’re a customer of the store/);
  assert.match(await (await visitor.get('/')).text(), /Marcy Brooks/, 'still in the back office');
});

test('the one-tap sign-ins take only demo roles, from this site only, and only in the demo', async () => {
  const visitor = browser();
  for (const as of ['', 'admin', '__proto__', 'constructor']) {
    const res = await visitor.post('/demo/sign-in', { as });
    assert.equal(res.headers.get('location'), '/staff/sign-in', as);
  }
  assert.equal((await visitor.get('/calls')).headers.get('location'), '/staff/sign-in', 'not signed in');
  assert.equal((await visitor.post('/demo/sign-in', { as: 'owner' }, 'https://evil.example')).status, 403, 'another site can’t sign a visitor in');

  const plainDb = openDatabase(':memory:');
  migrate(plainDb);
  await seedDemo({ db: plainDb, log: () => {} });
  const plain = await createWeb({ db: plainDb, config, demo: false, ai: { enabled: false } });
  await new Promise((resolve) => plain.server.listen(0, '127.0.0.1', resolve));
  const root = `http://127.0.0.1:${plain.server.address().port}`;
  const post = (path) => fetch(`${root}${path}`, { method: 'POST', headers: { origin: root, 'content-type': 'application/x-www-form-urlencoded' }, body: 'as=owner', redirect: 'manual' });
  const tries = [await post('/demo/sign-in'), await post('/portal/demo-sign-in')];
  const home = await (await fetch(`${root}/`)).text();
  const site = await fetch(`${root}/website`, { redirect: 'manual' });
  plain.server.closeAllConnections?.();
  await new Promise((resolve) => plain.server.close(resolve));
  plainDb.close();
  for (const res of tries) assert.ok(!(res.headers.getSetCookie?.() ?? []).length, 'no session without DEMO');
  assert.ok(!home.includes("demo-strip"), "no strip without DEMO");
  assert.match(home, /href="tel:\+15550100142"/, 'a real store’s buttons dial');
  assert.notEqual(site.status, 200, 'no /website without DEMO');
});

test('in the demo, the made-up number and address explain themselves instead of dialling', async () => {
  const html = await (await fetch(`${base}/`)).text();
  assert.ok(!html.includes('href="tel:'), 'nothing dials a made-up number');
  assert.match(html, /href="\/demo\/made-up\?what=call">Ask for a trade account/);
  assert.match(html, /href="\/demo\/made-up\?what=directions"[^>]*>Get directions/);
  const call = await (await fetch(`${base}/demo/made-up?what=call`)).text();
  assert.match(call, /In your store, this calls your counter/);
  assert.match(await (await fetch(`${base}/demo/made-up?what=directions`)).text(), /In your store, this opens the map/);
});

test('the demo has a page of the order notebook with some still waiting, and the owner sees it', async () => {
  const count = (sql) => db.prepare(sql).get().n;
  assert.equal(count('SELECT COUNT(*) AS n FROM special_orders'), 7);
  assert.equal(count('SELECT COUNT(*) AS n FROM special_orders WHERE received = 0'), 3);
  const visitor = browser();
  await visitor.post('/demo/sign-in', { as: 'owner' });
  assert.match(await (await visitor.get('/orders')).text(), /D41371/);
});

test('on a call nobody has, taking it comes first; the town is said once', async () => {
  const visitor = browser();
  await visitor.post('/demo/sign-in', { as: 'staff' });
  const open = db.prepare("SELECT id FROM calls WHERE assignee IS NULL AND status = 'open' ORDER BY id LIMIT 1").get();
  const page = await (await visitor.get(`/calls/${open.id}`)).text();
  const take = page.indexOf('class="panel take-first"');
  assert.ok(take > 0 && take < page.indexOf('<h2>Caller</h2>'), 'Take this call before the caller');
  assert.ok(page.indexOf('Where does it stand?') === -1 || page.indexOf('Where does it stand?') > page.indexOf('id="call-form"'), 'the ways to finish come after the details');
  assert.doesNotMatch(await (await visitor.get('/')).text(), /Brookside, OH, Brookside, OH/);
});

test('with no AI key, the demo’s scan page says so and shows the pages it already read', async () => {
  const visitor = browser();
  await visitor.post('/demo/sign-in', { as: 'owner' });
  const scan = await (await visitor.get('/orders/scan')).text();
  assert.match(scan, /The AI isn’t switched on in this demo/);
  assert.match(scan, /href="\/orders">See two pages it already read/);
  assert.doesNotMatch(scan, /to see what is missing|Ask the owner to open System check/, 'no dead end for a visitor');
  assert.match(await (await visitor.get('/')).text(), /The AI isn’t switched on in this demo, so it answers from what the counter has taught it/);
});

test('in the demo, a visitor can send a first request with no account and the counter sees it', async () => {
  const visitor = browser();
  const order = await visitor.get('/order?year=2014&make=Ford&model=Transit&part=Alternator');
  assert.equal(order.headers.get('location'), '/request');
  const form = await (await visitor.get('/request')).text();
  assert.match(form, /Send us a request/);
  assert.match(strip(form), /See the back office/, 'the strip still offers the back office');
  const sent = await visitor.post('/request', { name: 'Visitor', phone: '3045550142', request: 'Alternator', fulfilment: 'pickup' });
  assert.match(sent.headers.get('location'), /^\/follow\/[\w-]+\?ok=sent$/);
  const staff = browser();
  await staff.post('/demo/sign-in', { as: 'owner' });
  const queue = await (await staff.get('/calls?view=unassigned')).text();
  assert.match(queue, /Alternator/);
});

test('the whole loop: a first request from the website, answered in the back office, seen on their page', async () => {
  const visitor = browser();
  assert.match(await (await visitor.get('/request')).text(), /Demo: send this as someone new/);
  const sent = await visitor.post('/request', { name: 'Loop Tester', phone: '3045550177', request: 'Brake pads', fulfilment: 'pickup' });
  const follow = sent.headers.get('location').split('?')[0];
  const page = await (await visitor.get(follow)).text();
  assert.match(page, /Demo: now answer it at the counter/);
  const id = /name="next" value="\/calls\/(\d+)"/.exec(page)[1];
  // One tap from their page lands on the call, signed in as the owner.
  const into = await visitor.post('/demo/sign-in', { as: 'owner', next: `/calls/${id}` });
  assert.equal(into.headers.get('location'), `/calls/${id}`);
  const call = await (await visitor.get(`/calls/${id}`)).text();
  assert.match(call, /A first request, no account yet\./);
  assert.match(call, /action="\/calls\/\d+\/portal\/their-page"/);
  // An update, then their page shows it.
  await visitor.post(`/calls/${id}/portal/update`, { kind: 'available', message: 'In stock.', email: '1' });
  const theirs = await visitor.post(`/calls/${id}/portal/their-page`);
  assert.match(theirs.headers.get('location'), /^\/follow\/[\w-]+$/);
  assert.match(await (await visitor.get(theirs.headers.get('location'))).text(), /In stock\./);
  // Only a call page: anything else lands on Today.
  assert.equal((await browser().post('/demo/sign-in', { as: 'owner', next: 'https://evil.example/' })).headers.get('location'), '/');
  assert.equal((await browser().post('/demo/sign-in', { as: 'owner', next: '/staff/people' })).headers.get('location'), '/');
});
