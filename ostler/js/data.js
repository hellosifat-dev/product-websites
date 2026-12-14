// Everything the workshop knows: paints, sizes, parts, prices, the four starting bicycles, and how a build becomes a link.

export const PAINTS = {
  plum:    { name: 'Damson', hex: '#4a1f4f', ink: '#f3d58b', wall: '#efc7bb' },
  sky:     { name: 'Enamel sky', hex: '#7db9dd', ink: '#3a1230', wall: '#f2d27a' },
  custard: { name: 'Custard', hex: '#f0c24f', ink: '#3a1230', wall: '#b9d8ea' },
  oxide:   { name: 'Red oxide', hex: '#a83a2a', ink: '#f6dfae', wall: '#f2d27a' },
  fern:    { name: 'Fern', hex: '#4d7a4b', ink: '#f6e3b0', wall: '#f3c3b4' },
  primer:  { name: 'Primer pink', hex: '#eea69a', ink: '#4a1430', wall: '#cfe0c4' },
  bone:    { name: 'Bone', hex: '#eee4cf', ink: '#4a1f4f', wall: '#e79c8e' },
  ink:     { name: 'Coal', hex: '#241d2b', ink: '#e2a94a', wall: '#f2d27a' },
  brass:   { name: 'Brass plate', hex: '#d3983a', ink: '#3a1230', wall: '#d8cbe4', metal: 1 },
  steel:   { name: 'Bare steel', hex: '#a9a6ab', ink: '#2a1430', wall: '#f2d27a', metal: 1 },
};
export const FRAME_PAINTS = ['plum', 'sky', 'custard', 'oxide', 'fern', 'primer', 'bone', 'ink', 'steel'];
export const LUG_PAINTS = ['bone', 'custard', 'plum', 'oxide', 'sky', 'ink', 'brass', 'steel'];

// seat: seat tube, head: head tube, post: seat post showing, all in metres. inside: inside leg it suits, in cm
export const SIZES = {
  S: { name: 'Small', seat: 0.48, head: 0.105, post: 0.150, inside: [66, 76], cm: 50 },
  M: { name: 'Medium', seat: 0.54, head: 0.150, post: 0.160, inside: [76, 83], cm: 54 },
  L: { name: 'Large', seat: 0.59, head: 0.195, post: 0.170, inside: [83, 90], cm: 58 },
  XL: { name: 'Extra large', seat: 0.63, head: 0.235, post: 0.185, inside: [90, 100], cm: 62 },
};

// price in pounds, weight in grams
export const OPTIONS = {
  frame: { label: 'Frame', items: {
    diamond: { name: 'Diamond', price: 1950, g: 1980, note: 'The shape that has worked since 1885.' },
    step: { name: 'Low step', price: 2040, g: 2210, note: 'Two parallel tubes, so you can ride in a long coat.' } } },
  bars: { label: 'Handlebars', items: {
    drop: { name: 'Drop', price: 240, g: 620, note: 'Four places for your hands on a long day.' },
    flat: { name: 'Flat', price: 160, g: 480, note: 'Quick to steer in traffic.' },
    swept: { name: 'Swept back', price: 190, g: 560, note: 'Sit up and look over the hedges.' } } },
  gears: { label: 'Gears', items: {
    derail: { name: 'Nine speed', price: 420, g: 890, note: 'A wide spread for real hills.' },
    hub: { name: 'Eight in the hub', price: 560, g: 1580, note: 'Sealed away from the weather.' },
    single: { name: 'One speed', price: 140, g: 390, note: 'Nothing to adjust, ever.' } } },
  tyre: { label: 'Tyres', items: {
    slim: { name: '28 mm', price: 90, g: 520, note: 'Fast on good tarmac.' },
    all: { name: '38 mm', price: 110, g: 780, note: 'Towpaths, cobbles and potholes.' },
    balloon: { name: '50 mm', price: 130, g: 1120, note: 'A soft ride with a heavy load.' } } },
  bags: { label: 'Carrying', items: {
    none: { name: 'Nothing', price: 0, g: 0, note: 'Pockets only.' },
    bar: { name: 'Bar bag', price: 165, g: 480, note: 'Waxed cotton, opens toward you.' },
    panniers: { name: 'Two panniers', price: 390, g: 2100, note: 'Forty litres, on a steel rack.' },
    crate: { name: 'Front crate', price: 310, g: 2900, note: 'Ash slats. Holds a week of shopping or one patient dog.' } } },
};
export const SADDLES = { tan: { name: 'Tan', hex: '#a9622f' }, black: { name: 'Black', hex: '#241f26' }, oxblood: { name: 'Oxblood', hex: '#5e1a22' }, cream: { name: 'Cream', hex: '#e6d5b4' } };
export const EXTRAS = { guards: { name: 'Mudguards', price: 120, g: 460 }, lamp: { name: 'Dynamo lamp', price: 180, g: 310 }, tan: { name: 'Tan tyre walls', price: 20, g: 0 } };
const BASE = { price: 780, g: 4350 }; // wheels, saddle, crank, brakes and two days of assembly

