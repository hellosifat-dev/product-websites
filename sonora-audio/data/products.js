// Sonora product lineup: the single source for prices, colours, options and specs.
// Every page (home, product, compare, cart, checkout, support) reads from here.

export const CURRENCY = 'USD';
export const ENGRAVING_PRICE = 15;
export const ENGRAVING_MAX = 18;

// Colour fields drive both the page swatches and the 3D materials.
// shell: painted/anodised body, metal: hardware, soft: cushions or tips, knit: grille fabric.
// world (Sonora One only): the coloured backdrop of the home page film in that finish.
const ONE_COLOURS = [
  { id: 'graphite', name: 'Graphite', edition: 'Standard edition', delta: 0, shell: '#303138', metal: '#9a9da6', soft: '#24252b', knit: '#3a3b42', tint: '#c9c8d6', world: { glow: '#4a4c62', mid: '#1f2030', deep: '#0a0a12', accent: '#c9ccec', word: '#3a3c54' } },
  { id: 'sand', name: 'Sand', edition: 'Standard edition', delta: 0, shell: '#d6c9b2', metal: '#c9b085', soft: '#bfae92', knit: '#a89980', tint: '#dcd6cf', world: { glow: '#9a7444', mid: '#5a3f22', deep: '#1f140a', accent: '#f6dfb4', word: '#7a5a33' } },
  { id: 'sage', name: 'Sage', edition: 'Colour edition', delta: 20, shell: '#8b9f8c', metal: '#c6cbc2', soft: '#66786a', knit: '#5c6c5e', tint: '#c3cfc5', world: { glow: '#56775c', mid: '#24392b', deep: '#0b150e', accent: '#d4ecd0', word: '#3f5c46' } },
  { id: 'ocean', name: 'Ocean', edition: 'Colour edition', delta: 20, shell: '#2c4d70', metal: '#b5c1cd', soft: '#22374e', knit: '#2b4560', tint: '#bfcbe0', world: { glow: '#2f6198', mid: '#11294a', deep: '#050c1c', accent: '#c4dcf8', word: '#244a78' } },
  { id: 'clay', name: 'Clay', edition: 'Atelier edition', delta: 50, shell: '#ad6249', metal: '#d9a487', soft: '#6b3526', knit: '#7a4332', tint: '#dcc4c4', world: { glow: '#a85039', mid: '#561f14', deep: '#1c0704', accent: '#ffd3c0', word: '#80392a' } },
];

