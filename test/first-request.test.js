import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { migrate, openDatabase } from '../src/infra/db.js';
import { createWeb } from '../src/web/server.js';

// A first request from someone without an account: a name and a phone, a follow page, updates by
// email (or text), and the counter sees it in the queue like a phone call. Its own server, so its
// per-address limits aren't shared.
const config = { production: false, port: 0, business: 'Test Parts', zone: 'America/New_York', secret: 'x'.repeat(40), proxies: 0, publicUrl: 'https://parts.example' };
const staffUser = { email: 'olive@example.com', roles: ['owner'] };
let web;
let base;
let db;
let olive;

function browser() {
  let cookie = '';
  return async (path, { method = 'GET', form, site = true } = {}) => {
    const response = await fetch(base + path, { method, redirect: 'manual', headers: { ...(cookie ? { cookie } : {}), ...(method === 'POST' ? { ...(site ? { origin: base } : { origin: 'https://evil.example' }), 'content-type': 'application/x-www-form-urlencoded' } : {}) }, body: form ? new URLSearchParams(form) : undefined });
    const set = response.headers.get('set-cookie');
    if (set && !/^parts_draft/.test(set)) cookie = /Max-Age=0/.test(set) ? '' : set.split(';')[0];
    return { status: response.status, location: response.headers.get('location'), text: await response.text() };
  };
}
const lastMail = (to) => db.prepare('SELECT * FROM outbox WHERE to_email = ? ORDER BY id DESC').get(to);
const followIn = (mail) => new URL(/https:\/\/parts\.example\/follow\/[\w-]+/.exec(mail.body)[0]).pathname;
const ask = { request: 'Alternator for the bakery van', year: '2014', make: 'Ford', model: 'Transit', quantity: '1', fulfilment: 'pickup', needed: 'today' };

before(async () => {
  db = openDatabase(':memory:');
  migrate(db);
  web = await createWeb({ db, config, fetcher: async () => { throw new Error('no network'); }, ai: { enabled: false } });
  await new Promise((resolve) => web.server.listen(0, '127.0.0.1', resolve));
  base = `http://127.0.0.1:${web.server.address().port}`;
  olive = browser();
  const token = await web.staff.setup();
  await olive('/staff/accept', { method: 'POST', form: { token, email: staffUser.email, name: 'Olive', password: 'correct horse battery' } });
});
after(() => {
  web.server.closeAllConnections?.();
  web.server.close();
});

test('no invite needed: a name and a phone send a request, and a follow page shows it', async () => {
  const me = browser();
  const login = await me('/portal/login');
  assert.match(login.text, /You don’t need an account to send a request/);
  assert.doesNotMatch(login.text, /Ask Test Parts or a coworker for an invite/);
  const form = await me('/request');
  assert.equal(form.status, 200);
  assert.match(form.text, /name="phone"[^>]*required/);
  assert.match(form.text, /name="email"(?![^>]*required)/, 'email is optional');

  const sent = await me('/request', { method: 'POST', form: { ...ask, name: 'Dana Baker', phone: '304 555 0199', email: 'dana@bakery.example', business: 'Sunrise Bakery' } });
  assert.equal(sent.status, 303);
  const path = /^\/follow\/[\w-]+/.exec(sent.location)[0];
  assert.match(sent.location, /\?ok=sent$/);
  const page = await me(sent.location);
  assert.match(page.text, /Thanks, Dana Baker\. We’ve got it\./);
  assert.match(page.text, /We got your request/);
  assert.match(page.text, /Keep this page/);
  assert.equal(followIn(lastMail('dana@bakery.example')), path, 'the email has the same page');

  // The counter: a web call in the queue with the caller's name and phone, and no customer yet.
  const call = db.prepare("SELECT * FROM calls WHERE source = 'portal' ORDER BY id DESC").get();
  assert.equal(call.customer_id, null);
  assert.equal(call.caller_name, 'Dana Baker');
  assert.equal(call.caller_phone, '(304) 555-0199');
  assert.equal(call.priority, 'high');
  assert.match(call.notes, /First request online, no account yet\. From Sunrise Bakery\. Email: dana@bakery\.example\./);
  const staffPage = await olive(`/calls/${call.id}`);
  assert.match(staffPage.text, /A first request, no account yet\./);
  assert.match(staffPage.text, /goes to their email/);

  // An update reaches them by email with a fresh link, and shows on the page.
  assert.ok((await web.app.portal.postUpdate(staffUser, call.id, { kind: 'available', message: 'In stock, $189.', origin: 'https://parts.example' })).ok);
  const update = lastMail('dana@bakery.example');
  assert.match(update.subject, /In stock/);
  const fresh = followIn(update);
  assert.notEqual(fresh, path);
  assert.match((await me(fresh)).text, /In stock, \$189\./);
  assert.match((await me(path)).text, /In stock/, 'the first link still works');

  // A note from the page reaches the counter; then they turn the emails off.
  assert.match((await me(`${path}/note`, { method: 'POST', form: { text: 'Back door, please.' } })).location, /ok=note/);
  assert.ok(db.prepare("SELECT 1 FROM portal_updates WHERE call_id = ? AND kind = 'customer-note' AND message = 'Back door, please.'").get(call.id));
  assert.match((await me(`${path}/quiet`, { method: 'POST', form: {} })).location, /ok=quiet/);
  const count = db.prepare('SELECT COUNT(*) AS n FROM outbox WHERE to_email = ?').get('dana@bakery.example').n;
  await web.app.portal.postUpdate(staffUser, call.id, { kind: 'ready', origin: 'https://parts.example' });
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM outbox WHERE to_email = ?').get('dana@bakery.example').n, count, 'nothing more after stopping');
});

