# The public page and opening hours

The shop has no other website, so `/` is it (Apex Auto Supply is a fictional stand-in: put the real shop's details in `src/domain/shop.js`). Signed out, `/` shows the shop's page; signed in, it is Today.

## What's on it
The hero is the **part finder**: year, make, model (or the VIN) and the part. It sends them to `/order`, which keeps them in a two-hour `parts_draft` cookie and goes to sign-in (or straight to the new-request form if they're signed in already). After signing in, by any route, `/portal` forwards to the new-request form with everything filled in; the cookie goes once the request is sent. The part cards link back to the finder with the part filled in (`/?part=Battery#finder`).

Below it: what we carry (four photo cards: brakes, engine, suspension and trucks; then every category), how ordering online works, with an example of a request's progress, services at the counter, a way into online ordering (`/portal/login`), store hours with an "open now / closes at" line, address and directions, service areas, about us, a short FAQ, and a small "Staff sign in" link in the footer. It also carries a description, a canonical link (when `PUBLIC_URL` is set) and `AutoPartsStore` structured data, plus `/robots.txt` and, with `PUBLIC_URL`, `/sitemap.xml`. Private areas (`/staff`, `/portal`, `/join`, `/hello`, `/badge`, `/d`) are disallowed.

## Pictures
The photos are free to use under the [Unsplash License](https://unsplash.com/license), served from `images.unsplash.com` (allowed in the page's `img-src`), and listed with their photographers in `SHOP.photos` in `src/domain/shop.js`; the footer credits them. A real shop swaps in its own: put the address of each in `SHOP.photos`, or add `public/hero-photo.webp` (about 1200 x 1200) and the hero uses it instead. The same photos sit faintly behind the plain staff pages (`public/background.js`, which keeps its own copy of the list).

The logo, icons and social card are in `public/`. Replace `og-image.jpg` (1200 x 630) with a matching card.

## Changing the words
Everything the page says lives in `src/domain/shop.js` (contact details, hours, services, story). The weekly hours there also drive the app.

`showPartners` is off. The source text listed local and regional businesses; naming other businesses publicly is the owner's call, so turn it on once they have agreed.

## Hours
`src/domain/hours.js` works out whether the shop is open in `TIME_ZONE`, so daylight saving needs no care. Managers add holiday closures and special hours at **Hours** (`hours.manage`); they appear on the public page and are audited. Portal customers see "We're closed. We'll see this when we open tomorrow at 7:30 AM" on the new-request page and their request list when the shop is closed.
