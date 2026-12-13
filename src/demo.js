// The public demo (DEMO=1): the seeded Apex Auto Supply call desk, open to anyone, back office included.
//
// - The demo sign-ins (below) are the ones `src/infra/demo-seed.js` makes. The sign-in pages show them.
// - Nobody can change a demo staff account: not its password, roles, name or reset link, and nobody
//   can turn it off. Anything else a visitor does (calls, customers, people they invite) lasts until
//   the next reset.
// - Railway starts the demo with `npm run demo` (seed fresh, then serve). `nightly` exits once a day
//   at a quiet hour, and Railway's "always" restart policy starts it again: fresh data, the same
//   sign-ins, and calls dated today.
//
// Nothing here changes the app unless the server runs with DEMO=1.

export const DEMO = {
  owner: { email: 'owner@example.com', name: 'Marcy Brooks', password: 'apex-owner-demo' },
  manager: { email: 'manager@example.com', name: 'Tom Reyes', password: 'apex-manager-demo' },
  staff: { email: 'counter@example.com', name: 'Jo Kimura', password: 'apex-counter-demo' },
  // A customer with an online account (the portal): sign in at /portal/login.
  customer: { username: 'riley.morgan', name: 'Riley Morgan', business: 'Fairview Fleet Services', password: 'apex-guest-demo' },
};

const REFUSED = { error: 'The demo accounts can’t be changed. Everything resets overnight.' };
const STAFF_EMAILS = new Set([DEMO.owner.email, DEMO.manager.email, DEMO.staff.email]);
const same = (email) => String(email ?? '').trim().toLowerCase();

/** The kit's staff, with every change to a demo account refused. */
export function lockedStaff(staff, emails = STAFF_EMAILS) {
  const isDemo = (account) => staff.list().some((one) => one.account === account && emails.has(same(one.email)));
  return Object.assign(Object.create(staff), {
    resetLink: (by, account) => (isDemo(account) ? REFUSED : staff.resetLink(by, account)),
    setRoles: (by, account, roles) => (isDemo(account) ? REFUSED : staff.setRoles(by, account, roles)),
    setDisabled: (by, account, disabled) => (isDemo(account) ? REFUSED : staff.setDisabled(by, account, disabled)),
    endSessions: (account) => (isDemo(account) ? 0 : staff.endSessions(account)),
    changePassword: (who, current, next) => (isDemo(who?.account) ? REFUSED : staff.changePassword(who, current, next)),
  });
}

/** The demo's staff sign-ins, by the name the one-tap buttons post (`as`). */
export const DEMO_ROLES = { owner: DEMO.owner, manager: DEMO.manager, staff: DEMO.staff };

/** A one-tap sign-in: a form with a single button, so nobody types a password from the page. */
const tap = (escape, as, label, cls = 'btn') =>
  `<form method="post" action="/demo/sign-in"><input type="hidden" name="as" value="${escape(as)}"><button class="${cls}">${escape(label)}</button></form>`;
const tapCustomer = (escape, label, cls = 'btn') =>
  `<form method="post" action="/portal/demo-sign-in"><button class="${cls}">${escape(label)}</button></form>`;
const typed = (escape, who, account) => `<li>${escape(who)}: ${escape(account.email ?? account.username)}, password ${escape(account.password)}</li>`;

/** Above the staff sign-in form. */
export const staffSignIn = (escape) =>
  `<section class="panel demo-login stack"><h2>Try the back office</h2><p>This is a demo. One tap signs you in: the owner sees everything, the manager reports and the catalog, counter staff the queue.</p>
  <div class="row wrap">${tap(escape, 'owner', 'Sign in as the owner', 'btn primary')}${tap(escape, 'manager', 'As the manager')}${tap(escape, 'staff', 'As counter staff')}</div>
  <details><summary>Or type them in</summary><ul>${typed(escape, 'Owner', DEMO.owner)}${typed(escape, 'Manager', DEMO.manager)}${typed(escape, 'Counter staff', DEMO.staff)}</ul></details>
  <p class="hint">Everything you do here is cleared overnight. Nothing is really sold or sent.</p></section>`;

/** Above the customer portal's sign-in form. */
export const guestSignIn = (escape) =>
  `<section class="panel demo-login stack"><h2>Try a customer account</h2><p>One tap signs you in as <strong>${escape(DEMO.customer.business)}</strong>, a fleet customer with requests at every stage.</p>
  <div class="row wrap">${tapCustomer(escape, `Sign in as ${DEMO.customer.business}`, 'btn primary')}</div>
  <details><summary>Or type them in</summary><ul>${typed(escape, 'Username', DEMO.customer)}</ul></details>
  <p class="hint">This is a demo. Everything is cleared overnight.</p></section>`;