export const PRODUCTS = [
  {
    id: 'one',
    name: 'Sonora One',
    kind: 'over-ear',
    model: 'over',
    tagline: 'Flagship over-ear with adaptive noise control, built to be opened and repaired.',
    blurb: 'Our flagship: a 40 mm graphene driver, eight-microphone adaptive noise control and 42 hours of play, with a battery and cushions you can replace at home.',
    base: 349,
    status: 'preorder',
    statusText: 'Pre-order. Ships March 2027, charged when it ships.',
    defaultColour: 'sage',
    cardColour: 'sage',
    colours: ONE_COLOURS,
    options: {
      label: 'Cushions',
      items: [
        { id: 'knit', name: 'Breathable knit', note: 'Memory foam under a soft knit', delta: 0 },
        { id: 'leather', name: 'Vegetable-tanned leather', note: 'Warmer seal, ages with use', delta: 30 },
      ],
    },
    engraving: { where: 'left back plate' },
    specs: {
      type: 'Over-ear, closed back',
      driver: '40 mm dynamic, graphene-coated',
      response: '8 Hz to 40 kHz',
      anc: 'Adaptive hybrid, up to 38 dB',
      mics: '8 (4 for calls)',
      battery: '42 h with noise control, 60 h without',
      charge: '10 min for 6 h, USB-C',
      weight: '268 g',
      bluetooth: '5.4, LE Audio',
      codecs: 'AAC, LDAC, LC3, SBC',
      multipoint: 'Two devices',
      wired: '3.5 mm and USB-C audio',
      water: 'Sweat resistant',
      repair: 'Battery, cushions, headband pad, hinges',
      parts: '10 years',
      warranty: '2 years',
    },
    inBox: ['Recycled felt hard case', 'USB-C to USB-C cable', '3.5 mm audio cable', 'T5 screwdriver and repair card'],
  },
  {
    id: 'air',
    name: 'Sonora Air',
    kind: 'over-ear',
    model: 'air',
    tagline: 'A lighter over-ear for every day, at 198 grams.',
    blurb: 'Everything we learned making One, in a lighter frame for commutes and long desk days. Swappable cushions, a replaceable battery and a sound tuned by the same team.',
    base: 229,
    status: 'stock',
    statusText: 'In stock. Ships in 2 working days.',
    defaultColour: 'chalk',
    cardColour: 'lilac',
    colours: [
      { id: 'chalk', name: 'Chalk', edition: 'Air', delta: 0, shell: '#e7e4ea', metal: '#b9b7c2', soft: '#cfcbd6', knit: '#bdb8c6', tint: '#dcdae4' },
      { id: 'graphite', name: 'Graphite', edition: 'Air', delta: 0, shell: '#303138', metal: '#9a9da6', soft: '#24252b', knit: '#3a3b42', tint: '#c9c8d6' },
      { id: 'lilac', name: 'Lilac', edition: 'Air', delta: 0, shell: '#a79bc8', metal: '#d1ccdf', soft: '#7d70a3', knit: '#6e6393', tint: '#cfc8e4' },
      { id: 'moss', name: 'Moss', edition: 'Air', delta: 0, shell: '#5f6b45', metal: '#c3c4b2', soft: '#454e31', knit: '#4b5536', tint: '#cbd0bd' },
    ],
    options: {
      label: 'Cushions',
      items: [
        { id: 'knit', name: 'Breathable knit', note: 'Cool and light', delta: 0 },
        { id: 'velour', name: 'Brushed velour', note: 'Softer, quieter seal', delta: 15 },
      ],
    },
    engraving: { where: 'left back plate' },
    specs: {
      type: 'Over-ear, closed back',
      driver: '36 mm dynamic',
      response: '10 Hz to 22 kHz',
      anc: 'Hybrid, up to 30 dB',
      mics: '6 (2 for calls)',
      battery: '50 h with noise control, 70 h without',
      charge: '10 min for 5 h, USB-C',
      weight: '198 g',
      bluetooth: '5.4, LE Audio',
      codecs: 'AAC, LC3, SBC',
      multipoint: 'Two devices',
      wired: 'USB-C audio',
      water: 'Sweat resistant',
      repair: 'Battery, cushions',
      parts: '8 years',
      warranty: '2 years',
    },
    inBox: ['Soft carry pouch', 'USB-C to USB-C cable', 'T5 screwdriver'],
  },
  {
    id: 'buds',
    name: 'Sonora Buds',
    kind: 'in-ear',
    model: 'buds',
    tagline: 'Pocket-size noise control with a case you can open.',
    blurb: 'Small, sealed against sweat and still repairable: the case battery and the tips replace in seconds, and each bud can be bought on its own if one goes missing.',
    base: 179,
    status: 'stock',
    statusText: 'In stock. Ships in 2 working days.',
    defaultColour: 'chalk',
    cardColour: 'ocean',
    colours: [
      { id: 'chalk', name: 'Chalk', edition: 'Buds', delta: 0, shell: '#e7e4ea', metal: '#b9b7c2', soft: '#cfcbd6', knit: '#9e99a8', tint: '#dcdae4' },
      { id: 'graphite', name: 'Graphite', edition: 'Buds', delta: 0, shell: '#303138', metal: '#9a9da6', soft: '#2a2b31', knit: '#4a4b52', tint: '#c9c8d6' },
      { id: 'ocean', name: 'Ocean', edition: 'Buds', delta: 0, shell: '#2c4d70', metal: '#b5c1cd', soft: '#2a3f57', knit: '#3a5675', tint: '#bfcbe0' },
      { id: 'clay', name: 'Clay', edition: 'Buds', delta: 0, shell: '#ad6249', metal: '#d9a487', soft: '#7a4332', knit: '#7a4332', tint: '#dcc4c4' },
    ],
    options: {
      label: 'Ear tips',
      items: [
        { id: 'silicone', name: 'Silicone tips', note: 'Four sizes in the box', delta: 0 },
        { id: 'foam', name: 'Memory-foam tips', note: 'Deeper seal, more isolation', delta: 12 },
      ],
    },
    engraving: { where: 'case lid' },
    specs: {
      type: 'In-ear, sealed',
      driver: '11 mm dynamic',
      response: '20 Hz to 20 kHz',
      anc: 'Hybrid, up to 32 dB',
      mics: '6 (3 per bud)',
      battery: '8 h per charge, 32 h with case',
      charge: '5 min for 1 h, USB-C or wireless',
      weight: '5.2 g per bud, 46 g case',
      bluetooth: '5.4, LE Audio',
      codecs: 'AAC, LC3, SBC',
      multipoint: 'Two devices',
      wired: 'None',
      water: 'IPX4',
      repair: 'Case battery, tips, single buds',
      parts: '6 years',
      warranty: '2 years',
    },
    inBox: ['Charging case', 'Four sizes of tips', 'USB-C cable'],
  },
];

