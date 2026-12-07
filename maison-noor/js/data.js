// Maison Noor catalogue: the single source for the slider, notes, quiz, product page and bag.
export const FRAGRANCES = [
  {
    id: 'gulab',
    name: 'Gulab',
    bn: 'গোলাপ',
    line: 'Rose, after the rain',
    blurb: 'Damask rose picked before sunrise in the Savar gardens, laid over sandalwood and a soft white musk. Bright at first, then quiet as skin.',
    story: 'Our rose harvest starts at four in the morning, when the petals still hold the night’s water. We macerate them for twenty-eight days before they meet the rest of the formula, so the rose smells picked rather than bottled.',
    field: '#8e0e20', inner: '#c71a33', outer: '#43030d', deep: '#2a050b',
    word: '#ffd3d9', ink: '#fff4f5', accent: '#ff8c9b', liquid: '#e8304f', rim: '#ff6b80',
    notes: {
      top: ['Pink pepper', 'Lychee', 'Dew accord'],
      heart: ['Damask rose', 'Bengal rose absolute', 'Geranium'],
      base: ['Sandalwood', 'White musk', 'Ambrette seed'],
    },
    wear: { longevity: 7, sillage: 3, season: 'Spring and monsoon' },
    hours: 7,
    pieces: 'Rose petals and dew drops',
    sizes: [{ ml: 10, price: 1950 }, { ml: 50, price: 6400 }, { ml: 100, price: 9800 }],
    rating: 4.9, reviews: 412,
  },
  {
    id: 'oud-raat',
    name: 'Oud Raat',
    bn: 'উদ রাত',
    line: 'Oud for the night',
    blurb: 'Aged Assam oud, cardamom and a thread of smoked incense. Dark at the start, then soft and resinous long after midnight.',
    story: 'We buy our oud from one family in Sylhet who age the wood chips for three years. It is the slowest material we use and the reason Oud Raat is only made twice a year.',
    field: '#0f1d55', inner: '#26449a', outer: '#040820', deep: '#060a1f',
    word: '#c9d5ff', ink: '#f2f5ff', accent: '#9fb4ff', liquid: '#5a2c14', rim: '#7d9bff',
    notes: {
      top: ['Green cardamom', 'Black pepper', 'Bergamot'],
      heart: ['Assam oud', 'Smoked incense', 'Soft leather'],
      base: ['Vetiver', 'Labdanum', 'Cedarwood'],
    },
    wear: { longevity: 10, sillage: 5, season: 'Winter evenings' },
    hours: 10,
    pieces: 'Oud wood chips and smoke',
    sizes: [{ ml: 10, price: 2600 }, { ml: 50, price: 8900 }, { ml: 100, price: 13500 }],
    rating: 4.8, reviews: 356,
  },
  {
    id: 'beli',
    name: 'Beli',
    bn: 'বেলি',
    line: 'Jasmine garlands at dusk',
    blurb: 'Beli jasmine strung into garlands at dusk, crushed green leaves and a breath of neroli. Fresh, white and a little sweet.',
    story: 'Beli flowers open in the evening, so our pickers work at dusk and the flowers reach the workshop within the hour. We use the whole garland: petals, buds and a few green leaves.',
    field: '#0b6a48', inner: '#16956a', outer: '#022a1b', deep: '#03190f',
    word: '#d4f8e4', ink: '#f1fff7', accent: '#8ff0bd', liquid: '#c4dc5c', rim: '#a6ffd0',
    notes: {
      top: ['Green mandarin', 'Neroli', 'Crushed leaves'],
      heart: ['Beli jasmine', 'Tuberose', 'Orange blossom'],
      base: ['White musk', 'Benzoin', 'Vetiver'],
    },
    wear: { longevity: 6, sillage: 2, season: 'Summer days' },
    hours: 6,
    pieces: 'Beli flowers and leaves',
    sizes: [{ ml: 10, price: 1850 }, { ml: 50, price: 6200 }, { ml: 100, price: 9400 }],
    rating: 4.7, reviews: 288,
  },
  {
    id: 'kesar',
    name: 'Kesar',
    bn: 'কেসর',
    line: 'Saffron and warm amber',
    blurb: 'Saffron threads steeped in amber resin, bitter orange and honeyed tonka. Warm, golden and made for wedding nights.',
    story: 'Each batch of Kesar starts with saffron steeped for a full week in warm resin. The colour of the juice comes from the saffron itself; we add nothing to make it gold.',
    field: '#c4840f', inner: '#f2b330', outer: '#7a4200', deep: '#2a1702',
    word: '#4a2300', ink: '#fff8e8', accent: '#ffd36b', liquid: '#ff8400', rim: '#ffe2a0',
    notes: {
      top: ['Saffron', 'Bitter orange', 'Cardamom'],
      heart: ['Amber resin', 'Osmanthus', 'Wild honey'],
      base: ['Tonka bean', 'Benzoin', 'Sandalwood'],
    },
    wear: { longevity: 9, sillage: 4, season: 'Weddings and winter' },
    hours: 9,
    pieces: 'Saffron threads and amber resin',
    sizes: [{ ml: 10, price: 2300 }, { ml: 50, price: 7900 }, { ml: 100, price: 11900 }],
    rating: 4.9, reviews: 397,
  },
];

