// Everything the shop sells and says.
export const money = (n) => '৳' + Number(n).toLocaleString('en-IN');

export const DYES = {
  tomato: { name: 'Tomato', hex: '#d3301c' }, coal: { name: 'Coal', hex: '#23262a' }, lake: { name: 'Lake', hex: '#22419c' }, bottle: { name: 'Bottle', hex: '#1c4a39' },
  bone: { name: 'Bone', hex: '#ece5d3' }, mustard: { name: 'Mustard', hex: '#cf9320' }, plum: { name: 'Plum', hex: '#5d2440' }, sky: { name: 'Sky', hex: '#86b7d6' }, khaki: { name: 'Khaki', hex: '#a98a58' }, slate: { name: 'Slate', hex: '#4b5964' },
};
export const SIZES = [
  { id: 'XS', chest: 112, length: 66, sleeve: 58, fits: [80, 90], scale: 0.90 }, { id: 'S', chest: 118, length: 68, sleeve: 60, fits: [88, 96], scale: 0.94 },
  { id: 'M', chest: 124, length: 70, sleeve: 62, fits: [94, 102], scale: 0.98 }, { id: 'L', chest: 130, length: 73, sleeve: 64, fits: [100, 109], scale: 1.02 },
  { id: 'XL', chest: 137, length: 76, sleeve: 66, fits: [107, 117], scale: 1.06 }, { id: 'XXL', chest: 145, length: 79, sleeve: 67, fits: [115, 127], scale: 1.10 },
];

