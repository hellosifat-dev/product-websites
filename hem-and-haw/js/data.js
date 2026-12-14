// Issue 9. Six situations, thirty pieces. x, y: middle of the piece on the page (0..1), h: its height against the page, r: turn in degrees.
export const DIMS = { raincoat: [785, 980], breton: [791, 856], whites: [591, 923], wellies: [824, 778], slip: [501, 965], blazer: [784, 873], boucle: [736, 651], dungarees: [501, 949], tee: [794, 863], shirt: [791, 878], pleats: [524, 921], cardigan: [796, 856], cords: [491, 931], bomber: [784, 811], rollneck: [785, 900], skirt: [729, 899], scarf: [871, 854], bandana: [834, 601], bucket: [816, 693], mules: [867, 474], moonbag: [759, 848], trainers: [927, 601], tote: [711, 906], loafers: [909, 517], belt: [836, 419], socks: [840, 661], clogs: [918, 543], beanie: [771, 808], boots: [834, 788], crossbody: [744, 819] };
const CL = ['XS', 'S', 'M', 'L', 'XL'], SH = [36, 37, 38, 39, 40, 41, 42, 43, 44], ONE = ['One size'];

export const LOOKS = [
  { id: 'ferry', page: 12, title: 'The last ferry', paper: '#a9cfee', ink: '#14284f', hot: '#dc2f1f', line: 'It leaves at 23:40 and so does the rain. Everything on this page dries on a radiator by morning.', tip: 'Roll the trousers twice. Not three times. Three is a pirate.',
    pieces: [
      { id: 'whites', name: 'Sailmaker trousers', price: 110, cut: 'bottom', sizes: CL, cloth: 'Undyed cotton drill, 340 g', note: 'Wide leg, high waist. They get better and dirtier together.', x: .69, y: .64, h: .52, r: 5 },
      { id: 'breton', name: 'Eleven-stripe jumper', price: 95, cut: 'top', sizes: CL, cloth: 'Cotton knit, 12 gauge', note: 'Three buttons on the left shoulder, for people who put jumpers on in a hurry.', x: .7, y: .27, h: .37, r: 7 },
      { id: 'raincoat', name: 'Harbour raincoat', price: 189, cut: 'top', sizes: CL, cloth: 'Cotton with a waxed face', note: 'Press studs, storm flap, two pockets that fit a sandwich each.', x: .34, y: .37, h: .51, r: -6 },
      { id: 'wellies', name: 'Red gumboots', price: 78, cut: 'feet', sizes: SH, cloth: 'Natural rubber, cotton lining', note: 'Made for puddles you can see the bottom of.', x: .28, y: .8, h: .27, r: 4 },
      { id: 'bucket', name: 'Picnic hat', price: 42, cut: 'extra', sizes: ONE, cloth: 'Gingham cotton, stitched brim', note: 'Folds flat. Keeps off drizzle and conversation.', x: .64, y: .885, h: .15, r: -8 },
    ] },
  { id: 'wedding', page: 24, title: 'Somebody else’s wedding', paper: '#ffd45e', ink: '#3a1236', hot: '#c2185b', line: 'You have met the groom once. Dress for the photographs, and for the walk home in bare feet.', tip: 'The scarf is for your hair at ten and your shoulders at two.',
    pieces: [
      { id: 'scarf', name: 'Garden square', price: 46, cut: 'extra', sizes: ONE, cloth: 'Cotton and silk, rolled edge', note: 'Seventy centimetres of somebody’s good weather.', x: .74, y: .79, h: .3, r: 9 },
      { id: 'slip', name: 'Bottle slip dress', price: 165, cut: 'top', sizes: CL, cloth: 'Viscose satin, cut on the bias', note: 'Skims, forgives, and hides a pulled pork accident if you stand by a hedge.', x: .33, y: .43, h: .66, r: -5 },
      { id: 'boucle', name: 'Aunt Greet’s jacket', price: 210, cut: 'top', sizes: CL, cloth: 'Wool bouclé, satin lining', note: 'Four brass buttons. No aunt would do up all four.', x: .68, y: .27, h: .34, r: 8 },
      { id: 'mules', name: 'Three-speech mules', price: 140, cut: 'feet', sizes: SH, cloth: 'Suede and pleated satin', note: 'Comfortable for exactly three speeches.', x: .33, y: .87, h: .17, r: -5 },
      { id: 'moonbag', name: 'Half-moon bag', price: 98, cut: 'extra', sizes: ONE, cloth: 'Silver leather', note: 'Holds a phone, a key and one canapé in a napkin.', x: .74, y: .55, h: .21, r: -7 },
    ] },
  { id: 'moving', page: 36, title: 'Moving day', paper: '#ff8f6b', ink: '#1d2f55', hot: '#fff3df', line: 'Your friends come for the pizza. You come for the sofa that will not go round the stairs.', tip: 'Put the kettle in the yellow bag. Carry the yellow bag yourself.',
    pieces: [
      { id: 'tee', name: 'Good heart T-shirt', price: 35, cut: 'top', sizes: CL, cloth: 'Organic jersey, 220 g', note: 'The heart is printed with water ink, so it fades at your speed.', x: .69, y: .27, h: .37, r: 8 },
      { id: 'dungarees', name: 'Landing dungarees', price: 120, cut: 'bottom', sizes: CL, cloth: 'Washed denim, 12 oz', note: 'Five pockets. One of them is for the tape you keep losing.', x: .34, y: .4, h: .62, r: -5 },
      { id: 'tote', name: 'Kettle bag', price: 28, cut: 'extra', sizes: ONE, cloth: 'Heavy cotton canvas', note: 'Carries twelve kilos. We tried thirteen.', x: .73, y: .65, h: .33, r: -6 },
      { id: 'trainers', name: 'Third-floor trainers', price: 105, cut: 'feet', sizes: SH, cloth: 'Leather, rubber cup sole', note: 'Grip for stairs, colour for morale.', x: .34, y: .85, h: .2, r: -3 },
      { id: 'bandana', name: 'Dotted bandana', price: 18, cut: 'extra', sizes: ONE, cloth: 'Cotton lawn', note: 'Sweat, dust, flag of surrender.', x: .75, y: .9, h: .13, r: 10 },
    ] },
  { id: 'first-day', page: 48, title: 'First day, again', paper: '#c9e4b4', ink: '#33160f', hot: '#d63a1c', line: 'New desk, same nerves. You want to look like someone who already knows where the good printer is.', tip: 'Undo the second button before you sit down. Nobody will know why you look calm.',
    pieces: [
      { id: 'pleats', name: 'Printer-room trousers', price: 125, cut: 'bottom', sizes: CL, cloth: 'Wool and recycled polyester', note: 'Two pleats and a crease that survives the train.', x: .7, y: .6, h: .55, r: 5 },
      { id: 'shirt', name: 'Second-button shirt', price: 85, cut: 'top', sizes: CL, cloth: 'Striped cotton poplin', note: 'Long enough to stay tucked when you reach for the biscuits.', x: .69, y: .26, h: .38, r: 7 },
      { id: 'blazer', name: 'Houndstooth blazer', price: 240, cut: 'top', sizes: CL, cloth: 'Wool, satin lining', note: 'Half-lined, soft shoulder. The red is only for you.', x: .34, y: .35, h: .45, r: -6 },
      { id: 'loafers', name: 'Meeting loafers', price: 160, cut: 'feet', sizes: SH, cloth: 'Polished calf leather', note: 'They click on a hard floor. Use this.', x: .33, y: .84, h: .18, r: -4 },
      { id: 'belt', name: 'Long brown belt', price: 52, cut: 'extra', sizes: CL, cloth: 'Vegetable-tanned leather', note: 'Seven holes, so lunch is allowed.', x: .3, y: .67, h: .115, r: 4 },
    ] },
  { id: 'sunday', page: 60, title: 'Sunday, no plans', paper: '#e9d3f4', ink: '#3b1c4a', hot: '#c1501f', line: 'The bakery, the bench, the long way back. If somebody calls, you are busy.', tip: 'Socks first. It is a decision, and it may be the only one today.',
    pieces: [
      { id: 'cords', name: 'Bench cords', price: 115, cut: 'bottom', sizes: CL, cloth: 'Eight-wale corduroy', note: 'You can hear them coming. So can the ducks.', x: .7, y: .61, h: .55, r: 5 },
      { id: 'cardigan', name: 'Long-way-back cardigan', price: 175, cut: 'top', sizes: CL, cloth: 'Lambswool cable knit', note: 'Pockets deep enough for a croissant, standing up.', x: .36, y: .34, h: .45, r: -6 },
      { id: 'socks', name: 'Only-decision socks', price: 16, cut: 'extra', sizes: ['36 to 40', '41 to 45'], cloth: 'Wool and nylon', note: 'Striped leg, red heel, no left or right.', x: .74, y: .22, h: .21, r: 9 },
      { id: 'clogs', name: 'Bakery clogs', price: 130, cut: 'feet', sizes: SH, cloth: 'Nubuck, sheepskin, cork', note: 'Warm for going out, quiet for coming in.', x: .34, y: .84, h: .18, r: -4 },
      { id: 'beanie', name: 'Busy beanie', price: 38, cut: 'extra', sizes: ONE, cloth: 'Merino rib', note: 'Pull it over your ears and you did not hear the phone.', x: .3, y: .66, h: .17, r: -10 },
    ] },
  { id: 'night-bus', page: 72, title: 'Night bus home', paper: '#ff5b3a', ink: '#24102f', hot: '#ffe27a', line: 'Upstairs, front seat, shoes off the rail. Best view in the city and it costs two euros forty.', tip: 'Sit on the left. All the good kitchens are on the left.',
    pieces: [
      { id: 'skirt', name: 'Headlight skirt', price: 118, cut: 'bottom', sizes: CL, cloth: 'Pleated satin', note: 'Catches every lamp between here and the depot.', x: .68, y: .61, h: .47, r: 5 },
      { id: 'rollneck', name: 'Quiet roll neck', price: 80, cut: 'top', sizes: CL, cloth: 'Fine merino rib', note: 'Goes under everything and says nothing.', x: .7, y: .25, h: .38, r: 7 },
      { id: 'bomber', name: 'Front-seat bomber', price: 195, cut: 'top', sizes: CL, cloth: 'Satin, quilted lining', note: 'Orange inside. Wear it inside out after midnight.', x: .34, y: .35, h: .44, r: -6 },
      { id: 'boots', name: 'Depot boots', price: 185, cut: 'feet', sizes: SH, cloth: 'Box leather, rubber heel', note: 'Pull tabs in red, so you can find them in the dark.', x: .3, y: .82, h: .25, r: -2 },
      { id: 'crossbody', name: 'Last-stop bag', price: 90, cut: 'extra', sizes: ONE, cloth: 'Quilted leather, chain', note: 'A chain long enough for both hands on your chips.', x: .73, y: .88, h: .19, r: -7 },
    ] },
];
export const PIECES = LOOKS.flatMap(l => l.pieces.map(p => ({ ...p, look: l })));
export const piece = id => PIECES.find(p => p.id === id);
export const look = id => LOOKS.find(l => l.id === id);
export const eur = n => '€' + n.toLocaleString('en');
export const CUTS = { top: 'Tops and coats', bottom: 'Trousers and skirts', feet: 'Shoes', extra: 'Everything else' };

