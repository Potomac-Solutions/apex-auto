# Call Store

A call desk for the parts counter. Someone answers the phone, writes down what the caller needs, and the call goes into a shared queue that coworkers can see, claim, park, help with and finish. Customers and items are kept so the regulars are recognised and the same parts aren't described from scratch.

A call-intake and parts-ordering app for an auto parts store, shown here as the fictional Apex Auto Supply. Built on [Zubra](https://github.com/zubra-js/zubra), [Zubra UI](https://github.com/zubra-js/zubra-ui) and the Potomac kit (private). It takes the ideas of [Parts Counter](https://github.com/mnichols08/parts-counter) (the ticket is the unit of work; entering information should never take longer than writing it on paper) and drops the Rust/WASM core for plain Node.

## What it does

- **Calls.** A call can start with nothing. Add the caller, the request, part numbers, the vehicle or equipment, and notes in any order; it saves as you type. Press **N** anywhere to start one.
- **Caller lookup.** A customer number first: type `965` and press Enter, and customer 965 is on the call. Otherwise a phone number in any format (or just the last four digits), a name, or an account number. **No customer is a normal state**, and one can be attached later without starting over.
- **Shared queue.** All open, mine, unassigned, needs help, parked, finished. Claiming is one-winner: two people can't take the same call. Park a call and come back to it; ask anyone, or one coworker, for a hand.
- **Outcomes and history.** A call ends with what came of it (quoted, sold, no sale, unavailable, callback…). Every change is on the call's timeline, attributed to the person who made it.
- **Customers.** People and businesses, any number of phones, contacts, and a history of their calls.
- **Items.** A catalog anyone can add to mid-call; managers correct and retire.
- **Nudges.** Ask a coworker to look at a call, with an optional note. It appears as a toast if they have a page open, waits on their Today page until they say "Got it", and reaches their phone or desktop by Web Push if they've turned notifications on. Asking for help from someone, or assigning them a call, nudges them automatically.
- **Print.** Every call prints as a plain one-page ticket (`/calls/:id/print`); reports and the queue print cleanly too. Save as PDF from the print dialog.
- **How fast.** Reports show how long callers wait to be picked up, how often that beats your target, how long calls take to finish, who finished what, and the longest wait right now. Timing CSV for a spreadsheet.
- **Watching it run.** `/healthz`, one JSON log line per request (with durations), and a token-protected `/metrics` in Prometheus format for Grafana.
- **Staff.** Sign-in, invitations, password changes and roles (owner, manager, staff) from the kit. Reports and an activity log for managers.
- **Works without JavaScript.** Every page is server-rendered; autosave, live lookup and live queue updates are added on top.

- **Vehicle lookup and part finder.** VIN, year and model (closest match), or year / make / model / engine / drivetrain; then NAPA, Balkamp and Dorman numbers from the shop's own saved answers first and Claude only when nothing is saved. See `docs/parts-finder.md`.
- **Live.** Watch a coworker's call and suggest a part number to them, with a manager/owner switch (off by default).

## The public demo

`npm run demo` wipes the database, fills it with a working Apex Auto Supply (twenty parts, ten regulars, three weeks of made-up calls, seven open in today's queue, one customer with an online account), and starts it. Three staff sign-ins and one customer sign-in are shown on the sign-in pages:

| Who | Sign in | Password | Where |
| --- | --- | --- | --- |
| Owner | `owner@example.com` | `apex-owner-demo` | `/staff/sign-in`: everything |
| Manager | `manager@example.com` | `apex-manager-demo` | reports, catalog, hours |
| Counter staff | `counter@example.com` | `apex-counter-demo` | the queue and customers |
| Customer | `riley.morgan` | `apex-guest-demo` | `/portal/login` |

With `DEMO=1` (set by `npm run demo`) the server is a demo anyone can try (`src/demo.js`):

- Nobody can change a demo staff account: not its password, roles or name, or turn it off. Anything else a visitor does lasts until the next reset.
- It exits once a day at 4 am Eastern. On Railway, the service's Settings use the "always" restart policy, so it starts again with fresh data, the same sign-ins, and calls dated today.
- Backups are off, and nothing is really sold or sent.
- A strip at the top of every page says it's a demo and moves between the website, the back office and a customer's account in one tap (the kit's `kit/demo`, with the words in `demoStrip` in `src/demo.js`; `/demo/sign-in` and `/portal/demo-sign-in`). The sign-in pages have one-tap buttons too.

On Railway: set `DEMO=1`, `NODE_ENV=production`, `SESSION_SECRET` (32+ characters), `TRUSTED_PROXIES=1` and `PUBLIC_URL`. It needs no volume.

## Run it

Needs Node 22.13 or later.

```sh
npm install
npm run migrate          # creates data/call-store.db
npm run seed             # optional: a few customers and items
npm start                # http://localhost:3000
```

The first start prints a one-time link to make the first owner's account. Open it, choose an email and password, then invite everyone else from **People**.

```sh
npm test                 # unit, application and HTTP tests
npm run stress           # Zubra speed and memory benchmark (findings in docs/zubra-findings.md)
npm run build:islands    # only after editing a Svelte island in src/islands (the built files are committed)
```

Configuration is environment variables; see [`.env.example`](.env.example). `SESSION_SECRET` is required in production.

## How it is built

```
src/domain/   the rules: call lifecycle, outcomes, phone matching, who may do what. No I/O.
src/app/      what the store can do. Every action checks permission, and writes its audit entry
              and timeline event in the same transaction as the change.
src/infra/    SQLite, migrations, config, the kit's store seam.
src/web/      HTTP, pages, Zubra components. Calls src/app and nothing deeper.
migrations/   numbered SQL; the only way the schema changes.
vendor/       Zubra UI's components, copied at a recorded commit (vendor/MANIFEST.md). The kit is a dependency, not a copy.
```

The decisions are in [`docs/`](docs/): [stack](docs/decisions/0001-stack.md), [domain](docs/domain.md), [authorization](docs/authorization.md), [deploying and backups](docs/deploy.md).

## Not in this version

Inventory and ordering (the POS stays the source of truth), telephony integration, call transcription, research assistance, team chat, PTO, notifications, offline use, several stores. See [`docs/domain.md`](docs/domain.md#whats-next).

## Customer portal
Customers can send requests, measurements and photos online and follow updates. See [docs/portal.md](docs/portal.md).
The shop's public page and opening hours: see [docs/site.md](docs/site.md).
Scanning the special-order notebook by photo: see [docs/orders.md](docs/orders.md). Customer import and specialty jobs: [docs/import-and-jobs.md](docs/import-and-jobs.md).

## Previews from Your Place

[potomac.solutions/your-place/](https://potomac.solutions/your-place/) can show a visitor their own business on this demo. It makes a short-lived, signed link: this app's address plus `?preview=<token>`. `preview.js` checks the token with `potomac.solutions/api/preview` (set `PREVIEW_API` to point elsewhere), keeps it in a cookie, and for that visitor reads their business's name, town, colour and wording (written by Claude) in place of the demo's. A banner says it's a preview and has a "Show the original" link (`/preview/off`). The demo's own data, sign-ins and orders are the same for everyone, and nothing the visitor does is sent anywhere. Without a token, or once it expires, the demo is unchanged.

### Shown as another kind of counter

A preview can also say what kind of business the visitor runs (`business.variant`, chosen by potomac.solutions from what they typed or picked). `src/domain/variants.js` holds each kind this app knows: a tire shop, a tractor and farm equipment parts counter, and a powersports parts counter. For that visitor the public page's wording, photographs and colours are that kind's. Every kind is still a counter that matches a part to a machine by year, make and model, so the part finder, online requests and the staff side are unchanged.

Photographs for the kinds are from Unsplash, loaded from `images.unsplash.com` by photo id. The kinds use typefaces already on the visitor's device, so nothing new is served. A colour the visitor picked on Your Place goes over the kind's own. A kind the app doesn't know changes nothing but the name and wording. `test/variants.test.js` checks each kind's shape.
