// Everything the pages say about the perfumes lives here. Behaviour weights: [smoke, honey, rain, sparks].
export const SCENTS = [
  {
    id: 'low-vesper', name: 'Low Vesper', lines: ['Low', 'Vesper'], w: [1, 0, 0, 0], env: 0, dark: false, ink: '#1F1838', ground: '#C9C3D6',
    lite: [0.86, 0.80, 0.93], deep: [0.15, 0.10, 0.30], glow: [0.75, 0.65, 0.95], thick: 0.75, level: 0.62, stone: [0.80, 0.76, 0.84], mist: ['#2A1F4A', '#6D5A9C'],
    does: 'Hangs, folds and will not be hurried', short: 'Incense in a cold chapel, an hour after the doors were shut.',
    long: 'We burned resin in the workshop for a week and kept what stayed in the curtains. It opens with black pepper, goes quiet, and by evening it is cold stone and a little tar on the hands.',
    notes: [['black pepper', 'bergamot rind'], ['frankincense', 'black tea'], ['birch tar', 'cold stone']], hours: 9, reach: 'An arm’s length', season: 'Coats and scarves', by: 'Teodora Reis', year: 2019
  },
  {
    id: 'slow-gold', name: 'Slow Gold', lines: ['Slow', 'Gold'], w: [0, 1, 0, 0], env: 1, dark: false, ink: '#2B1406', ground: '#F4C963',
    lite: [1.0, 0.74, 0.26], deep: [0.55, 0.20, 0.02], glow: [1.0, 0.72, 0.28], thick: 1.05, level: 0.70, stone: [0.93, 0.79, 0.56], mist: ['#5A2404', '#A8500A'],
    does: 'Takes its time going anywhere', short: 'Hay, beeswax and the last hour of a hot day.',
    long: 'Honey absolute is expensive and badly behaved. It sinks, it clouds, it takes six weeks to settle. We let it. Broom flower keeps it bright and tobacco leaf stops it turning into cake.',
    notes: [['broom flower', 'mandarin'], ['honey', 'cut hay'], ['tobacco leaf', 'beeswax']], hours: 11, reach: 'Across a table', season: 'June to September', by: 'Anselmo Pires', year: 2021
  },
  {
    id: 'after-thunder', name: 'After Thunder', lines: ['After', 'Thunder'], w: [0, 0, 1, 0], env: 2, dark: false, ink: '#08302F', ground: '#A9D6CF',
    lite: [0.72, 0.95, 0.91], deep: [0.03, 0.34, 0.36], glow: [0.6, 1.0, 0.92], thick: 0.8, level: 0.55, stone: [0.70, 0.82, 0.79], mist: ['#06403F', '#1F7F78'],
    does: 'Falls upwards', short: 'A warm road in the minute after the rain stops.',
    long: 'The smell of rain is mostly the smell of what it lands on. Ours lands on slate, fig leaves and a tarred road outside Évora. It is the lightest of the four and the one people ask about in lifts.',
    notes: [['violet leaf', 'green lemon'], ['wet slate', 'fig leaf'], ['warm tar', 'vetiver']], hours: 6, reach: 'Close by', season: 'Any day you need air', by: 'Teodora Reis', year: 2022
  },
  {
    id: 'struck-match', name: 'Struck Match', lines: ['Struck', 'Match'], w: [0, 0, 0, 1], env: 3, dark: true, ink: '#FFE9CF', ground: '#1B1D4D',
    lite: [0.34, 0.32, 0.66], deep: [0.06, 0.05, 0.20], glow: [1.0, 0.55, 0.2], thick: 1.15, level: 0.66, stone: [0.20, 0.18, 0.36], mist: ['#FFB45E', '#FFF0D2'],
    does: 'Cannot sit still', short: 'A match, an orange and a night on the harbour wall.',
    long: 'Flint has no oil, so there is nothing to distil. We built it out of pink pepper, gunpowder tea and the skin of one very sharp orange. It jumps for an hour and then smoulders until you go home.',
    notes: [['orange peel', 'pink pepper'], ['struck flint', 'gunpowder tea'], ['cedar', 'warm skin']], hours: 8, reach: 'The whole room, once', season: 'After dark', by: 'Anselmo Pires', year: 2024
  }
];
export const scent = id => SCENTS.find(s => s.id === id);

