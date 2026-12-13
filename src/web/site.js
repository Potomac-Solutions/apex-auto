// The shop's public page: who we are, what we carry, when we're open, where to find us, and a way in
// to order parts online. Everything it says comes from src/domain/shop.js.
import { existsSync } from 'node:fs';
import { esc } from './html.js';
import { layout, logoHtml } from './ui.js';
import { SHOP } from '../domain/shop.js';
import { openingSpec, weekTable } from '../domain/hours.js';

// Drop a photo here (public/hero-photo.webp, about 1200 x 1200) and the hero uses it instead of the badge art.
const HERO_PHOTO = new URL('../../public/hero-photo.webp', import.meta.url);

const telOf = (shop) => `tel:${shop.phoneLink}`;
const mapsUrl = (a) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${a.street}, ${a.city}, ${a.state} ${a.zip}`)}`;
const list = (rows) => `<ul class="cards">${rows.map(([h, t]) => `<li><strong>${esc(h)}</strong><span>${esc(t)}</span></li>`).join('')}</ul>`;

/** Structured data for search engines: the shop as a local business. Everything in it is escaped for a script tag. */
export function jsonLd(shop, url) {
  const data = {
    '@context': 'https://schema.org',
    '@type': shop.words?.schema ?? 'AutoPartsStore',
    '@id': `${url || ''}/#shop`,
    name: shop.name,
    areaServed: [{ '@type': 'City', name: shop.address.city }, ...shop.serviceAreas.map(([state]) => ({ '@type': 'State', name: state }))],
    hasMap: mapsUrl(shop.address),
    ...(url ? { image: [`${url}/assets/og-image.jpg`], logo: `${url}/assets/icon-512.png` } : {}),
    makesOffer: [...shop.categories, ...shop.specialties].map(([name, description]) => ({ '@type': 'Offer', itemOffered: { '@type': 'Service', name, description } })),
    description: shop.tagline,
    telephone: shop.phone,
    email: shop.email,
    foundingDate: String(shop.founded),
    ...(url ? { url } : {}),
    address: { '@type': 'PostalAddress', streetAddress: shop.address.street, addressLocality: shop.address.city, addressRegion: shop.address.state, postalCode: shop.address.zip, addressCountry: 'US' },
    openingHoursSpecification: openingSpec(shop.hours),
  };
  return JSON.stringify(data).replace(/</g, '\\u003c');
}

