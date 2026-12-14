// Everything the site knows. Change the drinks, the suspects and the shops here.
export const FLAVOURS = [
  { id: 'rumpus', name: 'Rhubarb Rumpus', lines: ['Rhubarb', 'Rumpus'], g: '#FF93B6', s: '#CF1B57', d: '#4E0A2E', f: '#FFE4EC', what: 'Rhubarb and ginger', says: 'Sharp, pink and first to start an argument.', who: ['rhubarb', 'ginger'], sugar: 3.9, kcal: 18, fuss: 5, sour: 4, warm: 4, green: 1, long: 'Forced rhubarb from a dark shed in Wakefield, pressed the day it is pulled. The ginger goes in last because nobody else will stand next to it.', good: 'Good with anything fried, and with bad news.' },
  { id: 'grumble', name: 'Gooseberry Grumble', lines: ['Gooseberry', 'Grumble'], g: '#B9DE52', s: '#2B7238', d: '#10361F', f: '#F2FADF', what: 'Gooseberry and elderflower', says: 'Complains for a second, then turns out lovely.', who: ['gooseberry', 'flower'], sugar: 4.2, kcal: 19, fuss: 3, sour: 5, warm: 0, green: 4, long: 'Hairy little gooseberries from Kent with elderflower picked before ten in the morning. After ten it smells of cats. We checked.', good: 'Good with fish and chips, and with your mother.' },
  { id: 'bother', name: 'Blackcurrant Bother', lines: ['Blackcurrant', 'Bother'], g: '#AC98FF', s: '#4A22B4', d: '#1D0F52', f: '#ECE6FF', what: 'Blackcurrant and bay leaf', says: 'Dark, grown up and slightly up to something.', who: ['currant', 'leaf'], sugar: 4.4, kcal: 20, fuss: 2, sour: 3, warm: 2, green: 2, long: 'Blackcurrants that ran away from a jam factory. The bay leaf calms them down and makes the whole can taste a little like a forest.', good: 'Good with cheese, and with a long book.' },
  { id: 'commotion', name: 'Cucumber Commotion', lines: ['Cucumber', 'Commotion'], g: '#74D3F2', s: '#0A6592', d: '#072F4A', f: '#E2F6FD', what: 'Cucumber, lime and sea salt', says: 'The quiet one. It is always the quiet one.', who: ['cucumber', 'lime'], sugar: 2.8, kcal: 13, fuss: 4, sour: 3, warm: 0, green: 5, long: 'Crooked cucumbers that supermarkets send back, with lime and a pinch of salt from the sea at the end of our road.', good: 'Good after a run, or instead of one.' }
];
export const flavour = id => FLAVOURS.find(f => f.id === id);

export const CAST = {
  rhubarb: { name: 'Rhubarb', does: 'Refuses', says: 'I do not get into cans.', plea: 'I was in a dark shed all winter. I saw nobody and nobody saw me.', from: 'A shed in Wakefield', role: 'Makes it sharp', r: 34 },
  ginger: { name: 'Ginger', does: 'Clings', says: 'Never let go of me.', plea: 'We hugged. It got warm. I would do it again.', from: 'A patient man in Kerala', role: 'Makes it warm', r: 30 },
  gooseberry: { name: 'Gooseberry', does: 'Bounces', says: 'Wheee. Sorry.', plea: 'I am round. Things happen when you are round.', from: 'Faversham, Kent', role: 'Makes your face fold', r: 27 },
  flower: { name: 'Elderflower', does: 'Drifts off', says: 'Is it Tuesday?', plea: 'I was nearby, then I was somewhere else. It was pretty there too.', from: 'The lane behind the works', role: 'Makes it smell like June', r: 28 },
  currant: { name: 'Blackcurrant', does: 'Runs away', says: 'You never saw me.', plea: 'No comment. Which way is the door?', from: 'Formerly of a jam factory', role: 'Makes it dark', r: 23 },
  leaf: { name: 'Bay leaf', does: 'Takes its time', says: 'In a minute.', plea: 'I was on my way down. I am still on my way down.', from: 'A hedge in Hythe', role: 'Makes it taste of woods', r: 29 },
  cucumber: { name: 'Cucumber', does: 'Rolls on', says: 'Cannot stop, sorry.', plea: 'It was downhill. Everything is downhill if you are a slice.', from: 'The crooked pile, Thanet', role: 'Makes it cool', r: 33 },
  lime: { name: 'Lime', does: 'Squirts', says: 'Mind your eyes.', plea: 'Someone squeezed me. What did they expect?', from: 'A boat from Veracruz', role: 'Makes it wake up', r: 29 },
  bubble: { name: 'Bubble', does: 'Goes up', says: 'Up. Up. Up.', plea: 'You cannot prove I was here. Pop.', from: 'Air, mostly', role: 'Makes all the trouble', r: 26 }
};

export const PACK = { six: 10.8, post: 3.5, free: 2 };

export const TOWNS = [
  { code: 'A1', town: 'Folkestone', shop: 'Us, through the hatch', at: 'The Old Ice House, The Stade', open: 'Every day, 10 to 5', f: 0 },
  { code: 'A2', town: 'London', shop: 'Bodkin and Daughter', at: '41 Lower Marsh, Waterloo', open: 'Monday to Saturday, 8 to 8', f: 2 },
  { code: 'A3', town: 'Bristol', shop: 'The Left Luggage Cafe', at: '3 Spike Island Wharf', open: 'Every day, 9 to 6', f: 3 },
  { code: 'B1', town: 'Margate', shop: 'Quiet Please Records', at: '18 Fort Hill', open: 'Wednesday to Sunday, 11 to 6', f: 1 },
  { code: 'B2', town: 'Manchester', shop: 'Umbrella Stand', at: '77 Tib Street', open: 'Every day, 10 to 10', f: 2 },
  { code: 'B3', town: 'Leeds', shop: 'Uncle Pickle', at: 'Unit 9, Kirkgate Market', open: 'Monday to Saturday, 9 to 5', f: 0 },
  { code: 'C1', town: 'Glasgow', shop: 'Wee Small Grocer', at: '212 Great Western Road', open: 'Every day, 8 to 10', f: 3 },
  { code: 'C2', town: 'Cardiff', shop: 'Parrot and Ladder', at: '6 Castle Arcade', open: 'Monday to Saturday, 10 to 6', f: 1 },
  { code: 'C3', town: 'Norwich', shop: 'Elbow Room', at: '29 St Benedicts Street', open: 'Tuesday to Sunday, 9 to 5', f: 0 }
];