export const DISCOVERY = {
  id: 'discovery', name: 'Discovery set', line: 'All four in 2 ml vials', price: 1600,
};

export const GIFT_CARD_PRICE = 0;

export const QUIZ = [
  {
    q: 'When do you most want to smell good?',
    a: [
      { t: 'The morning commute', w: { beli: 2, gulab: 1 } },
      { t: 'A long day at work', w: { gulab: 2, beli: 1 } },
      { t: 'A wedding or a dawat', w: { kesar: 2, 'oud-raat': 1 } },
      { t: 'Late, after dinner', w: { 'oud-raat': 2, kesar: 1 } },
    ],
  },
  {
    q: 'Pick a Dhaka afternoon.',
    a: [
      { t: 'Monsoon rain on a rooftop garden', w: { gulab: 2 } },
      { t: 'Jasmine garlands sold at a signal', w: { beli: 2 } },
      { t: 'Cardamom tea at a corner stall', w: { kesar: 2, 'oud-raat': 1 } },
      { t: 'Attar shops in the old lanes', w: { 'oud-raat': 2 } },
    ],
  },
  {
    q: 'How far should it travel?',
    a: [
      { t: 'Close to the skin', w: { beli: 2, gulab: 1 } },
      { t: 'Noticed in a hug', w: { gulab: 2, kesar: 1 } },
      { t: 'A trail across the room', w: { kesar: 2, 'oud-raat': 1 } },
      { t: 'Remembered the next day', w: { 'oud-raat': 2 } },
    ],
  },
  {
    q: 'Choose a fabric.',
    a: [
      { t: 'Silk', w: { gulab: 2 } },
      { t: 'Linen', w: { beli: 2 } },
      { t: 'Velvet', w: { kesar: 2 } },
      { t: 'Wool in winter', w: { 'oud-raat': 2 } },
    ],
  },
];

export const REVIEWS = [
  { name: 'Nusrat J.', city: 'Dhanmondi', id: 'gulab', stars: 5, text: 'Smells like the roses at my grandmother’s house after it rains. It lasts through a full workday.' },
  { name: 'Tahmid R.', city: 'Chattogram', id: 'oud-raat', stars: 5, text: 'Real oud without the medicine smell. Two sprays and people ask about it at dinner.' },
  { name: 'Farzana A.', city: 'Sylhet', id: 'beli', stars: 4, text: 'The beli is exactly like the garlands on Mirpur Road. It is soft, so I add a spray after lunch.' },
  { name: 'Arif H.', city: 'Uttara', id: 'kesar', stars: 5, text: 'Wore Kesar to my brother’s holud. Warm, a little sweet and never loud. Three aunties asked for the name.' },
  { name: 'Sadia K.', city: 'Rajshahi', id: 'discovery', stars: 5, text: 'Ordered the discovery set and ended up buying two full bottles. The credit made it an easy decision.' },
  { name: 'Imran M.', city: 'Khulna', id: 'oud-raat', stars: 4, text: 'A strong opening. After an hour it settles into something soft and smoky that I really like.' },
  { name: 'Rumana S.', city: 'Gulshan', id: 'gulab', stars: 5, text: 'My first rose perfume that does not smell like soap. The dry-down is creamy and close.' },
  { name: 'Mahin T.', city: 'Mirpur', id: 'beli', stars: 5, text: 'Bought Beli for my mother. She wears it every morning now and the bottle sits next to her Quran stand.' },
  { name: 'Lamia F.', city: 'Bashundhara', id: 'kesar', stars: 5, text: 'The bottle alone is worth it. The saffron is real and the amber lasts into the next day.' },
];

export const FAQ = [
  { q: 'Are these alcohol-based?', a: 'Our eaux de parfum are blended at 20 percent concentration in perfumer’s alcohol. Each fragrance is also available as an alcohol-free attar in 6 ml roll-ons; ask us through the contact form.' },
  { q: 'How long do they last?', a: 'On skin, between six hours for Beli and ten or more for Oud Raat. On clothes and scarves they last for days. Each fragrance page lists its own wear time.' },
  { q: 'Do you deliver outside Dhaka?', a: 'Yes, everywhere in Bangladesh. Inside Dhaka delivery takes one to two days and costs Tk 80. Outside Dhaka it takes three to five days and costs Tk 150. Orders above Tk 6,000 ship free.' },
  { q: 'Can I return a bottle?', a: 'Unopened bottles can be returned within seven days. If a fragrance does not suit you, start with the discovery set: its full price comes back as credit on your first full bottle.' },
  { q: 'Are the ingredients natural?', a: 'The rose, beli, oud and saffron are natural and sourced in Bangladesh and the region. We use a small number of safe synthetic materials, such as musks, to make each scent last and to replace animal-derived notes.' },
  { q: 'Do you wrap gifts?', a: 'Every order comes in our cloth pouch. Add a handwritten gift card with the gift tool on the home page and we leave the price off the packing slip.' },
];

export const fmt = n => 'Tk ' + n.toLocaleString('en-US');
export const byId = id => FRAGRANCES.find(f => f.id === id);
