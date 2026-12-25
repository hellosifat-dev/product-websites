// Everything the shop knows: dials, straps, cases, the parts and what they do.
export const DIALS = [
  { id: 'marmalade', name: 'Marmalade', says: 'After the jar on every breakfast table in Dundee. The bright one.', ground: '#0f4650', words: '#eaf3ef', btn: '#f07d26', btnInk: '#200e03', hot: '#ff9a4d', base: '#d0610d', metal: 0.86, rough: 0.33, inkA: '#fff7ea', inkB: '#16245c', inkC: '#2c468f', hands: '#2c468f', strap: 'conker' },
  { id: 'haar', name: 'Haar', says: 'The sea fog that rolls up the river in May and hides the bridge.', ground: '#26435f', words: '#eef3f6', btn: '#e3e8e9', btnInk: '#152739', hot: '#f3b27a', base: '#dde1e1', metal: 0.86, rough: 0.33, inkA: '#17224f', inkB: '#17224f', inkC: '#2c468f', hands: '#2c468f', strap: 'slate' },
  { id: 'tay', name: 'Tay', says: 'The river at four in the afternoon in November.', ground: '#dba63c', words: '#10283c', btn: '#123c5e', btnInk: '#fff3d8', hot: '#8c1230', base: '#1a4d78', metal: 0.88, rough: 0.31, inkA: '#fdf3dc', inkB: '#fdf3dc', inkC: '#e9e6df', hands: '#eceae4', strap: 'conker' },
  { id: 'jute', name: 'Jute', says: 'Sacking brown, for the sixty mills that wove it here.', ground: '#2b4a39', words: '#f2ecdc', btn: '#d3a467', btnInk: '#1f1408', hot: '#e9b877', base: '#ac8250', metal: 0.8, rough: 0.38, inkA: '#23170c', inkB: '#23170c', inkC: '#1b2c6b', hands: '#23326f', strap: 'peat' },
  { id: 'ink', name: 'Ink', says: 'For the newspapers. Black, on Saturday-sports-page pink.', ground: '#f0a999', words: '#1d1a20', btn: '#1d1a20', btnInk: '#fbe9e1', hot: '#8c1230', base: '#26272c', metal: 0.85, rough: 0.32, inkA: '#fbeee2', inkB: '#fbeee2', inkC: '#f0a08a', hands: '#f3efe7', strap: 'peat' }
];
export const STRAPS = [
  { id: 'conker', name: 'Conker', color: '#7a5640', thread: '#e2d6ba', price: 0 }, { id: 'peat', name: 'Peat', color: '#3b312a', thread: '#cbbd9d', price: 0 }, { id: 'slate', name: 'Slate', color: '#565d66', thread: '#dfe3e4', price: 0 }, { id: 'moss', name: 'Moss', color: '#596049', thread: '#e6dfc0', price: 0 }, { id: 'pillar', name: 'Pillar box', color: '#8e3a37', thread: '#f3e6d8', price: 40 }
];
export const CASES = [{ id: 'steel', name: 'Steel', color: '#cfcdc8', price: 0, says: 'Brushed sides, polished edge' }, { id: 'bronze', name: 'Bronze', color: '#b9936f', price: 160, says: 'Darkens as you wear it' }];
export const HANDS = [{ id: 'match', name: 'As the dial wants', color: '' }, { id: 'blue', name: 'Blued steel', color: '#2c468f' }, { id: 'bright', name: 'Polished steel', color: '#eceae4' }, { id: 'ruby', name: 'Ruby red', color: '#a01635' }];
export const PRICE = 1480;
export const by = (list, id) => list.find(x => x.id === id) || list[0];
export const money = n => '£' + Math.round(n).toLocaleString('en-GB');
// The works, in the order a watchmaker puts them in
export const PARTS = [
  { id: 'plate', name: 'The main plate', parts: ['plate', 'jewelsplate'], fact: 'Five rubies, never moves', what: 'The floor that everything stands on. The small circles are polished one by one with a peg of wood, and the rubies are where the wheels turn.' },
  { id: 'barrel', name: 'The barrel', parts: ['barrel'], fact: '72 teeth, one turn in 6 hours', turn: 1 / 21600, what: 'A drum with a long coiled spring inside. This is the only place the watch keeps its strength, all 52 hours of it.' },
  { id: 'centre', name: 'The centre wheel', parts: ['centre'], fact: '80 teeth, one turn an hour', turn: 1 / 3600, what: 'It sits in the middle and carries the minute hand on the other side.' },
  { id: 'third', name: 'The third wheel', parts: ['third'], fact: '75 teeth, one turn in 7½ minutes', turn: 1 / 450, what: 'It carries no hand. It only passes the turn along and makes it eight times faster.' },
  { id: 'fourth', name: 'The fourth wheel', parts: ['fourth'], fact: '96 teeth, one turn a minute', turn: 1 / 60, what: 'The small seconds hand rides on the end of this one.' },
  { id: 'escape', name: 'The escape wheel', parts: ['escape'], fact: '15 teeth, one turn in 5 seconds', turn: 1 / 5, what: 'Without it the spring would empty in a second. It lets the power go one tooth at a time, and that is the tick you hear.' },
  { id: 'lever', name: 'The lever', parts: ['lever', 'stones', 'palletbridge', 'jewelpallet'], fact: 'Two ruby stones, rocks six times a second', what: 'It catches a tooth, lets it go and catches the next. Each time it gives the balance a small push.' },
  { id: 'bridges', name: 'The bridges', parts: ['barrelbridge', 'trainbridge', 'jewels', 'screws'], fact: 'Six blue screws, never move', what: 'They hold the top end of every wheel. The stripes are cut by hand, and they catch dust before it reaches the wheels.' },
  { id: 'balance', name: 'The balance', parts: ['balance', 'weights', 'roller', 'hairspring', 'cockfoot', 'cock', 'jewelcock', 'shock', 'screwscock'], fact: 'Twelve gold weights, swings six times a second', what: 'The heart. A wheel on a blue spring that takes the same time to swing however far it goes. Everything else follows it.' },
  { id: 'winding', name: 'The winding wheels', parts: ['ratchet', 'crownwheel', 'screwswind'], fact: '28 and 56 teeth, turn only when you wind', what: 'You turn the crown, these two carry the turn to the barrel, and a click stops it running back. That is everything. It goes.' }
];