// A page drawn without 3D: the same clothes in the same places
export const pageHTML = (l, o = {}) => `<div class="flat" style="--paper:${l.paper};--ink:${l.ink}">${l.pieces.map((p, i) => { const [w, h] = DIMS[p.id]; return `<${o.link ? `a href="piece.html?id=${p.id}" aria-label="${p.name}, ${eur(p.price)}"` : 'i'} class="lay" data-id="${p.id}" style="--x:${p.x};--y:${p.y};--h:${p.h};--r:${p.r}deg;--a:${(w / h).toFixed(3)};z-index:${i}"><img src="img/${p.id}.webp" alt="" loading="lazy" draggable="false"></${o.link ? 'a' : 'i'}>`; }).join('')}</div>`;

export const BACK = [
  { n: 8, title: 'Wet hair, good shoes', season: 'Summer 2026', bg: '#1f9d8a', ink: '#fff4d6', hot: '#ffd45e', set: ['trainers', 'slip', 'bucket'], text: 'Forty pages for people who are always coming from the pool.' },
  { n: 7, title: 'The coat can stay on', season: 'Spring 2026', bg: '#f4b6c8', ink: '#5a1030', hot: '#d63a1c', set: ['raincoat', 'cords'], text: 'On restaurants with bad heating, and the jackets that forgive them.' },
  { n: 6, title: 'One nice spoon', season: 'Winter 2025', bg: '#2b2350', ink: '#ffd9e2', hot: '#ffd45e', set: ['cardigan', 'socks', 'beanie'], text: 'Clothes for eating soup in, reviewed by people who spill.' },
  { n: 5, title: 'Dress like a Tuesday', season: 'Autumn 2025', bg: '#e9b949', ink: '#33160f', hot: '#c2311c', set: ['shirt', 'loafers', 'pleats'], text: 'A whole issue without one party in it.' },
  { n: 4, title: 'Borrowed from your brother', season: 'Summer 2025', bg: '#3f74b5', ink: '#fdf6e3', hot: '#ffd45e', set: ['blazer', 'tee'], text: 'He has not noticed yet. Notes on sleeves, shoulders and silence.' },
  { n: 3, title: 'Dancing near a wall', season: 'Spring 2025', bg: '#d8401f', ink: '#fff0df', hot: '#ffd9e2', set: ['bomber', 'skirt', 'moonbag'], text: 'For people who like the music and not the middle.' },
  { n: 2, title: 'Two trains, one bag', season: 'Winter 2024', bg: '#cfe3b7', ink: '#1d3a2a', hot: '#d63a1c', set: ['tote', 'breton', 'boots'], text: 'What fits, what folds, and what you wear because it does neither.' },
];