export const SIZES = [{ ml: 10, price: 34, scale: 0.62, say: 'Fits a coat pocket' }, { ml: 50, price: 98, scale: 0.84, say: 'About 700 sprays' }, { ml: 100, price: 150, scale: 1, say: 'Refill it here for €90' }];

// the organ: twelve vials, three to a family. `per` is the price of one drop.
export const NOTES = [
  { id: 'incense', name: 'Incense', fam: 0, col: '#8C7BB8', per: 1.9, say: 'Resin tears from Oman, burned on charcoal' },
  { id: 'birch', name: 'Birch tar', fam: 0, col: '#3D2F57', per: 1.4, say: 'A campfire, two days later' },
  { id: 'tea', name: 'Black tea', fam: 0, col: '#6B4A5E', per: 1.2, say: 'Dry leaves, not the cup' },
  { id: 'honey', name: 'Honey', fam: 1, col: '#F0A21E', per: 2.6, say: 'From the hives behind the workshop' },
  { id: 'broom', name: 'Broom flower', fam: 1, col: '#F8D23C', per: 2.2, say: 'Yellow, sweet, a bit like peas' },
  { id: 'tobacco', name: 'Tobacco leaf', fam: 1, col: '#A8560F', per: 1.8, say: 'Cured and never lit' },
  { id: 'slate', name: 'Wet slate', fam: 2, col: '#5E9C9E', per: 1.6, say: 'A roof just after the rain' },
  { id: 'fig', name: 'Fig leaf', fam: 2, col: '#4FAE7B', per: 1.7, say: 'Green and milky, snapped off the tree' },
  { id: 'violet', name: 'Violet leaf', fam: 2, col: '#8FD3B6', per: 2.1, say: 'Cucumber and cold air' },
  { id: 'orange', name: 'Orange peel', fam: 3, col: '#FF8A2B', per: 1.1, say: 'Pressed by hand, from Setúbal' },
  { id: 'pepper', name: 'Pink pepper', fam: 3, col: '#F0567A', per: 1.5, say: 'Bright, then gone' },
  { id: 'flint', name: 'Struck flint', fam: 3, col: '#5450A8', per: 2.0, say: 'Our own accord. No stone was harmed' }
];
export const note = id => NOTES.find(n => n.id === id);
export const FAMILIES = ['Smoke', 'Honey', 'Rain', 'Sparks'];
export const MAX_DROPS = 24;
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);

// What a list of drops looks like in the bottle, and what it is called and costs.
export function blend(drops) {
  const n = drops.length, w = [0, 0, 0, 0]; if (!n) return { w, n: 0, lite: [0.9, 0.93, 0.95], deep: [0.3, 0.3, 0.4], glow: [1, 1, 1], thick: 0.15, price: 0, env: [0, 0, 0] };
  const col = [0, 0, 0]; let oil = 0; for (const id of drops) { const q = note(id), c = hex(q.col); w[q.fam] += 1 / n; oil += q.per; for (let i = 0; i < 3; i++) col[i] += c[i] / n; }
  const pick = k => [0, 1, 2].map(i => SCENTS.reduce((s, q, j) => s + q[k][i] * w[j], 0)), lite = pick('lite').map((v, i) => Math.min(1, v * 0.62 + (0.35 + col[i] * 0.75) * 0.38));
  const order = [0, 1, 2, 3].sort((a, b) => w[b] - w[a]), a = order[0], b = order[1];
  return { w, n, lite, deep: pick('deep').map((v, i) => v * 0.75 + col[i] * 0.12), glow: pick('glow'), thick: SCENTS.reduce((s, q, j) => s + q.thick * w[j], 0), price: Math.round(38 + oil * 1.6), env: [a, b, w[b] / (w[a] + w[b])], lead: a, second: w[b] > 0.2 ? b : -1 };
}
const MOOD = [['Low', 'Ashen', 'Quiet', 'Folded'], ['Slow', 'Gilded', 'Heavy', 'Drowsy'], ['Rinsed', 'Early', 'Cool', 'Falling'], ['Quick', 'Struck', 'Restless', 'Bright']];
const THING = [['Chapel', 'Ember', 'Curtain', 'Flue'], ['Comb', 'Meadow', 'Amber', 'August'], ['Gutter', 'Slate', 'Garden', 'Harbour'], ['Fuse', 'Match', 'Lantern', 'Orange']];
export function nameFor(drops) { const b = blend(drops); if (!b.n) return 'Nothing yet'; const s = drops.reduce((a, d, i) => a + d.charCodeAt(0) * (i + 3) + d.length, 0), sec = b.second < 0 ? b.lead : b.second; return `${MOOD[sec][s % 4]} ${THING[b.lead][(s >> 2) % 4]}`; }
export function advice(drops) {
  const b = blend(drops), c = {}; drops.forEach(d => { c[d] = (c[d] || 0) + 1; }); const top = Object.entries(c).sort((x, y) => y[1] - x[1])[0];
  if (!b.n) return 'Tip a vial to let one drop fall. Twenty-four drops fill the bottle.';
  if (b.n >= MAX_DROPS) return 'The bottle is full. Name it, or pour some out.';
  if (b.n > 5 && top[1] / b.n > 0.6) return `${note(top[0]).name} is shouting. Give it some company.`;
  if (b.n > 7 && Math.max(...b.w) < 0.34) return 'All four at once. Brave. It will smell of everything and then of nothing.';
  if (b.w[0] > 0.3 && b.w[3] > 0.3) return 'Smoke and sparks. Keep it away from curtains.';
  if (b.w[1] > 0.3 && b.w[2] > 0.3) return 'Honey and rain do not like each other. That is why this is interesting.';
  if (b.n < 5) return `${note(drops.at(-1)).say}.`;
  return ['It hangs in folds. Good for winter.', 'Thick and slow. It will last all day.', 'Light on its feet. Wear it close.', 'It jumps about. Give it an hour to calm down.'][b.lead];
}