export const STARTS = [
  { id: 'nightmail', name: 'Night Mail', price: 0, for: 'Long roads, early starts', text: 'Drop bars, nine gears and a lamp that runs off the front wheel. Built for leaving before everyone else is up.', cfg: { frame: 'diamond', size: 'M', paint: 'sky', lug: 'bone', bars: 'drop', gears: 'derail', tyre: 'slim', wall: 'tan', bags: 'none', saddle: 'tan', guards: false, lamp: true, name: '' } },
  { id: 'fellside', name: 'Fellside', price: 0, for: 'Weeks away', text: 'The same frame with room for mud, a steel rack and forty litres of luggage. It likes a hill with a pub behind it.', cfg: { frame: 'diamond', size: 'M', paint: 'fern', lug: 'custard', bars: 'drop', gears: 'derail', tyre: 'all', wall: 'tan', bags: 'panniers', saddle: 'tan', guards: true, lamp: true, name: '' } },
  { id: 'magpie', name: 'Magpie', price: 0, for: 'Town, every day', text: 'A low frame you can step through in a long coat, gears sealed in the hub, and bars that let you sit up straight.', cfg: { frame: 'step', size: 'M', paint: 'oxide', lug: 'custard', bars: 'swept', gears: 'hub', tyre: 'all', wall: 'black', bags: 'bar', saddle: 'cream', guards: true, lamp: true, name: '' } },
  { id: 'haywain', name: 'Haywain', price: 0, for: 'Carrying things', text: 'Fat tyres and an ash crate over the front wheel. It has moved a cello, a Christmas tree and most of a kitchen.', cfg: { frame: 'diamond', size: 'M', paint: 'plum', lug: 'brass', bars: 'flat', gears: 'hub', tyre: 'balloon', wall: 'tan', bags: 'crate', saddle: 'oxblood', guards: true, lamp: true, name: '' } },
];

export const pounds = (n) => '£' + Math.round(n).toLocaleString('en-GB');
export function sum(c) {
  let price = BASE.price, g = BASE.g; const rows = [['Wheels, saddle, crank, brakes and assembly', BASE.price]];
  for (const [k, o] of Object.entries(OPTIONS)) { const i = o.items[c[k]]; price += i.price; g += i.g; if (i.price) rows.push([`${o.label}: ${i.name.toLowerCase()}`, i.price]); }
  if (c.guards) { price += EXTRAS.guards.price; g += EXTRAS.guards.g; rows.push([EXTRAS.guards.name, EXTRAS.guards.price]); } if (c.lamp) { price += EXTRAS.lamp.price; g += EXTRAS.lamp.g; rows.push([EXTRAS.lamp.name, EXTRAS.lamp.price]); } if (c.wall === 'tan') { price += EXTRAS.tan.price; rows.push([EXTRAS.tan.name, EXTRAS.tan.price]); }
  if (PAINTS[c.lug].metal || PAINTS[c.paint].metal) { price += 140; rows.push(['Plating or lacquered steel', 140]); } if (c.name) { price += 35; rows.push(['Your name on the seat tube', 35]); }
  g += ({ S: -120, M: 0, L: 110, XL: 190 })[c.size];
  const weeks = 11 + (c.frame === 'step' ? 1 : 0) + (c.bags === 'crate' ? 1 : 0) + (PAINTS[c.lug].metal ? 1 : 0); return { price, kg: g / 1000, weeks, rows };
}
for (const s of STARTS) s.price = sum(s.cfg).price;