const hoodie = { hood: 1, cuff: 1, hem: 1, pocket: 'kangaroo' };
export const GOODS = [
  { id: 'bhari-500', name: 'Bhari 500 hoodie', kind: 'Hoodies', price: 3900, gsm: 500, grams: 1150, cut: hoodie, dyes: ['lake', 'tomato', 'coal', 'bottle', 'bone', 'mustard'], art: 'bhari',
    short: 'The one the shop is named after. Half a kilo of cotton in every square metre.',
    long: 'Three-thread cotton fleece, knitted in Narayanganj and brushed once on the inside. It stands up on its own for the first week. After that it starts to look like you.',
    made: ['100% combed cotton, 500 g/m²', 'Double hood with no seam at the crown', '2x2 rib with a little lycra so cuffs stay cuffs', 'Flat cotton cord with metal tips'], stock: { XS: 4, S: 11, M: 18, L: 15, XL: 6, XXL: 2 } },
  { id: 'load-shedding', name: 'Load Shedding hoodie', kind: 'Hoodies', price: 4300, gsm: 500, grams: 1165, cut: hoodie, dyes: ['coal', 'plum', 'lake'], art: 'bulb', glow: 1, cord: '#23262a',
    short: 'Black until the power goes. Then the back lights up.',
    long: 'Printed with ink that drinks daylight and gives it back for about six hours. Made for the summer when the lights went out every evening at seven.',
    made: ['100% combed cotton, 500 g/m²', 'Glow ink, two passes through the screen', 'Washes at 30 without losing its light', 'Tonal cord and lining'], stock: { XS: 0, S: 5, M: 9, L: 9, XL: 4, XXL: 1 } },
  { id: 'rickshaw-zip', name: 'Rickshaw zip hoodie', kind: 'Hoodies', price: 4500, gsm: 450, grams: 1080, cut: { ...hoodie, zip: 1 }, dyes: ['tomato', 'lake', 'bottle', 'coal'], trim: '#ece5d3', art: 'wheel',
    short: 'A zip for people who run hot and traffic that does not move.',
    long: 'The same fleece, one step lighter, with a two-way metal zip you can open from the bottom when you sit down on a rickshaw. The wheel on the back has thirty-six spokes. We counted.',
    made: ['100% combed cotton, 450 g/m²', 'Two-way metal zip', 'Bone rib at cuffs and hem', 'Hidden phone pocket inside the left hand'], stock: { XS: 3, S: 8, M: 12, L: 10, XL: 7, XXL: 3 } },
  { id: 'roof-jacket', name: 'Roof jacket', kind: 'Jackets', price: 5600, gsm: 420, grams: 980, cut: { collar: 'shirt', pocket: 'patch', placket: 1, buttons: 1, boxy: 1, fold: 0.75 }, dyes: ['khaki', 'bottle', 'lake', 'slate'], art: 'roof',
    short: 'Cotton canvas with pockets big enough for pegs.',
    long: 'What our printers wear at six in the morning. Canvas that starts stiff and breaks in at the elbows, horn-brown buttons, three pockets and nothing else.',
    made: ['100% cotton canvas, 420 g/m²', 'Buttons turned from coconut shell', 'Triple-stitched shoulders', 'Unlined, so it dries by noon'], stock: { XS: 2, S: 6, M: 9, L: 8, XL: 5, XXL: 0 } },
  { id: 'goli-bomber', name: 'Goli bomber', kind: 'Jackets', price: 6200, gsm: 480, grams: 1240, cut: { collar: 'rib', cuff: 1, hem: 1, pocket: 'flap', zip: 1 }, dyes: ['bottle', 'plum', 'coal'], sleeve: '#e6dfcc', trim: '#1c4a39', art: 'goli',
    short: 'Wool-feel cotton body, bone sleeves, named after the lanes it was drawn in.',
    long: 'A goli is a lane too narrow for a car. This jacket is cut short enough to cycle through one. Brushed cotton melton in the body, smooth twill in the sleeves.',
    made: ['Cotton melton body, 480 g/m²', 'Cotton twill sleeves', 'Four flap pockets with snaps', 'Quilted through the shoulders'], stock: { XS: 1, S: 4, M: 6, L: 7, XL: 3, XXL: 1 } },
  { id: 'storm-shell', name: 'Kalboishakhi shell', kind: 'Jackets', price: 6900, gsm: 300, grams: 890, cut: { hood: 1, zip: 1, pocket: 'flap', shell: 1, cuff: 1, fold: 1.1 }, dyes: ['mustard', 'sky', 'coal'], cord: '#23262a', art: 'rain', dry: 1,
    short: 'Waxed cotton for the storms that arrive in April without calling first.',
    long: 'A kalboishakhi is the storm that ends a hot afternoon in twenty minutes. The cloth is dry-waxed by hand, so rain beads and rolls off. Re-wax it once a year; we do it free on the roof.',
    made: ['Dry-waxed cotton, 300 g/m²', 'Taped seams', 'Storm hood with a stiff peak', 'Free re-waxing for life'], stock: { XS: 2, S: 5, M: 8, L: 8, XL: 4, XXL: 2 } },
  { id: 'jam-crew', name: 'Jam crewneck', kind: 'Sweats', price: 3200, gsm: 450, grams: 820, cut: { collar: 'crew', cuff: 1, hem: 1 }, dyes: ['bone', 'sky', 'mustard', 'coal'], art: 'jam',
    short: 'Four lanes, forty vehicles, nobody going anywhere.',
    long: 'Our sweatshirt, with the 5 pm view from the Farmgate footbridge printed across the back. Every vehicle was drawn by hand while standing still.',
    made: ['100% combed cotton, 450 g/m²', 'Rib side panels so it never twists', 'Water-based print', 'Cover-stitched seams'], stock: { XS: 5, S: 10, M: 14, L: 12, XL: 6, XXL: 4 } },
  { id: 'tee-260', name: 'Tee 260', kind: 'Tees', price: 1450, gsm: 260, grams: 310, cut: { collar: 'crew', short: 1 }, dyes: ['bone', 'tomato', 'coal', 'sky', 'bottle'], art: 'tee',
    short: 'A T-shirt that does not go see-through. That is the whole idea.',
    long: 'Most T-shirts are 150 grams a square metre. This one is 260, with a collar that will still be a collar next year.',
    made: ['100% combed cotton, 260 g/m²', 'Shoulder-to-shoulder taping', '3 cm collar, twice stitched', 'Pre-washed, shrinks under 2%'], stock: { XS: 9, S: 20, M: 26, L: 22, XL: 12, XXL: 6 } },
];
export const goodById = (id) => GOODS.find((g) => g.id === id) || GOODS[0];
export const INKS = [{ id: 'bone', name: 'Bone', hex: '#f4eedd' }, { id: 'ink', name: 'Black', hex: '#15181a' }, { id: 'tomato', name: 'Tomato', hex: '#d3301c' }, { id: 'lake', name: 'Lake', hex: '#2c50c4' }, { id: 'yolk', name: 'Yolk', hex: '#f2b21c' }, { id: 'glow', name: 'Glow', hex: '#c8f59a', extra: 250 }];
export const FACES = [{ id: 'wide', name: 'Wide' }, { id: 'tall', name: 'Tall' }, { id: 'stencil', name: 'Stencil' }, { id: 'hand', name: 'Sign painter' }];
export const PRINT_PRICE = 650;

