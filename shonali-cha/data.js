// Shonali Cha: product, review and plan data shared by every page.
const U = (id, w = 1400) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w}&q=80`;

export const BLENDS = [
  {
    id: 'gold',
    name: 'Sylhet Gold',
    word: 'Gold',
    kind: 'Black tea, second flush',
    short: 'Golden-tipped black tea from our highest rows. Malty, honeyed, bright in the cup.',
    long: 'Picked in the warm weeks of the second flush, when the bushes above the valley push out buds covered in golden down. We wither them overnight, roll them slowly and fire them low, so the tips keep their colour and the cup tastes of malt, wild honey and ripe apricot.',
    notes: ['Malt', 'Wild honey', 'Apricot'],
    pieces: 'tea leaves and sugar cubes',
    sizes: [{ id: '50', label: '50 g tin', price: 480 }, { id: '100', label: '100 g tin', price: 860 }, { id: '250', label: '250 g refill pouch', price: 1950 }],
    brew: { temp: 95, grams: 3, water: 200, seconds: 240, milk: 'Lovely black. A splash of milk is fine.' },
    origin: { garden: 'Upper Chandkhani rows', altitude: 380, harvest: 'May to June', pickers: 38 },
    ingredients: 'Sylhet black tea (100%).',
    colors: { field: '#E8A33D', deep: '#C2711E', word: '#7A3A0C', ink: '#241102', glow: '#FFD27A' },
    photo: { id: 'photo-1561641377-f7456d23aa9b', w: 1500, alt: 'A glass of Sylhet Gold over ice on a saffron backdrop', prod: [0.49, 0.675, 0.135, 0.205], fill: [0.49, 0.68, 0.17, 0.25], frac: 0.4, key: [0.12, 0.42] }
  },
  {
    id: 'masala',
    name: 'Masala Cha',
    word: 'Masala',
    kind: 'Spiced black tea',
    short: 'Strong Sylhet leaf with green cardamom, cinnamon, star anise and clove. Made for milk.',
    long: 'The cup that every tong stall in Sylhet is judged by. We grind our own spice: green cardamom from Moulvibazar, cinnamon quills, star anise and a few cloves, then blend it with a bold broken-leaf black tea that stands up to milk and a long simmer.',
    notes: ['Cardamom', 'Cinnamon', 'Clove warmth'],
    pieces: 'cardamom pods, cinnamon sticks, star anise and cloves',
    sizes: [{ id: '50', label: '50 g tin', price: 420 }, { id: '100', label: '100 g tin', price: 760 }, { id: '250', label: '250 g refill pouch', price: 1700 }],
    brew: { temp: 100, grams: 4, water: 200, seconds: 360, milk: 'Simmer in half water, half milk. Sweeten to taste.' },
    origin: { garden: 'Lower valley rows', altitude: 210, harvest: 'All year', pickers: 52 },
    ingredients: 'Sylhet black tea (82%), green cardamom, cinnamon, star anise, clove.',
    colors: { field: '#7A1626', deep: '#33060E', word: '#EFA463', ink: '#FCEBDD', glow: '#FF9B6A' },
    photo: { id: 'photo-1628702773947-1bcd12856811', w: 1400, alt: 'A tall glass of strong masala cha on a plain grey backdrop', prod: [0.49, 0.515, 0.18, 0.27], fill: [0.49, 0.53, 0.205, 0.31], frac: 0.54, key: [0.18, 0.5] }
  },
  {
    id: 'green',
    name: 'Lemongrass Green',
    word: 'Green',
    kind: 'Green tea with lemongrass',
    short: 'Pan-fired Sylhet green tea with lemongrass and lemon peel. Bright, grassy, clean.',
    long: 'Young leaf from the shaded rows is steamed within the hour, then pan-fired so it stays green and sweet. We fold in lemongrass grown at the edge of the garden and sun-dried Sylhet lemon peel. Brew it cooler than you think and it tastes like the morning after rain.',
    notes: ['Lemongrass', 'Lemon peel', 'Fresh cut grass'],
    pieces: 'lemongrass blades, lemon slices and fresh leaves',
    sizes: [{ id: '50', label: '50 g tin', price: 520 }, { id: '100', label: '100 g tin', price: 940 }, { id: '250', label: '250 g refill pouch', price: 2100 }],
    brew: { temp: 80, grams: 2.5, water: 200, seconds: 150, milk: 'No milk. Try it iced with a slice of lemon.' },
    origin: { garden: 'Shade rows by the stream', altitude: 260, harvest: 'March to April', pickers: 24 },
    ingredients: 'Sylhet green tea (78%), lemongrass, lemon peel.',
    colors: { field: '#7CB83F', deep: '#58932E', word: '#2C5410', ink: '#0F2309', glow: '#F4FF9E' },
    photo: { id: 'photo-1627894005682-166e8687356a', w: 1400, alt: 'A double-walled glass bowl of bright green tea on a white backdrop', prod: [0.465, 0.53, 0.27, 0.27], fill: [0.42, 0.56, 0.38, 0.34], frac: 0.52, key: [0.2, 0.5] }
  },
  {
    id: 'rose',
    name: 'Rose Milk Cha',
    word: 'Rose',
    kind: 'Black tea with rose',
    short: 'Black tea, rose petals and a little cardamom, brewed strong and poured into warm milk.',
    long: 'A cup for slow afternoons. Our second-flush leaf is blended with sun-dried rose petals and a pinch of cardamom, then brewed strong and poured into warm milk until it blushes pink. Floral without being soapy, creamy without being heavy.',
    notes: ['Rose petal', 'Cream', 'Soft cardamom'],
    pieces: 'rose petals and milk drops',
    sizes: [{ id: '50', label: '50 g tin', price: 540 }, { id: '100', label: '100 g tin', price: 980 }, { id: '250', label: '250 g refill pouch', price: 2200 }],
    brew: { temp: 95, grams: 3.5, water: 150, seconds: 300, milk: 'Brew strong, then add 100 ml warm milk.' },
    origin: { garden: 'Upper Chandkhani rows', altitude: 340, harvest: 'May to June', pickers: 31 },
    ingredients: 'Sylhet black tea (85%), rose petals, green cardamom.',
    colors: { field: '#CF8792', deep: '#B26775', word: '#86283B', ink: '#2A0D13', glow: '#FFD0DA' },
    photo: { id: 'photo-1650420367441-b8fac2062869', w: 1100, alt: 'A glass of pink rose milk tea on a plain pale blue backdrop', prod: [0.5, 0.615, 0.215, 0.18], fill: [0.53, 0.625, 0.27, 0.215], frac: 0.35, key: [0.18, 0.46, 0.25, 0.55] }
  }
];

export const photoURL = (b, w) => U(b.photo.id, w || b.photo.w);
export const blendById = id => BLENDS.find(b => b.id === id);
export const money = n => '৳' + Math.round(n).toLocaleString('en-US');

export const REVIEWS = [
  { blend: 'gold', name: 'Nusrat J.', city: 'Dhaka', stars: 5, text: 'The first black tea I have bought that tastes like the gardens smell. Honey without any honey in it.' },
  { blend: 'masala', name: 'Tanvir H.', city: 'Sylhet', stars: 5, text: 'Simmered it the way the tin says. My father, who judges every cup in the family, asked where I bought it.' },
  { blend: 'green', name: 'Elena M.', city: 'Lisbon', stars: 4, text: 'Bright and clean. I brew it at 75 degrees for two minutes and it never turns bitter. Would love a bigger pouch.' },
  { blend: 'rose', name: 'Farzana R.', city: 'Chattogram', stars: 5, text: 'Rose that tastes like a garden, not like soap. Strong brew, warm milk, pink cup. Perfect.' },
  { blend: 'gold', name: 'Imran K.', city: 'London', stars: 5, text: 'Golden tips you can actually see in the tin. Second order already and the subscription is on.' },
  { blend: 'masala', name: 'Priya S.', city: 'Kolkata', stars: 4, text: 'Proper cardamom, not dust. I add a slice of ginger. A little more clove would make it perfect for me.' },
  { blend: 'green', name: 'Arif C.', city: 'Sylhet', stars: 5, text: 'Iced with a slice of lemon in the afternoon heat. The lemongrass is very fresh.' },
  { blend: 'rose', name: 'Maya D.', city: 'Toronto', stars: 4, text: 'Beautiful tin and a lovely gift. My aunt now refuses to drink any other milk tea.' },
  { blend: 'gold', name: 'Rafiq A.', city: 'Rajshahi', stars: 4, text: 'Smooth, malty, no bitterness even when I forget it in the pot for six minutes.' }
];

export const PLANS = [
  { id: 'two', label: 'Two tins', tins: 2 },
  { id: 'four', label: 'Four tins', tins: 4 }
];
export const CADENCE = [
  { id: 'monthly', label: 'Every month', perYear: 12 },
  { id: 'six', label: 'Every six weeks', perYear: 9 }
];
export const TIN_PRICE = 100; // average 100 g tin price discount base handled in page logic

export const BOTANICALS = [
  { id: 'cardamom', name: 'Green cardamom', price: 90, profile: { spice: 3, floral: 1, citrus: 0, fresh: 1, malt: 0 } },
  { id: 'cinnamon', name: 'Cinnamon', price: 70, profile: { spice: 3, floral: 0, citrus: 0, fresh: 0, malt: 1 } },
  { id: 'clove', name: 'Clove', price: 60, profile: { spice: 4, floral: 0, citrus: 0, fresh: 0, malt: 0 } },
  { id: 'ginger', name: 'Dried ginger', price: 60, profile: { spice: 3, floral: 0, citrus: 1, fresh: 1, malt: 0 } },
  { id: 'rose', name: 'Rose petals', price: 110, profile: { spice: 0, floral: 4, citrus: 0, fresh: 0, malt: 0 } },
  { id: 'lemongrass', name: 'Lemongrass', price: 60, profile: { spice: 0, floral: 0, citrus: 3, fresh: 2, malt: 0 } },
  { id: 'lemon', name: 'Lemon peel', price: 50, profile: { spice: 0, floral: 0, citrus: 4, fresh: 1, malt: 0 } },
  { id: 'mint', name: 'Spearmint', price: 50, profile: { spice: 0, floral: 0, citrus: 0, fresh: 4, malt: 0 } }
];

export const BASES = [
  { id: 'black', name: 'Sylhet black', price: 380, profile: { spice: 0, floral: 1, citrus: 0, fresh: 0, malt: 4 } },
  { id: 'green', name: 'Pan-fired green', price: 420, profile: { spice: 0, floral: 1, citrus: 1, fresh: 3, malt: 0 } },
  { id: 'white', name: 'Silver-tip white', price: 560, profile: { spice: 0, floral: 3, citrus: 0, fresh: 2, malt: 1 } }
];
