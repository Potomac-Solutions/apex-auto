import { configurePreview, darker, previewable } from '../web/preview.js';
import { variants } from './variants.js';
// What the public page and the app's opening hours say about the shop. Edit this file to change them.
// (Holiday closures are not here: managers add those from the Hours page.)
//
// Apex Auto Supply is a fictional business: swap in a real shop's details and the whole page follows.

const BASE_SHOP = Object.freeze({
  name: 'Apex Auto Supply',
  tagline: 'Your neighborhood auto parts store',
  founded: 2003,
  phone: '(555) 010-0142',
  phoneLink: '+15550100142',
  email: 'hello@apexautosupply.example',
  address: { street: '1200 Summit Ridge Road', city: 'Fairview', state: 'OH', zip: '44000' },
  directions: 'Just off Main Street, with plenty of parking right out front.',
  // Parts are delivered across the service areas below. Set to false if that stops being true.
  delivers: true,
  afterHours: 'Send us a request any time through online ordering and we’ll pick it up the moment we open. For the best selection and pricing, call us or stop in during store hours.',
  // Naming other businesses on a public page is the owner’s call: turn this on once they’ve agreed.
  showPartners: false,
  // Minutes after midnight, local time. A day left out is closed all day.
  hours: Object.freeze({
    mon: [450, 1080], tue: [450, 1080], wed: [450, 1080], thu: [450, 1080], fri: [450, 1080],
    sat: [450, 1020],
    sun: [540, 960],
  }),
  // The hero's two lines: what the shop promises, then how.
  headline: ['The right part,', 'the first time.'],
  // Photos, all free to use under the Unsplash License (unsplash.com/license). `id` is the photo's
  // address on images.unsplash.com; swap in the shop's own pictures by replacing these.
  photos: {
    hero: { id: 'photo-1727893304219-063d142ce6f3', alt: 'A car up on a lift in a repair shop', by: 'Mehmet Talha Onuk' },
    brakes: { id: 'photo-1778087432647-b84c500cc302', alt: 'A car wheel with red brake calipers', by: 'Osmany M Leyva Aldana' },
    electrical: { id: 'photo-1597766338171-86c9b5ce0c6c', alt: 'Battery cables on a car battery', by: 'Daniel, bestjumpstarterreview.com' },
    engine: { id: 'photo-1771340012319-0b4fca008b54', alt: 'A mechanic working on a car engine', by: 'Dextar Studio' },
    trucks: { id: 'photo-1554231316-a53dbe28b257', alt: 'A black pickup truck on a snowy road', by: 'Wesley Tingey' },
    delivery: { id: 'photo-1547269257-ee55681ca2cd', alt: 'A silver crew cab pickup on the road', by: 'Ken Wyatt' },
    // Behind the staff sign-in and other plain pages (public/background.js).
    backgrounds: [
      { id: 'photo-1509510779868-337c9f58ad54', by: 'Peter Pryharski' },
      { id: 'photo-1547269257-ee55681ca2cd', by: 'Ken Wyatt' },
      { id: 'photo-1554231316-a53dbe28b257', by: 'Wesley Tingey' },
      { id: 'photo-1727893304219-063d142ce6f3', by: 'Mehmet Talha Onuk' },
    ],
  },
  // Four kinds of part shown with a photo; every category is still listed beside them.
  featured: [
    ['brakes', 'Brakes', 'Pads, rotors, calipers and hardware, matched to your vehicle.', 'Brake pads and rotors'],
    ['electrical', 'Batteries and electrical', 'Free battery and charging tests, and the starter or alternator if it’s not the battery.', 'Battery'],
    ['engine', 'Engine and maintenance', 'Filters, plugs, belts, gaskets and the oil to go with them.', 'Oil change kit'],
    ['trucks', 'Trucks and SUVs', 'Heavy-duty parts for the work truck and the family hauler.', 'Heavy-duty shocks'],
  ],
  // Makes offered in the part finder; anything else can be typed.
  makes: ['Acura', 'Audi', 'BMW', 'Buick', 'Cadillac', 'Chevrolet', 'Chrysler', 'Dodge', 'Ford', 'GMC', 'Honda', 'Hyundai', 'Infiniti', 'Jeep', 'Kia', 'Lexus', 'Lincoln', 'Mazda', 'Mercedes-Benz', 'Mitsubishi', 'Nissan', 'Ram', 'Subaru', 'Tesla', 'Toyota', 'Volkswagen', 'Volvo', 'John Deere', 'Kubota'],
  intro: 'Apex Auto Supply is your source for quality parts, honest advice and fast answers. Whether you’re a weekend DIYer, a working mechanic or a fleet manager, we’ll help you find the right part the first time.',
  why: [
    ['Right part, first time', 'Bring your VIN, plate or the old part and we’ll match it.'],
    ['Quality you can trust', 'Trusted brands and a real warranty behind what we sell.'],
    ['Knowledgeable staff', 'Friendly people who know cars, trucks and equipment.'],
    ['Domestic and import', 'A deep catalog for the vehicles on your street.'],
  ],
  categories: [
    ['Engine', 'Oil, filters, spark plugs, belts, gaskets'],
    ['Brakes', 'Pads, rotors, drums, hydraulic components'],
    ['Suspension and steering', 'Shocks, struts, springs, steering components'],
    ['Electrical', 'Batteries, starters, alternators, lighting'],
    ['Cooling', 'Radiators, pumps, thermostats, coolants'],
    ['Exhaust', 'Mufflers, converters, exhaust pipes'],
    ['Drivetrain', 'Transmission parts, CV joints, driveline'],
    ['Body and trim', 'Mirrors, lights, wipers, weatherstripping'],
  ],
  specialties: [
    ['Free battery and charging tests', 'We’ll test yours before you buy a new one.'],
    ['Tool loaner program', 'Borrow specialty tools for the job with a refundable deposit.'],
    ['Special orders', 'Not on the shelf? We can usually get it fast.'],
    ['Oil and battery recycling', 'Bring in your used oil, batteries and cores.'],
  ],
  professionals: ['Volume pricing', 'Special ordering', 'Technical support', 'Fast turnaround'],
  story: 'Apex Auto Supply opened in 2003 with a simple idea: the person behind the counter should know the part, the vehicle and the job.',
  commitments: [
    ['Honest advice', 'If you don’t need it, we’ll tell you.'],
    ['Fair prices', 'Competitive pricing, with volume rates for the trade.'],
    ['Answers, fast', 'Call, stop in or send a request online. We get back to you.'],
  ],
  faq: [
    ['Can you look up a part with my VIN?', 'Yes. Bring your VIN, license plate or the old part, or send them with an online request, and we’ll match the right one.'],
    ['Can I order parts outside store hours?', 'Yes. Send a request online any time and we’ll see it when we open.'],
    ['Do you test batteries?', 'Yes, battery and charging-system tests are free.'],
    ['Do you take back old parts?', 'We recycle used oil and batteries, and take cores for parts that carry a core charge.'],
  ],
  serviceAreas: [
    ['Ohio', 'Fairview, Brookside, Cedar Hollow, Millbrook, Ridgeway, Stonebridge, Mountain View'],
    ['Pennsylvania', 'Elm Grove, Lakemont, Orchard Park, Pine Ridge, Westbrook, Kingsley, Harlan'],
  ],
  partners: { local: [], regional: [] },
  // The few words the public page says about the trade itself. A preview's kind of counter has its own (src/domain/variants.js).
  words: {
    kind: 'Auto Parts',
    description: 'quality auto parts, batteries, brakes and special orders',
    // schema.org's name for this kind of business.
    schema: 'AutoPartsStore',
    finder: { make: 'Ford', model: 'F-150', part: 'Front brake pads and rotors', vin: 'Have the VIN? It’s even better.' },
    fact: ['Free', 'battery and charging tests'],
    parts: { heading: 'Parts for the car, the truck and the tractor', line: 'Domestic and import, on the shelf or here fast. Tap one to ask for it.' },
    tracker: { vehicle: '2016 Ford F-150', part: 'Front brake pads and rotors', price: '$186.40' },
    trade: { kicker: 'Shops, fleets and farms', heading: 'An account for the people who fix things', who: 'Mechanics, body shops and fleet managers' },
    find: 'Find my part',
  },
});

// A Potomac Solutions preview (src/web/preview.js) shows a visitor's own business in these words.
export const SHOP = previewable('SHOP', BASE_SHOP);
const brandCss = (b) => `:root{--graphite:${darker(b.colorValue, 0.6)};--steel:${darker(b.colorValue, 0.45)};--steel-2:${darker(b.colorValue, 0.35)};--primary:${b.colorValue};--ring:${b.colorValue}}`;
configurePreview({
  overrides: (b, c) => {
    const kind = variants[b.variant];
    const worded = { tagline: c.heroTitle, headline: [c.heroTitle, c.heroEm], intro: c.intro, story: c.aboutText };
    if (!kind) return { SHOP: { name: b.name, ...worded } };
    // A kind of counter has its own words, photographs and look. Wording written for this business
    // (by Claude) goes over the kind's own; plain wording doesn't.
    return { SHOP: { name: b.name, ...kind.shop(b.name, b.town), ...(c.ai !== false ? worded : {}) } };
  },
  // A colour the visitor picked (Your Place) goes over the kind's own.
  css: (b) => (variants[b.variant] ? `${variants[b.variant].css}${b.colorChosen === false ? '' : brandCss(b)}` : brandCss(b)),
});