export const ZONES = [{ id: 'old', name: 'Old Dhaka', fee: 0, when: 'today if you order before 3 pm' }, { id: 'dhaka', name: 'Rest of Dhaka', fee: 70, when: 'tomorrow' }, { id: 'bd', name: 'Outside Dhaka', fee: 130, when: 'in 2 to 4 days' }, { id: 'world', name: 'Outside Bangladesh', fee: 2400, when: 'in 7 to 12 days' }];

export const REVIEWS = [
  { text: 'My mother weighed it on the fish scale. One kilo one hundred and fifty. She respects me now.', who: 'Tahmid, Mirpur', what: 'Bhari 500 hoodie, lake' },
  { text: 'Wore it through a Toronto January under a thin coat. The coat was the decoration.', who: 'Raisa, Toronto', what: 'Load Shedding, coal' },
  { text: 'Printed my band name on one for a joke. We have sold sixty.', who: 'Anik, Chattogram', what: 'Own print, coal' },
  { text: 'The shell went through a whole April. I did not.', who: 'Shuvo, Barishal', what: 'Kalboishakhi shell' },
];

export const WALLS = { 'bhari-500': '#94cbb0', 'load-shedding': '#e0a13a', 'rickshaw-zip': '#8fb9d8', 'roof-jacket': '#c8563f', 'goli-bomber': '#e3a3ab', 'storm-shell': '#8094a3', 'jam-crew': '#5c8f86', 'tee-260': '#bcaede' };

/* style photos: other people's clothes on real streets, to show how a heavy hoodie sits. Not our garments. Unsplash License. */
const W = {
  '01': { by: 'Michael Moloney', what: 'someone walking past a concrete wall in a dark green hoodie, hood up', at: 'https://unsplash.com/photos/4vTHnY5VnR8', pos: '42% 50%' },
  '02': { by: 'Sebastian Pociecha', what: 'a man in a green hoodie and cap leaning on a white brick wall', at: 'https://unsplash.com/photos/D86EPYMO6iE', pos: '50% 40%' },
  '03': { by: 'Max Titov', what: 'a woman in a loose grey hoodie in a narrow street', at: 'https://unsplash.com/photos/IyBoulaZsNA', pos: '50% 45%' },
  '04': { by: '@swltni', what: 'a man in a yellow hoodie sitting on a brick wall', at: 'https://unsplash.com/photos/X-0Dym22PgM', pos: '40% 35%' },
  '05': { by: 'Conor Samuel', what: 'someone with the hood up walking down a lit passage at night', at: 'https://unsplash.com/photos/fDFh5TJNKJA', pos: '55% 60%' },
  '10': { by: 'Egor Litvinov', what: 'a woman in a long yellow rain shell by a river', at: 'https://unsplash.com/photos/4rfr_e7iGb0', pos: '62% 45%' },
};
export const WORN = Object.fromEntries(Object.entries({ 'bhari-500': ['04', '02'], 'load-shedding': ['05'], 'rickshaw-zip': ['01'], 'storm-shell': ['10'], 'jam-crew': ['03'] }).map(([id, l]) => [id, l.map((n) => ({ n, ...W[n] }))]));
