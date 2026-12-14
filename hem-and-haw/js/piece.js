// One piece under the lamp.
import { $, params, esc } from './core.js';
import { PIECES, piece, eur } from './data.js';
import { sizeOptions } from './bag.js';
import { lampOn } from './rake.js';
const p = piece(params.get('id')) || piece('raincoat'), l = p.look, i = PIECES.indexOf(p), next = PIECES[(i + 1) % PIECES.length]; document.title = p.name + ' | Hem & Haw';
const one = $('.one'); one.style.setProperty('--paper', l.paper); one.style.setProperty('--ink', l.ink); $('.lamp-spot').innerHTML = `<img src="img/${p.id}.webp" alt="${esc(p.name)}">`;
$('.one-text').innerHTML = `<h1>${p.name}</h1><p class="price">${eur(p.price)}</p><p class="lead">${p.note}</p><dl><div><dt>Cloth</dt><dd>${p.cloth}</dd></div><div><dt>On page</dt><dd><a href="look-${l.id}.html">${l.page + 1}, ${l.title}</a></dd></div><div><dt>Returns</dt><dd>Thirty days, free</dd></div></dl><div class="size-row" data-piece><label>Size<select>${sizeOptions(p)}</select></label><button class="btn btn-big" type="button" data-add="${p.id}">Put in bag</button></div><p><a class="link" href="sizes.html">Find my size with the tape</a></p>`;
$('.with').innerHTML = `<h2>It was lying next to</h2><ul>${l.pieces.filter(x => x !== p && x.id !== p.id).map(x => `<li><a href="piece.html?id=${x.id}"><img src="img/${x.id}.webp" alt="" loading="lazy"><b>${x.name}</b><span>${eur(x.price)}</span></a></li>`).join('')}</ul><p><a class="btn" href="piece.html?id=${next.id}">Next piece: ${next.name}</a></p>`;
lampOn($('.lamp'), p.id);