/* a build fits in a short link: build.html?b=d.M.sky.bone.drop.derail.slim.t.none.tan.gl&n=Ada */
const FLAG = (c) => (c.guards ? 'g' : '') + (c.lamp ? 'l' : '') || '0';
export function toLink(c) { const q = new URLSearchParams({ b: [c.frame, c.size, c.paint, c.lug, c.bars, c.gears, c.tyre, c.wall, c.bags, c.saddle, FLAG(c)].join('.') }); if (c.name) q.set('n', c.name); return 'build.html?' + q; }
export function fromLink(search) {
  const q = new URLSearchParams(search), s = STARTS.find((x) => x.id === q.get('start')), base = { ...(s || STARTS[0]).cfg }; if (SIZES[q.get('size')]) base.size = q.get('size'); const b = q.get('b'); if (!b) return s || q.get('size') ? base : null;
  const [frame, size, paint, lug, bars, gears, tyre, wall, bags, saddle, flags = ''] = b.split('.'), ok = (set, v, d) => (Object.hasOwn(set, v || '') ? v : d);
  return { frame: ok(OPTIONS.frame.items, frame, base.frame), size: ok(SIZES, size, base.size), paint: FRAME_PAINTS.includes(paint) ? paint : base.paint, lug: LUG_PAINTS.includes(lug) ? lug : base.lug, bars: ok(OPTIONS.bars.items, bars, base.bars), gears: ok(OPTIONS.gears.items, gears, base.gears), tyre: ok(OPTIONS.tyre.items, tyre, base.tyre), wall: wall === 'black' ? 'black' : 'tan', bags: ok(OPTIONS.bags.items, bags, base.bags), saddle: ok(SADDLES, saddle, base.saddle), guards: flags.includes('g'), lamp: flags.includes('l'), name: clean(q.get('n') || '') };
}
export const clean = (s) => s.replace(/[^\p{L}\p{N} .'&-]/gu, '').slice(0, 14);
export const saved = { get() { try { const v = localStorage.getItem('ostler-build'); return v ? fromLink(v.split('?')[1] || '') : null; } catch { return null; } }, set(c) { try { localStorage.setItem('ostler-build', toLink(c)); } catch { /* private window */ } } };

/* fitting: inside leg, height, arm (cm) and how you like to sit (0 upright to 1 low) */
export function fit({ leg, height, arm, sit }) {
  const size = Object.keys(SIZES).find((k) => leg < SIZES[k].inside[1]) || 'XL'; const saddle = Math.round(leg * 0.883 * 10) / 10, reach = Math.round((height - leg) * 0.42 + arm * 0.36 + sit * 5 - 1), drop = Math.round(lerp(-6, 8, sit)), stem = Math.max(60, Math.min(130, Math.round((reach - { S: 41.5, M: 43.5, L: 46, XL: 48.5 }[size]) * 10 / 10) * 10 + 90)), crank = leg < 76 ? 165 : leg < 84 ? 170 : 175; return { size, saddle, reach, drop, stem, crank };
}
const lerp = (a, b, t) => a + (b - a) * t;

/* what is on the stands this week */
export const QUEUE = [
  { no: 611, who: 'Ines, Hebden Bridge', what: 'Fellside, large', paint: 'fern', stage: 5 }, { no: 612, who: 'Tom and Ruth, York', what: 'Two Magpies', paint: 'oxide', stage: 4 }, { no: 613, who: 'Dr Okafor, Leeds', what: 'Night Mail, small', paint: 'plum', stage: 4 },
  { no: 614, who: 'The Star Bakery, Otley', what: 'Haywain, medium', paint: 'custard', stage: 3 }, { no: 615, who: 'Callum, Glasgow', what: 'Night Mail, extra large', paint: 'sky', stage: 2 }, { no: 616, who: 'Yuki, Bristol', what: 'Magpie, small', paint: 'primer', stage: 2 }, { no: 617, who: 'Henrik, Malmö', what: 'Fellside, medium', paint: 'ink', stage: 1 }, { no: 618, who: 'You, perhaps', what: 'Starts 18 January', paint: 'steel', stage: 0 },
];
export const STAGES = ['Booked', 'Tubes cut', 'Brazed', 'Filed', 'Painted', 'Assembled'];
