import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { migrate, openDatabase } from '../src/infra/db.js';
import { createWeb } from '../src/web/server.js';

// The public page's part finder (/order) and the portal form it fills. Its own server, so the
// portal's per-address email limit isn't shared with the other portal tests.
const config = { production: false, port: 0, business: 'Test Parts', zone: 'America/New_York', secret: 'x'.repeat(40), proxies: 0, publicUrl: 'https://parts.example' };
const staffUser = { email: 'olive@example.com', roles: ['owner'] };
let web;
let base;
let db;
let bubba;
const lastMail = (to) => db.prepare('SELECT * FROM outbox WHERE to_email = ? ORDER BY id DESC').get(to);
const linkIn = (mail, re) => re.exec(mail.body)[0];

before(async () => {
  db = openDatabase(':memory:');
  migrate(db);
  web = await createWeb({ db, config, fetcher: async () => { throw new Error('no network'); }, ai: { enabled: false } });
  await new Promise((resolve) => web.server.listen(0, '127.0.0.1', resolve));
  base = `http://127.0.0.1:${web.server.address().port}`;
  const token = await web.staff.setup();
  await fetch(`${base}/staff/accept`, { method: 'POST', redirect: 'manual', headers: { origin: base, 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ token, email: staffUser.email, name: 'Olive', password: 'correct horse battery' }) });
  bubba = web.app.customers.create(staffUser, { kind: 'organization', name: 'Bubba Farms', phones: [{ phone: '5551230000' }] }).id;
});
after(() => {
  web.server.closeAllConnections?.();
  web.server.close();
});

test('the public part finder: what they typed waits through sign-in, fills the form, and goes once it is sent', async () => {
  // A browser that keeps every cookie, since the draft and the session are two.
  const jar = new Map();
  const me = async (path, { method = 'GET', form } = {}) => {
    const cookie = [...jar].map(([k, v]) => `${k}=${v}`).join('; ');
    const response = await fetch(base + path, { method, redirect: 'manual', headers: { ...(cookie ? { cookie } : {}), ...(method === 'POST' ? { origin: base, 'content-type': 'application/x-www-form-urlencoded' } : {}) }, body: form ? new URLSearchParams(form) : undefined });
    for (const set of response.headers.getSetCookie()) {
      const [pair] = set.split(';');
      const [k, ...v] = pair.split('=');
      if (/Max-Age=0/.test(set) || !v.join('=')) jar.delete(k); else jar.set(k, v.join('='));
    }
    return { status: response.status, location: response.headers.get('location'), text: await response.text() };
  };

  const order = await me('/order?year=2016&make=Ford&model=F-150&part=Front+brake+pads%3Cscript%3E&vin=1ftew1eg5gfa00000');
  assert.equal(order.status, 303);
  assert.equal(order.location, '/request', 'signed out: the no-account form, with a way to sign in');
  assert.ok(jar.has('parts_draft'));
  const first = await me('/request');
  assert.match(first.text, />Front brake pads script<\/textarea>/, 'the no-account form is filled in too');
  assert.match(first.text, /href="\/portal\/login\?draft=1">Sign in</);
  const login = await me('/portal/login?draft=1');
  assert.match(login.text, /Your request \(Front brake pads script for a 2016 Ford F-150\) is saved/);
  assert.doesNotMatch(login.text, /<script>/);

  // Signing in by email link lands on /portal, which sends them on to the waiting form.
  const invite = await web.app.portal.invite(staffUser, bubba);
  assert.equal((await me(`/join/${invite.token}`, { method: 'POST', form: { name: 'Dee', email: 'dee@farm.com' } })).status, 200);
  const path = new URL(linkIn(lastMail('dee@farm.com'), /https:\/\/parts\.example\/portal\/verify\/[\w-]+/)).pathname;
  await me(path, { method: 'POST', form: {} });
  const home = await me('/portal');
  assert.equal(home.location, '/portal/requests/new');
  const form = (await me('/portal/requests/new')).text;
  assert.match(form, />Front brake pads script<\/textarea>/);
  assert.match(form, /name="year"[^>]*value="2016"/);
  assert.match(form, /name="vin"[^>]*value="1FTEW1EG5GFA00000"/);
  assert.match(form, /<details open><summary>Vehicle or machine/);

  const sent = await me('/portal/requests', { method: 'POST', form: { request: 'Front brake pads', year: '2016', make: 'Ford', model: 'F-150', quantity: '1', fulfilment: 'pickup' } });
  assert.match(sent.location, /^\/portal\/requests\/\d+\?ok=sent/);
  assert.ok(!jar.has('parts_draft'), 'the draft goes once the request is sent');
  assert.equal((await me('/portal')).status, 200, 'and /portal is the dashboard again');

  // Signed in already: straight to the form. Nothing worth keeping: no cookie at all.
  assert.equal((await me('/order?part=Battery')).location, '/portal/requests/new');
  jar.delete('parts_draft');
  const empty = await me('/order?year=1800&vin=@@@');
  assert.equal(empty.location, '/portal/requests/new');
  assert.ok(!jar.has('parts_draft'));
});