// Spec rows in display order, used by the product page and the compare table.
export const SPEC_ROWS = [
  ['type', 'Type'],
  ['driver', 'Driver'],
  ['response', 'Frequency response'],
  ['anc', 'Noise cancellation'],
  ['mics', 'Microphones'],
  ['battery', 'Battery life'],
  ['charge', 'Quick charge'],
  ['weight', 'Weight'],
  ['bluetooth', 'Bluetooth'],
  ['codecs', 'Codecs'],
  ['multipoint', 'Multipoint'],
  ['wired', 'Wired listening'],
  ['water', 'Water resistance'],
  ['repair', 'User-replaceable parts'],
  ['parts', 'Spare parts available'],
  ['warranty', 'Warranty'],
];

// Spare parts sold on the support page; they go into the same cart.
export const PARTS = [
  { id: 'one-cushions-knit', name: 'Knit cushions for Sonora One', note: 'Pair, magnetic', price: 35, fits: 'one' },
  { id: 'one-cushions-leather', name: 'Leather cushions for Sonora One', note: 'Pair, magnetic', price: 59, fits: 'one' },
  { id: 'one-battery', name: 'Battery cell for Sonora One', note: '1,200 mAh with connector', price: 29, fits: 'one' },
  { id: 'one-pad', name: 'Headband pad for Sonora One', note: 'Clips on, no tools', price: 25, fits: 'one' },
  { id: 'air-cushions', name: 'Cushions for Sonora Air', note: 'Pair, knit or velour', price: 29, fits: 'air' },
  { id: 'air-battery', name: 'Battery cell for Sonora Air', note: '900 mAh with connector', price: 25, fits: 'air' },
  { id: 'buds-tips', name: 'Foam tips for Sonora Buds', note: 'Three pairs, S/M/L', price: 12, fits: 'buds' },
  { id: 'buds-single', name: 'Single Sonora Bud', note: 'Left or right, paired at home', price: 69, fits: 'buds' },
];

export const getProduct = (id) => PRODUCTS.find(p => p.id === id);
export const getColour = (product, id) => product.colours.find(c => c.id === id) || product.colours.find(c => c.id === product.defaultColour);
export const getOption = (product, id) => product.options.items.find(o => o.id === id) || product.options.items[0];
export const getPart = (id) => PARTS.find(p => p.id === id);
export const fromPrice = (product) => product.base + Math.min(...product.colours.map(c => c.delta));

export function unitPrice(product, colourId, optionId, engraving) {
  const c = getColour(product, colourId), o = getOption(product, optionId);
  return product.base + c.delta + o.delta + (engraving && engraving.trim() ? ENGRAVING_PRICE : 0);
}

export function money(n) {
  const v = Math.round(n * 100) / 100;
  return '$' + (Number.isInteger(v) ? v.toLocaleString('en-US') : v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }));
}
