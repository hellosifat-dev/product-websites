// Rasa Press content: drinks, builder ingredients, plans, delivery areas, reviews, FAQ.
// Photos are free Unsplash images shot on plain backdrops; `crop` frames the drink (fractions of the photo,
// measured from the top-left) so the stage can key out the backdrop and float the drink on its colour field.

export const img = (id, w = 900, q = 80) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&q=${q}`;

export const DRINKS = [
  {
    id: 'mango-lassi-glow', name: 'Mango Lassi Glow', word: 'mango', kit: 'mango', cat: 'lassi',
    price: 380, ml: 350, kcal: 240, sugar: 31, fibre: 2.1, protein: 7, vitC: 64, vegan: false,
    hi: '#FFC21A', lo: '#EE8400', letter: '#FFE58F', tint: '#FFE6A1', ink: 'dark',
    photo: '1577680716097-9a565ddc2007', crop: { x: 0.04, y: 0.36, w: 0.84, h: 0.62 }, key: [0.1, 0.22], grey: 1.6,
    erase: [[0.163, 0.613, 0.108, 0.08], [0.265, 0.632, 0.052, 0.08], [0.4, 0.545, 0.08, 0.032], [0.84, 0.86, 0.075, 0.08]],
    blurb: 'Rajshahi Himsagar mango, cold-set yoghurt and green cardamom. Thick, bright and gone too fast.',
    long: 'We blend ripe Himsagar flesh with yoghurt cultured overnight in our Gulshan kitchen, a pinch of green cardamom and a few saffron threads. No sugar, no syrup: the mango does all of it.',
    ing: [['Himsagar mango', 52], ['Yoghurt', 30], ['Cold water and ice', 14], ['Green cardamom', 2], ['Saffron and lime', 2]]
  },
  {
    id: 'beet-berry', name: 'Beet Berry', word: 'beet', kit: 'beet', cat: 'smoothie',
    price: 420, ml: 350, kcal: 165, sugar: 22, fibre: 4.6, protein: 3, vitC: 88, vegan: true,
    hi: '#D81E74', lo: '#860A42', letter: '#FF6FAE', tint: '#F8C3DB', ink: 'light',
    photo: '1638176311291-36b0eacc6b08', crop: { x: 0.14, y: 0.17, w: 0.68, h: 0.75 }, key: [0.085, 0.19],
    blurb: 'Earthy beetroot, strawberries and blueberries, blended with banana and a cool hit of mint.',
    long: 'Roasted-then-chilled beetroot gives this one its colour and a gentle sweetness. Strawberries and blueberries bring the tang, half a banana makes it silky, and fresh mint keeps it light.',
    ing: [['Strawberry', 30], ['Beetroot', 24], ['Blueberry', 18], ['Banana', 16], ['Coconut water', 10], ['Mint', 2]]
  },
  {
    id: 'green-detox', name: 'Green Detox', word: 'green', kit: 'green', cat: 'pressed',
    price: 390, ml: 350, kcal: 110, sugar: 14, fibre: 1.2, protein: 2, vitC: 72, vegan: true,
    hi: '#3DCC5C', lo: '#128A35', letter: '#9BF29E', tint: '#CDF3C6', ink: 'dark',
    photo: '1638176066781-31ad97feacc9', crop: { x: 0.2, y: 0.13, w: 0.68, h: 0.8 }, key: [0.13, 0.27], blue: 1,
    blurb: 'Cucumber, green apple, lime and a sharp knob of ginger. Clean, cold and properly green.',
    long: 'Pressed from cucumber, green apple, spinach and kiwi, with lime and fresh ginger for bite. It is the bottle our regulars grab before the gym and again after lunch.',
    ing: [['Cucumber', 34], ['Green apple', 26], ['Spinach', 14], ['Kiwi', 12], ['Lime', 8], ['Ginger', 6]]
  },
  {
    id: 'citrus-sunrise', name: 'Citrus Sunrise', word: 'citrus', kit: 'citrus', cat: 'pressed',
    price: 360, ml: 350, kcal: 160, sugar: 26, fibre: 0.8, protein: 2, vitC: 140, vegan: true,
    hi: '#FF8A1F', lo: '#DD4A08', letter: '#FFC27D', tint: '#FFD4AE', ink: 'dark',
    photo: '1641659735894-45046caad624', crop: { x: 0.27, y: 0.04, w: 0.58, h: 0.94 }, key: [0.05, 0.15],
    blurb: 'Sylhet oranges, malta and lemon pressed at dawn, finished with a scatter of pomegranate.',
    long: 'Sylhet oranges and green malta pressed the same morning, sharpened with lemon and topped with a spoon of pomegranate arils. Sunshine in a glass, minus the heat.',
    ing: [['Sylhet orange', 46], ['Malta', 28], ['Pomegranate', 14], ['Lemon', 10], ['Sea salt', 2]]
  },
  {
    id: 'lemon-ginger-lift', name: 'Lemon Ginger Lift', word: 'zing', kit: 'citrus', cat: 'pressed',
    price: 340, ml: 350, kcal: 120, sugar: 18, fibre: 0.6, protein: 1, vitC: 96, vegan: true,
    hi: '#F7CF1E', lo: '#D69A00', letter: '#FFF07A', tint: '#FFF0A6', ink: 'dark',
    photo: '1607690506833-498e04ab3ffa', crop: { x: 0.06, y: 0.30, w: 0.88, h: 0.64 }, key: [0.05, 0.16],
    blurb: 'Orange and lemon with fresh ginger and a pinch of turmeric. The afternoon wake-up call.',
    long: 'A bright, peppery pressing of orange, lemon and a lot of fresh ginger, with turmeric and black pepper. Shake it, sip it slowly.',
    ing: [['Orange', 58], ['Lemon', 20], ['Fresh ginger', 12], ['Pineapple', 8], ['Turmeric and pepper', 2]]
  },
  {
    id: 'aam-cream', name: 'Aam Cream', word: 'aam', kit: 'mango', cat: 'lassi',
    price: 410, ml: 350, kcal: 290, sugar: 34, fibre: 2.4, protein: 6, vitC: 58, vegan: false,
    hi: '#FFA55E', lo: '#E8632C', letter: '#FFD2A6', tint: '#FFDCC0', ink: 'dark',
    photo: '1786783506766-417b842d3053', crop: { x: 0.18, y: 0.30, w: 0.62, h: 0.52 }, key: [0.05, 0.15],
    blurb: 'A spoonable mango smoothie crowned with diced Langra mango. Dessert that counts as breakfast.',
    long: 'Langra mango blended thick with frozen banana and yoghurt, then topped with diced fresh mango. Bring a spoon.',
    ing: [['Langra mango', 50], ['Frozen banana', 22], ['Yoghurt', 22], ['Diced mango topping', 6]]
  },
  {
    id: 'strawberry-rose', name: 'Strawberry Rose Cooler', word: 'rose', kit: 'beet', cat: 'cooler',
    price: 330, ml: 350, kcal: 130, sugar: 20, fibre: 1.4, protein: 1, vitC: 70, vegan: true,
    hi: '#FF5C7C', lo: '#CC1E48', letter: '#FFB0C0', tint: '#FFD0DA', ink: 'dark',
    photo: '1786783506816-7562a95a3ce2', crop: { x: 0.20, y: 0.24, w: 0.60, h: 0.56 }, key: [0.05, 0.15],
    blurb: 'Strawberries, rose water and lime over ice. Light, floral and very pink.',
    long: 'Fresh strawberries pressed with lime and a few drops of rose water, poured over ice and topped with sliced berries.',
    ing: [['Strawberry', 48], ['Coconut water', 30], ['Lime', 12], ['Rose water', 6], ['Sliced berries', 4]]
  },
  {
    id: 'pomegranate-kiwi', name: 'Pomegranate Kiwi Splash', word: 'pom', kit: 'citrus', cat: 'cooler',
    price: 450, ml: 350, kcal: 150, sugar: 24, fibre: 1.8, protein: 2, vitC: 110, vegan: true,
    hi: '#EE3346', lo: '#A3101F', letter: '#FF9AA4', tint: '#FFC9CE', ink: 'light',
    photo: '1614707585284-9cb9fc018387', crop: { x: 0.10, y: 0.12, w: 0.82, h: 0.86 }, key: [0.06, 0.17],
    blurb: 'Jewel-red pomegranate with kiwi and a squeeze of lime. Tart, then sweet, then gone.',
    long: 'Whole pomegranates pressed with kiwi and lime. It is our sharpest juice and the one people buy by the crate in winter.',
    ing: [['Pomegranate', 56], ['Kiwi', 20], ['Apple', 16], ['Lime', 8]]
  },
  {
    id: 'pink-guava', name: 'Pink Guava Whip', word: 'guava', kit: 'beet', cat: 'smoothie',
    price: 370, ml: 350, kcal: 210, sugar: 26, fibre: 5.2, protein: 4, vitC: 190, vegan: true,
    hi: '#FF7FAF', lo: '#DA3F7A', letter: '#FFC4DA', tint: '#FFD8E6', ink: 'dark',
    photo: '1518563419477-33f2294a73c1', crop: { x: 0.06, y: 0.02, w: 0.88, h: 0.96 }, key: [0.05, 0.15],
    blurb: 'Pink guava whipped with frozen raspberry and coconut cream. Thick, tropical, ridiculous.',
    long: 'Pink guava pulp whipped with frozen raspberries and a little coconut cream until it stands up on its own.',
    ing: [['Pink guava', 46], ['Raspberry', 22], ['Coconut cream', 18], ['Banana', 12], ['Lime', 2]]
  },
  {
    id: 'spinach-apple', name: 'Spinach Apple Smoothie', word: 'leafy', kit: 'green', cat: 'smoothie',
    price: 360, ml: 350, kcal: 175, sugar: 19, fibre: 4.8, protein: 5, vitC: 54, vegan: true,
    hi: '#8FD43C', lo: '#4E9612', letter: '#D4F590', tint: '#E1F6BC', ink: 'dark',
    photo: '1610622929850-77f505c3ce5a', crop: { x: 0.10, y: 0.30, w: 0.66, h: 0.66 }, key: [0.05, 0.16],
    blurb: 'Baby spinach, green apple, banana and oat milk. The green smoothie for people who think they hate them.',
    long: 'Baby spinach and green apple blended with banana, oat milk and a spoon of almond butter. Creamy, mild and properly filling.',
    ing: [['Green apple', 30], ['Oat milk', 26], ['Baby spinach', 20], ['Banana', 18], ['Almond butter', 6]]
  },
  {
    id: 'kale-apple-mint', name: 'Kale Apple Mint', word: 'kale', kit: 'green', cat: 'pressed',
    price: 400, ml: 350, kcal: 95, sugar: 12, fibre: 1.0, protein: 3, vitC: 80, vegan: true,
    hi: '#22B98C', lo: '#0B765A', letter: '#8DF0CC', tint: '#C2F0E0', ink: 'dark',
    photo: '1601091566377-17adfa2fa02e', crop: { x: 0.30, y: 0.30, w: 0.70, h: 0.66 }, key: [0.05, 0.16],
    blurb: 'Curly kale, crisp apple, lemon and a fistful of mint. Grassy in the best way.',
    long: 'Curly kale and celery pressed with crisp apple, lemon and lots of fresh mint. Our lowest-sugar bottle.',
    ing: [['Apple', 36], ['Curly kale', 24], ['Celery', 20], ['Lemon', 10], ['Mint', 10]]
  },
  {
    id: 'coconut-date', name: 'Coconut Date Cream', word: 'khejur', kit: 'mango', cat: 'lassi',
    price: 430, ml: 350, kcal: 320, sugar: 30, fibre: 3.6, protein: 8, vitC: 6, vegan: true,
    hi: '#D89A5A', lo: '#9A5E2A', letter: '#F5CFA0', tint: '#F1DCC4', ink: 'dark',
    photo: '1749280805668-5057eaaa0273', crop: { x: 0.30, y: 0.06, w: 0.40, h: 0.84 }, key: [0.04, 0.12],
    blurb: 'Medjool dates, coconut milk, cardamom and a shot of cold brew if you want it.',
    long: 'Medjool dates blended with coconut milk, cardamom and a little sea salt, topped with whipped coconut. Ask for a cold brew shot on top.',
    ing: [['Coconut milk', 52], ['Medjool dates', 26], ['Whipped coconut', 14], ['Cardamom and salt', 8]]
  }
];

export const HERO = ['mango-lassi-glow', 'beet-berry', 'green-detox', 'citrus-sunrise'];

export const CATS = [
  { id: 'all', label: 'All drinks' },
  { id: 'pressed', label: 'Cold-pressed' },
  { id: 'smoothie', label: 'Smoothies' },
  { id: 'lassi', label: 'Lassi and cream' },
  { id: 'cooler', label: 'Coolers' }
];

export const byId = id => DRINKS.find(d => d.id === id);

// Build your own: price per 250 ml portion share, kcal per share.
export const FRUITS = [
  { id: 'mango', name: 'Mango', price: 90, kcal: 60, color: '#FFB000' },
  { id: 'beet', name: 'Beetroot', price: 60, kcal: 43, color: '#A1124F' },
  { id: 'carrot', name: 'Carrot', price: 40, kcal: 41, color: '#F47B20' },
  { id: 'orange', name: 'Orange', price: 70, kcal: 47, color: '#FF9A1F' },
  { id: 'apple', name: 'Green apple', price: 70, kcal: 52, color: '#A8D84B' },
  { id: 'cucumber', name: 'Cucumber', price: 40, kcal: 15, color: '#8BD08A' },
  { id: 'spinach', name: 'Spinach', price: 50, kcal: 23, color: '#2E7D32' },
  { id: 'pineapple', name: 'Pineapple', price: 80, kcal: 50, color: '#F6D14B' },
  { id: 'watermelon', name: 'Watermelon', price: 60, kcal: 30, color: '#FF5A6A' },
  { id: 'strawberry', name: 'Strawberry', price: 110, kcal: 32, color: '#E8344E' },
  { id: 'guava', name: 'Pink guava', price: 60, kcal: 68, color: '#F48FB1' },
  { id: 'pomegranate', name: 'Pomegranate', price: 120, kcal: 83, color: '#B3122E' }
];

export const BOOSTS = [
  { id: 'ginger', name: 'Fresh ginger', price: 30, kcal: 8 },
  { id: 'mint', name: 'Mint', price: 20, kcal: 4 },
  { id: 'chia', name: 'Chia seeds', price: 40, kcal: 60 },
  { id: 'spirulina', name: 'Spirulina', price: 80, kcal: 20 },
  { id: 'protein', name: 'Pea protein', price: 120, kcal: 110 },
  { id: 'cardamom', name: 'Cardamom', price: 20, kcal: 2 }
];

export const SIZES = [
  { ml: 250, base: 120, factor: 1 },
  { ml: 350, base: 150, factor: 1.4 },
  { ml: 500, base: 190, factor: 2 }
];

export const PLANS = [
  { id: 'plan-reset', name: 'Three-day reset', week: 6900, bottles: 18, note: 'Six bottles a day for three days, delivered chilled each morning before 8.', kind: 'once' },
  { id: 'plan-five', name: 'Weekly five', week: 1850, bottles: 5, note: 'Five bottles a week on the days you choose. Swap drinks until midnight the day before.', kind: 'sub', featured: true },
  { id: 'plan-office', name: 'Office crate', week: 8400, bottles: 24, note: 'Twenty-four bottles in a cooler crate every Sunday, with a mix picked for your team.', kind: 'sub' }
];

// Delivery from our press on Road 103, Gulshan 2. Bearing in degrees (0 = north), distance in km.
export const AREAS = [
  { name: 'Gulshan 2', km: 0.3, deg: 0, ring: 1, fee: 0, eta: '15–25' },
  { name: 'Gulshan 1', km: 1.4, deg: 200, ring: 1, fee: 40, eta: '20–30' },
  { name: 'Banani', km: 1.9, deg: 250, ring: 1, fee: 40, eta: '20–30' },
  { name: 'Baridhara', km: 1.5, deg: 40, ring: 1, fee: 40, eta: '20–30' },
  { name: 'Niketan', km: 1.6, deg: 160, ring: 1, fee: 40, eta: '20–30' },
  { name: 'Baridhara DOHS', km: 3.0, deg: 345, ring: 2, fee: 60, eta: '30–40' },
  { name: 'Mohakhali DOHS', km: 3.4, deg: 230, ring: 2, fee: 60, eta: '30–40' },
  { name: 'Badda', km: 3.1, deg: 110, ring: 2, fee: 60, eta: '30–40' },
  { name: 'Bashundhara R/A', km: 4.6, deg: 60, ring: 2, fee: 70, eta: '35–45' },
  { name: 'Tejgaon', km: 4.0, deg: 205, ring: 2, fee: 70, eta: '35–45' },
  { name: 'Khilgaon', km: 6.6, deg: 150, ring: 3, fee: 100, eta: '45–60' },
  { name: 'Dhanmondi', km: 8.0, deg: 215, ring: 3, fee: 110, eta: '45–60' },
  { name: 'Mirpur DOHS', km: 8.4, deg: 290, ring: 3, fee: 110, eta: '50–65' },
  { name: 'Uttara', km: 11.0, deg: 345, ring: 3, fee: 120, eta: '50–70' }
];
export const FREE_OVER = 1500;

export const REVIEWS = [
  { name: 'Nabila R.', area: 'Banani', drink: 'Beet Berry', stars: 5, text: 'I order the weekly five and it shows up cold every single time, usually before my kettle boils.' },
  { name: 'Tanvir H.', area: 'Gulshan 1', drink: 'Green Detox', stars: 5, text: 'Finally a green juice that tastes like cucumber and lime instead of lawn. The ginger kick is real.' },
  { name: 'Farzana K.', area: 'Baridhara', drink: 'Mango Lassi Glow', stars: 5, text: 'Tastes like the lassi my nani made, only colder. My kids now ask for it by name.' },
  { name: 'Arif M.', area: 'Bashundhara', drink: 'Office crate', stars: 4, text: 'The office crate fixed our 3 pm slump. Delivery is a bit slower out here, but it is always on the day.' },
  { name: 'Sadia I.', area: 'Niketan', drink: 'Citrus Sunrise', stars: 5, text: 'Pomegranate on top of fresh orange juice should not be this good. The glass bottles are lovely too.' },
  { name: 'Rehan C.', area: 'Dhanmondi', drink: 'Build your own', stars: 5, text: 'Built a watermelon, mint and lime bottle with chia. They printed my silly name on the label.' }
];

export const FAQ = [
  ['How long does a cold-pressed bottle keep?', 'Three days in the fridge from the date on the cap. We press in small batches every morning and never use heat or high-pressure treatment, so it really is fresh food.'],
  ['Do you add sugar or syrup?', 'Never. The sweetness comes from the fruit. Our lassis use plain yoghurt, and the only extras are spices, citrus, salt or the boosts you pick.'],
  ['Which days do you deliver?', 'Every day from 7 am to 10 pm, including Fridays. Subscription drops go out between 7 and 9 am so the bottles beat the heat.'],
  ['What happens to the glass bottles?', 'Each bottle carries a ৳50 deposit. Rinse it, leave it out on your next delivery and the rider takes it back; we credit the deposit to your next order.'],
  ['Can I pause or change a subscription?', 'Yes. Pause, skip a week or swap drinks until midnight before a delivery day. There is no lock-in and no cancellation fee.'],
  ['Are your drinks safe for allergies?', 'Our kitchen handles dairy, tree nuts (almond, coconut) and sesame. Each drink page lists its ingredients; message us before ordering if you have a severe allergy.']
];

export const taka = n => '৳' + Math.round(n).toLocaleString('en-IN');