// sample box: the four, plus what is on trial in the workshop this month
export const VIALS = [
  ...SCENTS.map(s => ({ id: s.id, name: s.name, col: `rgb(${s.lite.map(v => Math.round(v * 235)).join()})`, deep: `rgb(${s.deep.map(v => Math.round(v * 255)).join()})`, say: s.short })),
  { id: 'trial-31', name: 'Trial 31', col: '#E46A7C', deep: '#7B1630', say: 'Pomegranate skin and a wool blanket. Needs a year.' },
  { id: 'trial-34', name: 'Trial 34', col: '#B7CF5B', deep: '#4D6212', say: 'A tennis court in the morning. Anselmo loves it.' },
  { id: 'trial-40', name: 'Trial 40', col: '#8FB6E8', deep: '#1F3F86', say: 'Snow. Or at least what we think snow would say.' }
];

export const LETTERS = [
  { name: 'Iben Krogh', place: 'Aarhus', scent: 'low-vesper', text: 'My sister said I smelled like a church that forgives people.' },
  { name: 'Rui Tavares', place: 'Lisbon', scent: 'struck-match', text: 'Wore it to a tax meeting. Nobody sat next to me, and everyone asked.' },
  { name: 'Noémie Laurent', place: 'Lyon', scent: 'slow-gold', text: 'Eleven hours, a train and a wedding. It was still there in the morning.' },
  { name: 'Hana Sato', place: 'Kobe', scent: 'after-thunder', text: 'It smells of the road to my grandmother’s house. I did not expect to cry in a post office.' },
  { name: 'Tomasz Lis', place: 'Gdańsk', scent: 'custom', text: 'Nineteen drops of my own mixing. Teodora wrote back to ask about the fig.' }
];

export const VISITS = [
  { id: 'organ', name: 'An hour at the organ', price: 85, time: '10:00 or 15:00', say: 'Sit down with Teodora, mix a 50 ml bottle and take it home.' },
  { id: 'walk', name: 'The still and the cellar', price: 18, time: 'Saturdays at 11:00', say: 'Forty minutes, eight people, one flight of steep stairs.' },
  { id: 'refill', name: 'Bring a bottle back', price: 90, time: 'Any day we are open', say: 'We wash it, refill it and fix the pump while you have coffee.' }
];
export const DAYS = [[0, 'Day 1', 'Oil and alcohol have just met. It is cloudy and smells mostly of alcohol.'], [0.25, 'Day 9', 'The top notes stop fighting. Still milky.'], [0.5, 'Day 21', 'You can see a finger through it. The heart has turned up.'], [0.78, 'Day 34', 'We chill it to four degrees and filter it through paper.'], [1, 'Day 42', 'Clear. Now it goes in a bottle, and only now.']];
