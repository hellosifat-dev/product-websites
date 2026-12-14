// A page with nothing on it, and a person with not much on either.
import { $, who, reduced } from './core.js';
import { solo } from './bits.js';
const S = solo($('.nowt canvas'), { who: who(), wears: {}, fill: 1.7, foot: 0.24 });
if (S) { S.a.strike('bare').smile('oh').snap(); if (!reduced) setTimeout(() => S.a.strike('shrug').smile('worry'), 2600); }
