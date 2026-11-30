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

const login = (escape, who, account) =>
  `<p><strong>${escape(who)}</strong><br>${escape(account.email)}<br>Password: ${escape(account.password)}</p>`;

/** Above the staff sign-in form. */
export const staffSignIn = (escape) =>
  `<section class="panel demo-login"><h2>Try the call desk</h2><p>This is a demo. Sign in as the owner to see everything, as the manager for reports and the catalog, or as counter staff to work the queue.</p>${login(escape, 'Owner', DEMO.owner)}${login(escape, 'Manager', DEMO.manager)}${login(escape, 'Counter staff', DEMO.staff)}<p class="hint">Everything you do here is cleared overnight. Nothing is really sold or sent.</p></section>`;

/** Above the customer portal's sign-in form. */
export const guestSignIn = (escape) =>
  `<section class="panel demo-login"><h2>Try a customer account</h2><p><strong>${escape(DEMO.customer.business)}</strong><br>Username: ${escape(DEMO.customer.username)}<br>Password: ${escape(DEMO.customer.password)}</p><p class="hint">This is a demo. Everything is cleared overnight.</p></section>`;

/**
 * On Today, for someone trying the demo: five things worth doing, with links straight to them.
 * `call` is an open call nobody has taken yet; `reports` is whether this sign-in can see reports.
 */
export function staffTour(escape, { call = null, reports = false } = {}) {
  const step = (title, text) => `<li><strong>${title}</strong> ${text}</li>`;
  return `<details class="panel tour" open><summary><h2>New here? Five things to try</h2></summary><ol>
    ${step(call ? `<a href="/calls/${Number(call.id)}">Take call #${Number(call.id)}</a>` : '<a href="/calls?view=unassigned">Take a waiting call</a>', `${call ? `(${escape(call.title)}). ` : ''}Claim it, add the part and finish it the way your counter would.`)}
    ${step('Ask the part finder.', 'On a call with a vehicle, type the part. Try “water pump” on a 2008 Ford F-150 5.4L: the counter already taught it that one, so it answers without the AI.')}
    ${step('<a href="/deliveries">Move a delivery along.</a>', 'Mark one out for delivery or delivered. A customer with an online account sees it change.')}
    ${step('<a href="/portal/login" target="_blank" rel="noopener">See the customer’s side.</a>', `Sign in as ${escape(DEMO.customer.username)} (password ${escape(DEMO.customer.password)}) in a private window: ${escape(DEMO.customer.business)} has a request out for delivery and one waiting.`)}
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
