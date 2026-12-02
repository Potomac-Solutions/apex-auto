// The kinds of parts counter Apex Auto can be shown as in a Potomac Solutions preview (src/web/preview.js).
//
// The demo's own shop is an auto parts store. A visitor who runs a tire shop should see a tire
// shop: what it carries, its photographs and a look of its own. potomac.solutions picks the kind
// (`business.variant`, from its demoVariants.json) and this file holds what each kind shows.
// Every kind is still a counter that matches a part to a machine by year, make and model, so the
// part finder, online requests and the staff side work as they are; only the public page's words,
// photographs and colours change.
//
// To add a kind: add it here under the id potomac.solutions sends, with everything below.
// test/variants.test.js checks the shape. `featured` keeps the shop's four photo slots (brakes,
// electrical, engine, trucks); `engine` is also the photo beside "For the trade".
//
// Photographs are from Unsplash (free to use under the Unsplash License), loaded from
// images.unsplash.com by photo id; nothing is copied into this repository.

const tokens = (map) => `:root{${Object.entries(map).map(([name, value]) => `--${name}:${value}`).join(';')}}`;
const photo = (id, alt) => ({ id: `photo-${id}`, alt });

export const variants = {
  // ---- A tire shop: black rubber, safety yellow and white; wide, heavy condensed capitals. ----
  tires: {
    css: `${tokens({ graphite: '#0e0e0f', steel: '#1b1b1d', 'steel-2': '#2a2a2d', primary: '#1b1b1d', 'primary-2': '#3a3a3f', accent: '#ffd400', 'accent-2': '#b89500', paper: '#f5f5f2', 'paper-2': '#e8e8e3', display: 'Impact,"Haettenschweiler","Arial Narrow Bold","Arial Narrow",sans-serif' })}
.headline{font-weight:400;letter-spacing:.01em;text-transform:uppercase;line-height:.95}
.head h2,.cta h2,.finder h2{font-weight:400;letter-spacing:.02em;text-transform:uppercase}
.hero h1{font-weight:400;letter-spacing:.22em}
.top{border-bottom:.3rem solid var(--accent)}
.cta{border-top:0;background:var(--graphite) repeating-linear-gradient(135deg,rgb(255 212 0/.12) 0 1.2rem,transparent 0 2.4rem)}
.featured .card-photo{border-radius:50%;aspect-ratio:1;object-fit:cover;width:70%;margin:1rem auto 0;display:block;outline:.5rem solid var(--graphite)}
.btn{border-radius:.25rem;text-transform:uppercase;letter-spacing:.05em}`,
    shop: (name) => ({
      tagline: 'Tires and wheels, mounted and balanced',
      headline: ['The right tire,', 'on today.'],
      intro: `${name} fits tires for cars, trucks, trailers and tractors. Tell us what you drive and how you drive it, and we’ll match the tire, the size and the price before you come in.`,
      story: `${name} started with one bay and a simple idea: the person behind the counter should know the tire, the vehicle and the road it’s driven on.`,
      photos: {
        hero: photo('1578844251758-2f71da64c96f', 'Stacks of car tires'),
        brakes: photo('1571335746824-742511d49bce', 'Four vehicle tires in a row'),
        electrical: photo('1505061903872-3a9f31cb3a22', 'An all-terrain tire on a black wheel'),
        engine: photo('1623564493214-6137dff043ad', 'A silver and black car wheel'),
        trucks: photo('1778226818769-719f20055665', 'The wheel of a large yellow machine'),
      },
      featured: [
        ['brakes', 'Car and crossover tires', 'All-season, touring and winter sets, matched to your size and your commute.', 'All-season tires, set of four'],
        ['electrical', 'Truck and all-terrain', 'Load-rated tires for the work truck and the weekend trail.', 'All-terrain truck tires'],
        ['engine', 'Wheels', 'Steel and alloy wheels, lug nuts, sensors and valve stems.', 'Replacement wheel'],
        ['trucks', 'Farm, trailer and equipment', 'Trailer, implement, skid-steer and tractor tires, on the shelf or here fast.', 'Trailer tires'],
      ],
      categories: [
        ['All-season', 'Touring and highway tires for cars and crossovers'],
        ['Winter', 'Studded, studless and severe-snow rated'],
        ['All-terrain and mud', 'Light truck and SUV, load range C to E'],
        ['Trailer', 'Radial and bias, utility to gooseneck'],
        ['Farm and implement', 'Front, rear and flotation tires'],
        ['Wheels', 'Steel, alloy, spacers and hardware'],
        ['Tubes and repair', 'Tubes, plugs, patches and valve stems'],
        ['Batteries and wipers', 'While it’s on the lift'],
      ],
      specialties: [
        ['Mount and balance', 'Included with every set bought here.'],
        ['Flat repair', 'Plugged and patched from the inside, the right way.'],
        ['Seasonal changeover', 'Winters on in the fall, off in the spring. We’ll store the other set.'],
        ['Tire recycling', 'We take your old ones.'],
      ],
      professionals: ['Fleet pricing', 'On-site service calls', 'Size matching', 'Same-day turnaround'],
      commitments: [
        ['Honest advice', 'If there’s tread left, we’ll tell you.'],
        ['Fair prices', 'Out-the-door pricing, with fleet rates for the trade.'],
        ['Answers, fast', 'Call, stop in or send a request online. We get back to you.'],
      ],
      faq: [
        ['How do I find my tire size?', 'It’s on the sidewall, like 265/70R17. Or send the year, make and model and we’ll look it up.'],
        ['Can I order tires outside store hours?', 'Yes. Send a request online any time and we’ll see it when we open.'],
        ['Do you repair flats?', 'Yes, when the puncture is in the tread. We’ll tell you straight if it isn’t safe to fix.'],
        ['Do you take old tires?', 'Yes. There’s a small disposal fee per tire.'],
      ],
      words: {
        kind: 'Tires',
        description: 'tires and wheels for cars, trucks, trailers and tractors, mounted and balanced',
        schema: 'TireShop',
        finder: { make: 'Ford', model: 'F-150', part: 'Four all-terrain tires, 265/70R17', vin: 'Have the VIN? It’s even better.' },
        fact: ['Free', 'flat checks and air'],
        parts: { heading: 'Tires for the car, the truck and the tractor', line: 'On the rack or here fast. Tap one to ask for it.' },
        tracker: { vehicle: '2016 Ford F-150', part: 'Four all-terrain tires, 265/70R17', price: '$742.00' },
        trade: { kicker: 'Fleets, farms and shops', heading: 'An account for the people who keep things rolling', who: 'Fleet managers, farmers and repair shops' },
        find: 'Find my tires',
      },
    }),
  },

  // ---- A tractor and farm equipment parts counter: field green, harvest yellow and cream; a sturdy serif. ----
  'farm-supply': {
    css: `${tokens({ graphite: '#16210f', steel: '#22331a', 'steel-2': '#2f4624', primary: '#2f5d1e', 'primary-2': '#3f7a28', accent: '#f7c81e', 'accent-2': '#a67f00', paper: '#f7f4e8', 'paper-2': '#ebe6d2', display: 'Rockwell,"Roboto Slab","Courier New",Georgia,serif' })}
.headline{font-weight:700;letter-spacing:-.02em}
.head h2,.cta h2,.finder h2{font-weight:700;letter-spacing:-.01em}
.top{background:var(--graphite);border-bottom:.3rem solid var(--accent)}
.finder{border-radius:.4rem;border-top-width:.5rem}
.featured li a,.card{border-radius:.4rem}
.cta{border-top:.6rem double var(--accent)}
.btn{border-radius:.3rem}`,
    shop: (name) => ({
      tagline: 'Parts for tractors and farm equipment',
      headline: ['The right part,', 'before the rain.'],
      intro: `${name} keeps tractors, balers and mowers running. Give us the make, the model and what broke, and we’ll match the part and tell you when it’s here.`,
      story: `${name} started behind a parts counter in hay season, with a simple idea: the person on the phone should know the machine and what it’s like to have it down.`,
      photos: {
        hero: photo('1594771804886-a933bb2d609b', 'A green tractor in a field under a blue sky'),
        brakes: photo('1614977645540-7abd88ba8e56', 'A green and yellow tractor in a shop'),
        electrical: photo('1783917131968-db105832cdf8', 'A tractor pulling a baler through a field'),
        engine: photo('1758482396367-fc331a89f3c2', 'A tractor plowing a field'),
        trucks: photo('1635174815612-fd9636f70146', 'Two combines in a wheat field'),
      },
      featured: [
        ['brakes', 'Filters and fluids', 'Engine, hydraulic and fuel filters, and the oil that goes with them.', 'Hydraulic filter'],
        ['electrical', 'Hay and forage', 'Baler belts, knives, tines, twine and net wrap.', 'Baler belt'],
        ['engine', 'Tillage and wear parts', 'Points, shares, sweeps, discs and bearings.', 'Disc blades'],
        ['trucks', 'Harvest', 'Sickle sections, guards, chains and concaves.', 'Sickle sections'],
      ],
      categories: [
        ['Engine', 'Filters, belts, injectors, gaskets'],
        ['Hydraulics', 'Hoses made while you wait, couplers, cylinders, pumps'],
        ['PTO and driveline', 'Shafts, yokes, U-joints, shear bolts'],
        ['Electrical', 'Batteries, starters, alternators, lights'],
        ['Hay tools', 'Belts, tines, knives, twine'],
        ['Tillage', 'Points, sweeps, discs, bearings'],
        ['Tires and wheels', 'Fronts, rears, implement tires, tubes'],
        ['Hardware', 'Pins, clips, chain, grade 8 bolts'],
      ],
      specialties: [
        ['Hydraulic hoses made here', 'Bring the old one and wait ten minutes.'],
        ['Parts lookup by serial number', 'We’ll find the right book for your machine.'],
        ['Special orders', 'Not on the shelf? Usually here next day.'],
        ['After-hours pickup', 'In hay season, call. We’ll meet you.'],
      ],
      professionals: ['Farm accounts', 'Special ordering', 'Parts books and diagrams', 'Next-day freight'],
      commitments: [
        ['Honest advice', 'If it can be fixed, we’ll say so.'],
        ['Fair prices', 'Competitive pricing, with farm accounts billed monthly.'],
        ['Answers, fast', 'Call, stop in or send a request online. We get back to you.'],
      ],
      faq: [
        ['Can you look up a part with my serial number?', 'Yes. Send the make, model and serial number, or a photo of the old part, and we’ll match it.'],
        ['Can I order parts outside store hours?', 'Yes. Send a request online any time and we’ll see it when we open.'],
        ['Do you make hydraulic hoses?', 'Yes, while you wait. Bring the old hose or its length and fittings.'],
        ['Do you carry parts for older tractors?', 'Often. Ask; if we don’t have it, we know who does.'],
      ],
      makes: ['John Deere', 'Kubota', 'Case IH', 'New Holland', 'Massey Ferguson', 'Ford', 'International', 'Allis-Chalmers', 'Mahindra', 'Bobcat', 'Vermeer', 'Hesston'],
      words: {
        kind: 'Tractor and Farm Equipment Parts',
        description: 'parts for tractors and farm equipment, hydraulic hoses made while you wait, and special orders',
        schema: 'Store',
        finder: { make: 'John Deere', model: '5075E', part: 'Hydraulic filter and 5 gallons of fluid', vin: 'Have the serial number? It’s even better.' },
        fact: ['10 minutes', 'for a new hydraulic hose'],
        parts: { heading: 'Parts for the tractor, the baler and the mower', line: 'Old iron and new, on the shelf or here fast. Tap one to ask for it.' },
        tracker: { vehicle: '2014 John Deere 5075E', part: 'Hydraulic filter and 5 gallons of fluid', price: '$186.40' },
        trade: { kicker: 'Farms, custom operators and shops', heading: 'An account for the people who can’t be down', who: 'Farmers, custom operators and repair shops' },
        find: 'Find my part',
      },
    }),
  },

  // ---- A powersports parts counter: black, race red and white; slanted, fast capitals. ----
  powersports: {
    css: `${tokens({ graphite: '#0d0d10', steel: '#17171c', 'steel-2': '#24242b', primary: '#c8102e', 'primary-2': '#e0243f', accent: '#ff2e2e', 'accent-2': '#c8102e', paper: '#f4f4f6', 'paper-2': '#e6e6ea', display: '"Arial Narrow","Helvetica Neue",Arial,sans-serif' })}
.headline{font-style:italic;text-transform:uppercase;letter-spacing:-.02em}
.headline em{font-style:italic}
.head h2,.cta h2,.finder h2{font-style:italic;text-transform:uppercase}
.btn.accent{color:#fff}
.top{border-bottom:.25rem solid var(--accent)}
.finder{border-radius:.3rem;transform:skewY(-1deg)}
.finder>*{transform:skewY(1deg)}
.featured .card-photo{clip-path:polygon(0 0,100% 0,100% 86%,0 100%)}
.cta{border-top:0;background:linear-gradient(100deg,var(--graphite) 0 62%,var(--accent-2) 62% 100%)}
.btn{border-radius:.2rem;font-style:italic;text-transform:uppercase}`,
    shop: (name) => ({
      tagline: 'Parts for ATVs, side-by-sides and dirt bikes',
      headline: ['The right part,', 'back on the trail.'],
      intro: `${name} keeps ATVs, side-by-sides and dirt bikes running. Tell us the machine and what broke, and we’ll match the part and have it ready before the weekend.`,
      story: `${name} started in a garage full of half-built bikes, with a simple idea: the person behind the counter should ride what they sell parts for.`,
      photos: {
        hero: photo('1588673845727-d6499f7fa6ba', 'An ATV parked in a field'),
        brakes: photo('1560815973-62addaa1ac46', 'An ATV parked on dirt'),
        electrical: photo('1687265769434-6930a0dc08ef', 'A red dirt bike parked on grass'),
        engine: photo('1517962140171-2dfc01caecb7', 'A side-by-side driving across open ground'),
        trucks: photo('1590506995460-d0d9892b54da', 'A black and red motorcycle helmet'),
      },
      featured: [
        ['brakes', 'ATV parts', 'Tires, axles, bearings, brakes and winch parts.', 'ATV tires'],
        ['electrical', 'Dirt bike parts', 'Chains, sprockets, top-end kits, plastics and levers.', 'Chain and sprocket kit'],
        ['engine', 'Side-by-side parts', 'Drive belts, clutches, CV axles and windshields.', 'Drive belt'],
        ['trucks', 'Helmets and gear', 'Helmets, goggles, gloves and boots, in stock to try on.', 'Helmet'],
      ],
      categories: [
        ['Engine', 'Top-end kits, gaskets, plugs, filters'],
        ['Drive', 'Belts, clutches, chains, sprockets'],
        ['Tires and wheels', 'Trail, mud and sand, tubes and beadlocks'],
        ['Suspension', 'Shocks, bushings, A-arms, bearings'],
        ['Brakes', 'Pads, rotors, lines, fluid'],
        ['Electrical', 'Batteries, stators, lights, winches'],
        ['Oil and chemicals', 'Two-stroke, four-stroke, chain lube'],
        ['Riding gear', 'Helmets, goggles, gloves, boots'],
      ],
      specialties: [
        ['Parts diagrams', 'We’ll pull the exploded view for your machine and find the piece.'],
        ['Tire mounting', 'Bring the wheels; we’ll mount what you buy.'],
        ['Special orders', 'Not on the wall? Usually here in two days.'],
        ['Battery testing', 'Free, before you buy a new one.'],
      ],
      professionals: ['Shop pricing', 'Special ordering', 'Parts diagrams', 'Fast turnaround'],
      commitments: [
        ['Honest advice', 'If the cheap one’s fine, we’ll say so.'],
        ['Fair prices', 'Competitive pricing, with shop rates for the trade.'],
        ['Answers, fast', 'Call, stop in or send a request online. We get back to you.'],
      ],
      faq: [
        ['Can you look up a part with my VIN?', 'Yes. Send the VIN, or the year, make and model, and we’ll pull the diagram and match it.'],
        ['Can I order parts outside store hours?', 'Yes. Send a request online any time and we’ll see it when we open.'],
        ['Do you mount tires?', 'Yes, on loose wheels, for tires bought here.'],
        ['Do you carry parts for older machines?', 'Often. Ask; if we can’t get it new, we’ll say so.'],
      ],
      makes: ['Honda', 'Yamaha', 'Kawasaki', 'Suzuki', 'Polaris', 'Can-Am', 'KTM', 'Arctic Cat', 'CFMOTO', 'Husqvarna', 'Kubota', 'John Deere'],
      words: {
        kind: 'Powersports Parts',
        description: 'parts for ATVs, side-by-sides and dirt bikes, riding gear and special orders',
        schema: 'Store',
        finder: { make: 'Polaris', model: 'Ranger 1000', part: 'Drive belt', vin: 'Have the VIN? It’s even better.' },
        fact: ['Free', 'battery tests'],
        parts: { heading: 'Parts for the quad, the side-by-side and the bike', line: 'On the wall or here fast. Tap one to ask for it.' },
        tracker: { vehicle: '2019 Polaris Ranger 1000', part: 'Drive belt', price: '$186.40' },
        trade: { kicker: 'Shops, outfitters and clubs', heading: 'An account for the people who keep them running', who: 'Repair shops, outfitters and rental fleets' },
        find: 'Find my part',
      },
    }),
  },
};