/**
 * The strip at the top of every page of the demo (decision: demo apps show they're more than a
 * landing page, 2026-12-12). It says what the visitor is looking at, which half of the product it
 * is, and takes them to the other half in one tap. `where` is 'site' (the public pages and sign-in),
 * 'staff' (the back office) or 'customer' (a customer's account).
 */
export function demoStrip(escape, where, { staff = false } = {}) {
  const by = '<a class="demo-by" href="https://potomac.solutions/" rel="noopener">Built by Potomac Solutions</a>';
  const go = (inner) => `<div class="demo-go">${inner}</div>`;
  // Its own button classes under an id, so no page's theme restyles them.
  const main = 'demo-btn demo-main';
  const other = 'demo-btn';
  const say = {
    site: `<p><b>Demo</b> This parts store’s website comes with a back office for the counter: phone calls, finding the right part, and deliveries.</p>${go(`${staff ? `<a class="${main}" href="/">Back to the back office</a>` : tap(escape, 'owner', 'See the back office', main)}${tapCustomer(escape, 'Be a customer', other)}${by}`)}`,
    staff: `<p><b>Demo</b> You’re in the back office. Customers use the website and their own account.</p>${go(`<a class="${other}" href="/website">The website</a>${tapCustomer(escape, 'A customer’s account', other)}${by}`)}`,
    customer: `<p><b>Demo</b> You’re a customer of the store. The counter answers you from the back office.</p>${go(`${tap(escape, 'owner', 'See the back office', main)}<a class="${other}" href="/website">The website</a>${by}`)}`,
  }[where];
  return say ? `<div class="demo-strip" id="demo-strip" role="note" aria-label="About this demo">${say}</div>` : '';
}

/**
 * On Today, for someone trying the demo: five things worth doing, with links straight to them.
 * `call` is an open call nobody has taken yet; `reports` is whether this sign-in can see reports.
 */
export function staffTour(escape, { call = null, reports = false } = {}) {
  const step = (title, text) => `<li><strong>${title}</strong> ${text}</li>`;
  return `<details class="panel tour" open><summary><h2>New here? Five things to try</h2></summary><ol>
    ${step(call ? `<a href="/calls/${Number(call.id)}">Take call #${Number(call.id)}</a>` : '<a href="/calls?view=unassigned">Take a waiting call</a>', `${call ? `(${escape(call.title)}). ` : ''}Tap Take this call, add the part and finish it the way your counter would.`)}
    ${step('Ask the part finder.', 'On a call with a vehicle, type the part. Try “water pump” on a 2008 Ford F-150 5.4L: the counter already taught it that one, so it answers without the AI.')}
    ${step('<a href="/deliveries">Move a delivery along.</a>', 'Mark one out for delivery or delivered. A customer with an online account sees it change.')}
    ${step('See the customer’s side.', `Tap <b>A customer’s account</b> in the strip at the top: ${escape(DEMO.customer.business)} has a request out for delivery and one waiting. You stay signed in here too.`)}
    ${reports ? step('<a href="/reports">Read the reports.</a>', 'Three weeks of calls: what sold, what didn’t, and how fast each person picks up.') : step('Sign in as the owner', 'to see reports, the catalog and the system page as well.')}
  </ol><p class="muted">Everything resets overnight.</p></details>`;
}

/**
 * Exit once a day at `hour` (in `timeZone`), so the host restarts the demo with fresh data.
 * Returns `{ check, stop }`: `check` is what the timer runs every five minutes.
 */
export function nightly({ hour = 4, timeZone = 'America/New_York', now = Date.now, exit = () => process.exit(0), log = console.log } = {}) {
  const hourIn = (ms) => Number(new Intl.DateTimeFormat('en-US', { timeZone, hour: 'numeric', hourCycle: 'h23' }).format(ms));
  const started = now();
  // Not in the first hour, so a restart during the reset hour doesn't loop.
  const check = () => {
    if (now() - started <= 60 * 60_000 || hourIn(now()) !== hour) return false;
    log('Demo reset: exiting so the host starts it again with fresh data.');
    exit();
    return true;
  };
  const timer = setInterval(check, 5 * 60_000);
  timer.unref?.();
  return { check, stop: () => clearInterval(timer) };
}