// On a person: x, y of the middle, height, turn. The figure is 2.6 units tall and its waist sits at .1
export const WEAR = { whites: [0, -.5, 1.28], breton: [0, .42, .9], raincoat: [0, .36, 1.16], wellies: [0, -1.16, .46], bucket: [0, 1.0, .34], slip: [0, .22, 1.4], boucle: [0, .5, .74], mules: [0, -1.1, .34], moonbag: [.86, -.2, .5, -.12], scarf: [-.86, .1, .5, .2], dungarees: [0, -.18, 1.7], tee: [0, .48, .84], bandana: [0, .82, .22], trainers: [0, -1.14, .42], tote: [.9, -.3, .6, -.08], pleats: [0, -.5, 1.28], shirt: [0, .42, .94], blazer: [0, .4, .98], loafers: [0, -1.2, .36], belt: [-.86, -.1, .28, .2], cords: [0, -.5, 1.28], cardigan: [0, .4, .98], socks: [-.86, -.75, .48, .12], clogs: [0, -1.2, .37], beanie: [0, 1.14, .44], rollneck: [0, .48, .94], skirt: [0, -.4, .98], bomber: [0, .48, .88], boots: [0, -1.06, .52], crossbody: [.86, -.2, .5, -.1] };
export const ORDER = { ferry: ['whites', 'breton', 'wellies', 'raincoat', 'bucket'], wedding: ['slip', 'mules', 'boucle', 'scarf', 'moonbag'], moving: ['tee', 'dungarees', 'trainers', 'bandana', 'tote'], 'first-day': ['pleats', 'shirt', 'loafers', 'blazer', 'belt'], sunday: ['cords', 'cardigan', 'clogs', 'socks', 'beanie'], 'night-bus': ['rollneck', 'skirt', 'boots', 'bomber', 'crossbody'] };
export const total = l => l.pieces.reduce((n, p) => n + p.price, 0);
export const coverHTML = b => b.n === 9 ? '<img class="cov cov-9" src="img/cover.webp" alt="" draggable="false">' : `<span class="cov" style="--bg:${b.bg};--ink:${b.ink};--hot:${b.hot}"><b class="cov-name">Hem<i>&amp;</i>Haw</b>${b.set.map((id, i) => `<img class="cov-${b.set.length}-${i}" src="img/${id}.webp" alt="" loading="lazy" draggable="false">`).join('')}<b class="cov-line">${b.title}</b></span>`;
export const ISSUES = [{ n: 9, title: 'What to wear when you can’t decide', season: 'Autumn 2026', bg: '#f23f24', ink: '#ffe9d8', hot: '#ffd45e', set: ['raincoat'], text: 'Six situations, thirty pieces. This is the one on the table.' }, ...BACK];