export function createSite({ config, app, now, shop = SHOP, demo = false }) {
  // In the public demo the shop's number and address are made up: those buttons explain, rather than dial a number nobody answers.
  const tel = demo ? () => '/demo/made-up?what=call' : telOf;
  const directions = demo ? () => '/demo/made-up?what=directions' : mapsUrl;
  const base = () => (config.publicUrl ? config.publicUrl.replace(/\/$/, '') : '');
  const originOf = (req) => (req?.headers?.host ? `${req.headers['x-forwarded-proto'] === 'https' ? 'https' : 'http'}://${req.headers.host}` : '');

  /** An Unsplash photo at a given width, with a 2× source for sharp screens. */
  const pic = (photo, w, h, cls = '', { eager = false, sizes = '' } = {}) => {
    if (!photo) return '';
    const src = (width) => `https://images.unsplash.com/${photo.id}?auto=format&fit=crop&w=${width}&h=${Math.round((width * h) / w)}&q=70`;
    return `<img${cls ? ` class="${cls}"` : ''} src="${esc(src(w))}" srcset="${esc(src(w))} 1x, ${esc(src(w * 2))} 2x" width="${w}" height="${h}" alt="${esc(photo.alt ?? '')}"${eager ? ' fetchpriority="high"' : ' loading="lazy"'} decoding="async"${sizes ? ` sizes="${sizes}"` : ''}>`;
  };

  /** The part finder: year, make, model (or VIN) and the part. It carries into an online request (/order). */
  function finder(prefill = '') {
    const eg = shop.words.finder;
    const year = new Date(now()).getUTCFullYear() + 1;
    // Back to 1950: the page says tractors, and a counter sees plenty of old ones.
    const years = Array.from({ length: year - 1949 }, (_, i) => year - i);
    return `<form class="finder" method="get" action="/order" aria-labelledby="finder-title">
      <h2 id="finder-title">What are you working on?</h2>
      <div class="finder-grid">
        <label>Year<select name="year"><option value="">Year</option>${years.map((y) => `<option>${y}</option>`).join('')}</select></label>
        <label>Make<input name="make" list="makes" maxlength="40" autocomplete="off" placeholder="${esc(eg.make)}"></label>
        <label>Model<input name="model" maxlength="60" autocomplete="off" placeholder="${esc(eg.model)}"></label>
        <label class="wide">Part you need<input name="part" maxlength="160" autocomplete="off" placeholder="${esc(eg.part)}" value="${esc(prefill)}"></label>
      </div>
      <datalist id="makes">${shop.makes.map((m) => `<option value="${esc(m)}">`).join('')}</datalist>
      <details class="vin"><summary>${esc(eg.vin)}</summary><label>VIN<input name="vin" maxlength="17" autocomplete="off" spellcheck="false" placeholder="17 characters, on the dash or door"></label></details>
      <button class="btn accent lg">Check it with the counter</button>
      <p class="finder-note">A real person matches the part and replies with price and availability${shop.delivers ? ', then you pick it up or we deliver' : ''}. No account needed: leave a name and number and you’ll get a page to watch it move.</p>
    </form>`;
  }

  function body(prefill = '') {
    const state = app.hours.state();
    const closures = app.hours.upcoming(30);
    const week = weekTable(now(), config.zone, shop.hours);
    const a = shop.address;
    const year = new Date(now()).getUTCFullYear();
    const years = year - shop.founded;
    const days = Object.keys(shop.hours).length;
    const photos = shop.photos ?? {};
    const facts = [
      [`${years}+`, 'years behind the counter'],
      [`${days} days`, 'a week, open'],
      shop.words.fact,
      [shop.delivers ? 'Delivered' : 'Special orders', shop.delivers ? 'to shops and driveways' : 'when it’s not on the shelf'],
    ];
    const ownHero = existsSync(HERO_PHOTO);
    const hero = ownHero
      ? `<img class="hero-bg" src="/assets/hero-photo.webp" width="1200" height="1200" alt="" fetchpriority="high">`
      : pic(photos.hero, 1600, 1000, 'hero-bg', { eager: true });
    const [line1, line2] = shop.headline ?? ['Find the right part.', 'Get back on the road.'];
    const towns = shop.serviceAreas.map(([st, list]) => [st, list.split(',').map((t) => t.trim()).filter(Boolean)]);
    const credits = [...new Map([...Object.values(photos).filter((x) => x && x.id), ...(photos.backgrounds ?? [])].map((x) => [x.by, x])).keys()].filter(Boolean);
    const w = shop.words;
    const findLink = (part) => `/?part=${encodeURIComponent(part)}#finder`;
    return `
<header class="top">
  <div class="wrap bar">
    ${logoHtml(shop.name)}
    <nav aria-label="Main"><a href="#finder">Find a part</a><a href="#parts">Parts</a><a href="#trade">For the trade</a><a href="#hours">Hours</a><a href="#find">Find us</a></nav>
    <a class="btn ghost sm hide-sm" href="/portal/login">Sign in</a>
    <a class="btn accent sm" href="${tel(shop)}">Call<span class="num">&nbsp;${esc(shop.phone)}</span></a>
  </div>
</header>

<section class="hero" id="finder">
  ${hero}
  <div class="wrap hero-grid">
    <div class="hero-copy">
      <p class="open-now ${state.open ? 'is-open' : 'is-closed'}" role="status"><span class="dot" aria-hidden="true"></span>${esc(state.text)}</p>
      <h1>${esc(shop.name)}</h1>
      <p class="headline"><span>${esc(line1)}</span> <em>${esc(line2)}</em></p>
      <p class="lede">${esc(shop.intro)}</p>
      <ul class="hero-facts">${facts.map(([v, l]) => `<li><strong>${esc(v)}</strong> ${esc(l)}</li>`).join('')}</ul>
    </div>
    ${finder(prefill)}
  </div>
</section>

<section class="sec" id="parts"><div class="wrap">
  <header class="head"><p class="kicker">What we carry</p><h2>${esc(w.parts.heading)}</h2><p>${esc(w.parts.line)}</p></header>
  <ul class="featured">${shop.featured.map(([key, title, text, ask]) => `<li><a href="${esc(findLink(ask))}">${pic(photos[key], 640, 480, 'card-photo')}<span class="card-words"><strong>${esc(title)}</strong><span>${esc(text)}</span><b class="go">Ask for ${esc(ask.toLowerCase())}</b></span></a></li>`).join('')}</ul>
  <ul class="all-parts" aria-label="Everything else we carry">${shop.categories.filter(([h]) => !shop.featured.some(([, title]) => title.toLowerCase().includes(h.toLowerCase()))).map(([h, t]) => `<li><a href="${esc(findLink(h))}"><strong>${esc(h)}</strong><span>${esc(t)}</span></a></li>`).join('')}</ul>
</div></section>

<section class="sec how" id="online"><div class="wrap split">
  <div>
    <header class="head left"><p class="kicker">Order online</p><h2>Send it any time. Watch it come together.</h2></header>
    <ol class="steps">
      <li><b>1</b><div><h3>Tell us the vehicle and the part</h3><p>Add the VIN, a photo of the old part or its measurements if you have them.</p></div></li>
      <li><b>2</b><div><h3>The counter matches it</h3><p>Someone who knows parts checks it by hand and replies with the price and when it’s ready.</p></div></li>
      <li><b>3</b><div><h3>${shop.delivers ? 'Pick it up, or we bring it' : 'Pick it up'}</h3><p>${esc(shop.afterHours)}</p></div></li>
    </ol>
    <div class="actions"><a class="btn primary lg" href="#finder">Start with your vehicle</a><a class="btn outline lg" href="/portal/login">Sign in</a></div>
  </div>
  <figure class="tracker" aria-label="An example of how a request shows its progress">
    <figcaption>Request #2047 · ${esc(w.tracker.vehicle)}</figcaption>
    <p class="tracker-part">${esc(w.tracker.part)}</p>
    <ol>
      <li class="done"><span>Received</span><small>7:42 am</small></li>
      <li class="done"><span>Found it · ${esc(w.tracker.price)}</span><small>8:05 am</small></li>
      <li class="now"><span>${shop.delivers ? 'Out for delivery' : 'Ready for pickup'}</span><small>8:31 am</small></li>
      <li><span>${shop.delivers ? 'Delivered' : 'Picked up'}</span></li>
    </ol>
    <p class="tracker-note">An example. Yours updates as the counter works on it.</p>
  </figure>
</div></section>

<section class="sec dark" id="services"><div class="wrap">
  <header class="head"><p class="kicker">More than parts</p><h2>At the counter</h2></header>
  <ol class="services">${shop.specialties.map(([h, t], i) => `<li><b>${String(i + 1).padStart(2, '0')}</b><h3>${esc(h)}</h3><p>${esc(t)}</p></li>`).join('')}</ol>
</div></section>

<section class="sec trade" id="trade"><div class="wrap split">
  <div>
    <header class="head left"><p class="kicker">${esc(w.trade.kicker)}</p><h2>${esc(w.trade.heading)}</h2></header>
    <p>${esc(w.trade.who)} get ${shop.professionals.map((x) => esc(x.toLowerCase())).join(', ')}. Your whole crew can send requests from their phones, and every one is on one bill.</p>
    <ul class="checks">${shop.professionals.map((x) => `<li>${esc(x)}</li>`).join('')}<li>Your team’s requests in one place</li></ul>
    <div class="actions"><a class="btn accent lg" href="${tel(shop)}">Ask for a trade account</a></div>
  </div>
  ${pic(photos.engine, 720, 900, 'trade-photo')}
</div></section>

${shop.delivers ? `<section class="sec deliver" id="deliver"><div class="wrap split">
  ${pic(photos.delivery, 720, 540, 'deliver-photo')}
  <div>
    <header class="head left"><p class="kicker">Delivery</p><h2>We bring it to the shop, the job or the driveway</h2></header>
    <p>Choose delivery when you order online, or ask when you call. Outside these towns? Ask anyway; we’ll tell you straight.</p>
    <div class="towns">${towns.map(([st, list]) => `<div><h3>${esc(st)}</h3><ul>${list.map((t) => `<li>${esc(t)}</li>`).join('')}</ul></div>`).join('')}</div>
  </div>
</div></section>` : ''}

<section class="sec" id="hours"><div class="wrap two">
  <div class="card">
    <h2>Store hours</h2>
    <table class="hours"><tbody>${week.map((r) => `<tr${r.today ? ' class="today"' : ''}><th scope="row">${esc(r.day)}${r.today ? ' <small>today</small>' : ''}</th><td>${esc(r.hours)}</td></tr>`).join('')}</tbody></table>
    ${closures.length ? `<h3>Coming up</h3><ul class="plain">${closures.map((c) => `<li><span>${esc(new Date(`${c.date}T12:00:00Z`).toLocaleDateString('en-US', { timeZone: 'UTC', weekday: 'long', month: 'long', day: 'numeric' }))}</span><span>${esc(c.open ? `${c.note ? `${c.note}: ` : ''}special hours` : c.note ? `Closed (${c.note})` : 'Closed')}</span></li>`).join('')}</ul>` : '<p class="muted">Call ahead for holiday hours.</p>'}
  </div>
  <div class="card" id="find">
    <h2>Find us</h2>
    <address>${esc(a.street)}<br>${esc(a.city)}, ${esc(a.state)} ${esc(a.zip)}</address>
    <p>${esc(shop.directions)}</p>
    <p><a href="${tel(shop)}">${esc(shop.phone)}</a> · <a href="mailto:${esc(shop.email)}">${esc(shop.email)}</a></p>
    <p><a class="btn primary" href="${esc(directions(a))}" rel="noopener">Get directions</a></p>
  </div>
</div></section>

<section class="sec alt" id="about"><div class="wrap split">
  <div>
    <header class="head left"><p class="kicker">About us</p><h2>Behind the counter since ${esc(String(shop.founded))}</h2></header>
    <p class="story">${esc(shop.story)}</p>
  </div>
  <ul class="checks light">${shop.commitments.map(([h, t]) => `<li><strong>${esc(h)}</strong><span>${esc(t)}</span></li>`).join('')}</ul>
</div></section>

<section class="sec" id="faq"><div class="wrap narrow">
  <header class="head"><p class="kicker">Good to know</p><h2>Questions</h2></header>
  <div class="faq">${shop.faq.map(([q, ans]) => `<details><summary>${esc(q)}</summary><p>${esc(ans)}</p></details>`).join('')}</div>
</div></section>

<section class="cta"><div class="wrap">
  <h2>Ready when you are</h2>
  <p>Call the counter, stop in, or start with your vehicle and send it online.</p>
  <div class="actions center"><a class="btn accent lg" href="#finder">${esc(w.find)}</a><a class="btn ghost lg" href="${tel(shop)}">Call ${esc(shop.phone)}</a></div>
</div></section>

${shop.showPartners ? `<section class="sec alt" id="partners"><div class="wrap"><header class="head"><h2>Shops we work with</h2></header><h3>Around town</h3>${list(shop.partners.local)}<h3>Around the region</h3>${list(shop.partners.regional)}</div></section>` : ''}

<footer class="foot"><div class="wrap">
  <p><strong>${esc(shop.name)}</strong> · ${esc(a.street)}, ${esc(a.city)}, ${esc(a.state)} ${esc(a.zip)} · <a href="${tel(shop)}">${esc(shop.phone)}</a></p>
  <p class="muted">© ${year} ${esc(shop.name)} · <a href="/staff/sign-in">Staff sign in</a>${!ownHero && credits.length ? ` · Photos from <a href="https://unsplash.com/license" rel="noopener">Unsplash</a> by ${credits.map(esc).join(', ')}` : ''}</p>
</div></footer>`;
  }

  /** The home page for someone who isn't signed in. */
  function render(res, zubraPage, req) {
    const url = base() || originOf(req);
    const a = shop.address;
    const title = `${shop.name} | ${shop.words.kind} in ${a.city}, ${a.state}`;
    const description = `${shop.name} in ${a.city}, ${a.state}: ${shop.words.description}. Call ${shop.phone}.`;
    const image = url ? `${url}/assets/og-image.jpg` : '/assets/og-image.jpg';
    const alt = `${shop.name}, ${shop.words.kind.toLowerCase()} in ${a.city}, ${a.state}`;
    const head = `<meta name="description" content="${esc(description)}">
<meta name="author" content="${esc(shop.name)}">${url ? `\n<link rel="canonical" href="${esc(url)}/">` : ''}
<meta property="og:site_name" content="${esc(shop.name)}"><meta property="og:type" content="website"><meta property="og:locale" content="en_US">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(description)}">${url ? `<meta property="og:url" content="${esc(url)}/">` : ''}
<meta property="og:image" content="${esc(image)}"><meta property="og:image:type" content="image/jpeg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="${esc(alt)}">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${esc(title)}"><meta name="twitter:description" content="${esc(description)}"><meta name="twitter:image" content="${esc(image)}"><meta name="twitter:image:alt" content="${esc(alt)}">
<meta name="format-detection" content="telephone=yes">
<link rel="preconnect" href="https://images.unsplash.com" crossorigin>
<script type="application/ld+json">${jsonLd(shop, url)}</script>`;
    res.writeHead(200, {
      'content-type': 'text/html; charset=utf-8',
      'cache-control': 'no-cache',
      'content-security-policy': res.csp,
      'x-content-type-options': 'nosniff',
    });
    const prefill = String(new URL(req?.url ?? '/', 'http://x').searchParams.get('part') ?? '').replace(/[\u0000-\u001f<>]+/g, ' ').slice(0, 160);
    res.end(zubraPage.finish(layout({ title: shop.name, fullTitle: title, who: null, body: body(prefill), business: shop.name, head, sub: '', bodyClass: 'site', bare: true, index: true })));
  }

  const robots = () => `User-agent: *\nDisallow: /staff\nDisallow: /portal\nDisallow: /join/\nDisallow: /hello/\nDisallow: /badge/\nDisallow: /d/\nAllow: /\n${base() ? `Sitemap: ${base()}/sitemap.xml\n` : ''}`;
  const sitemap = () => `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${esc(base())}/</loc><lastmod>${new Date(now()).toISOString().slice(0, 10)}</lastmod></url></urlset>\n`;

  const manifest = () => JSON.stringify({
    name: shop.name, short_name: shop.name.split(' ').slice(0, 2).join(' '), description: shop.tagline, start_url: '/', scope: '/', display: 'standalone',
    background_color: '#0a1633', theme_color: '#0b132b',
    icons: [{ src: '/assets/icon-192.png', sizes: '192x192', type: 'image/png' }, { src: '/assets/icon-512.png', sizes: '512x512', type: 'image/png' }, { src: '/assets/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }],
  });

  return { render, manifest, robots, sitemap, hasUrl: () => Boolean(base()) };
}
