// Everything the workshop says about its furniture. Change it here and every page follows.
export const ITEMS = [
  { id: 'chair', name: 'Chair', price: 420, cloth: true, weeks: 7, tint: '#C9D6E8', dims: '52 wide, 52 deep, 83 high', kg: 4.2, pack: 'a parcel 9 cm thick', line: 'Light enough to carry in one hand, with soup in the other.', about: 'A frame of nine rails and stretchers between two straight legs and two bent ones. The back posts are steamed, not cut to the curve, so the grain runs all the way up.' },
  { id: 'stool', name: 'Stool', price: 190, weeks: 4, tint: '#EFDDA2', dims: '42 wide, 42 deep, 45 high', kg: 2.1, pack: 'a tote bag', line: 'Three legs, so it has never once wobbled.', about: 'Legs turned while the wood is wet, seat dished when it is dry. The seat shrinks on to the legs and three wedges from above do the rest.' },
  { id: 'table', name: 'Table', price: 1650, weeks: 10, tint: '#E9D0CC', dims: '200 long, 88 deep, 74 high', kg: 46, pack: 'one long flat parcel and one short one', line: 'Stands on two tusks. Seats whoever turns up.', about: 'Five boards from one tree on a pair of trestles. One stretcher holds the whole thing square, and two wedges hold the stretcher.', size: { key: 'len', name: 'Length', unit: 'm', min: 1.4, max: 3.8, step: .1, at: 2, per: 480 } },
  { id: 'shelves', name: 'Shelves', price: 980, weeks: 8, tint: '#D3DCBC', dims: '95 wide, 30 deep, 176 high', kg: 31, pack: 'a parcel the size of a door', line: 'Five shelves, twenty wedges, nothing fixed to the wall.', about: 'Every shelf goes right through both sides and out again. The heavier the books, the tighter it holds.', size: { key: 'wide', name: 'Width', unit: 'm', min: .65, max: 1.35, step: .05, at: .95, per: 420 } },
  { id: 'daybed', name: 'Daybed', price: 1890, cloth: true, weeks: 11, tint: '#D1C9E4', dims: '210 long, 86 deep, 64 high', kg: 38, pack: 'four parcels, the mattress rolled', line: 'A sofa until somebody misses the last train.', about: 'Two ends, two long rails and twelve loose slats under a wool mattress. Four tusks and it is down, which is how it gets up narrow stairs.' },
];
export const item = (id) => ITEMS.find((i) => i.id === id);
export const WOOD_COST = { ash: 1, oak: 1.1, cherry: 1.14, walnut: 1.35, blue: 1.06 };
export const price = (id, o = {}) => { const i = item(id); let p = i.price; if (i.size) p += (((o.size ?? i.size.at) - i.size.at) * i.size.per); p *= WOOD_COST[o.wood || 'ash']; if (i.cloth && o.cloth && o.cloth !== 'undyed') p += 30; return Math.round(p / 5) * 5; };
export const gbp = (n) => '£' + n.toLocaleString('en-GB');
export const lenFor = (n) => +(n / 2 * .6 + .2).toFixed(2);
export const MARKS = [
  { id: 'ring', name: 'The ring', q: 'A hot pan, our first night in the flat. We had no plates either.', by: 'Temi and Jo, table, 2011' },
  { id: 'pen', name: 'The blue pen', q: 'Our daughter signed it. She is an accountant now and denies everything.', by: 'Harriet, table, 1998' },
  { id: 'dent', name: 'The long scratch', q: 'The cat, a runner bean plant and a window. I will not go into it.', by: 'Morgan, table, 2016' },
];
export const JOINTS = [
  { id: 'peg', name: 'The drawbore', tint: '#C9D6E8', line: 'We are named after this one.', about: 'The hole in the tenon is drilled two millimetres closer to the shoulder than the hole in the leg. Drive a tapered peg through both and it drags the joint shut, and goes on dragging for as long as it is in there.', undo: 'Tap the peg from the back. It was never glued.', used: 'Chair, table' },
  { id: 'tusk', name: 'The tusk', tint: '#E9D0CC', line: 'A wedge you can pull out with two fingers and a grudge.', about: 'The tenon goes right through the post and out the far side. A wedge through the part that sticks out pulls the shoulder tight. If the wood moves in a dry winter, tap it down another hair.', undo: 'Knock it up from underneath.', used: 'Table, shelves, daybed' },
  { id: 'wedge', name: 'The wedged tenon', tint: '#EFDDA2', line: 'The only one that is meant to be for good.', about: 'The leg comes up through the seat and has a saw cut across its top. A wedge opens the cut and the leg grows wider than the hole it came through. Sitting down makes it tighter.', undo: 'Drill out the wedge, fit another. Ten minutes.', used: 'Stool' },
  { id: 'lap', name: 'The half lap', tint: '#D3DCBC', line: 'Two sticks, each giving up half.', about: 'Where two stretchers cross, each one loses half its thickness and they drop into each other. No peg. The four joints around them hold them down.', undo: 'Lift.', used: 'Chair, daybed' },
];
export const PEOPLE = [
  { name: 'Wren Hallam', does: 'Started it in 1994 with a borrowed bandsaw. Cuts every tusk.' },
  { name: 'Idris Vaughan', does: 'Chairs. Owns eleven at home, six of them rejects.' },
  { name: 'Oona Pell', does: 'Seats, mattresses and all sewing. Will not be rushed.' },
  { name: 'Sam Achterberg', does: 'Buys the trees, drives the van, answers the phone in that order.' },
];