test('a first request is checked: name, phone, the part; posts from elsewhere and bots get nothing', async () => {
  const me = browser();
  const before = db.prepare('SELECT COUNT(*) AS n FROM calls').get().n;
  assert.match((await me('/request', { method: 'POST', form: { ...ask, name: '', phone: '3045550100' } })).location, /problem=name/);
  assert.match((await me('/request', { method: 'POST', form: { ...ask, name: 'Al', phone: '12' } })).location, /problem=phone/);
  assert.match((await me('/request', { method: 'POST', form: { ...ask, name: 'Al', phone: '3045550100', email: 'not-an-email' } })).location, /problem=email/);
  assert.match((await me('/request', { method: 'POST', form: { ...ask, request: '', name: 'Al', phone: '3045550100' } })).location, /problem=empty/);
  assert.equal((await me('/request', { method: 'POST', form: { ...ask, name: 'Al', phone: '3045550100' }, site: false })).status, 403);
  const bot = await me('/request', { method: 'POST', form: { ...ask, name: 'Al', phone: '3045550100', website: 'http://spam.example' } });
  assert.equal(bot.status, 200);
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM calls').get().n, before, 'none of them made a call');
  assert.equal((await me('/follow/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa')).status, 404);
});

test('without an email, updates go by text; the same phone can only send three a day', async () => {
  const r = await web.app.portal.sendFirst({ ...ask, name: 'Sam', phone: '(304) 555-0111' }, { origin: 'https://parts.example' });
  assert.ok(r.ok);
  for (let i = 0; i < 2; i += 1) assert.ok((await web.app.portal.sendFirst({ ...ask, name: 'Sam', phone: '304-555-0111' }, {})).ok);
  assert.deepEqual(await web.app.portal.sendFirst({ ...ask, name: 'Sam', phone: '3045550111' }, {}), { error: 'slow-down' });
  const staffPage = await olive(`/calls/${r.id}`);
  assert.match(staffPage.text, /goes to them by text/);
  assert.match(staffPage.text, /> Text them<\/label>/);
});

test('outside the demo, there is no loop: no demo notes, and staff can’t open the follow page', async () => {
  const r = await web.app.portal.sendFirst({ ...ask, name: 'Plain', phone: '3045550122' }, {});
  const me = browser();
  const page = (await me(`/follow/${r.token}`)).text;
  assert.doesNotMatch(page, /Demo:/);
  assert.doesNotMatch((await me('/request')).text, /Demo:/);
  assert.doesNotMatch((await olive(`/calls/${r.id}`)).text, /their-page/);
  assert.equal((await olive(`/calls/${r.id}/portal/their-page`, { method: 'POST', form: {} })).status, 404);
});

test('a call has one place to add a part; looking up by hand is folded until it is used', async () => {
  const r = await web.app.portal.sendFirst({ ...ask, name: 'Fold', phone: '3045550133' }, {});
  const page = (await olive(`/calls/${r.id}`)).text;
  assert.match(page, /<details class="fold by-hand"><summary>Look something up by hand/);
  assert.match(page, /Each line under <b>What do they need\?<\/b> is looked up for you/);
  assert.match((await olive(`/calls/${r.id}?item=alternator`)).text, /<details class="fold by-hand" open>/, 'open while finding an item');
});
