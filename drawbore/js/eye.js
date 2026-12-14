// A camera that never jumps: say where it should look from and it walks there.
import { damp } from './world.js';
import { reduced, $ } from './core.js';
const K = ['az', 'el', 'w', 'h', 'x', 'y', 'fw', 'fh'];
export class Eye {
  constructor(W, first) { this.W = W; this.s = W.shot; this.pin = new Pin(); if (first.pin) first.y = this.pin.at(first.pin); Object.assign(this.s, { ...first, t: this.s.t.copy(first.t) }); this.hour = first.hour ?? 11; W.hour(this.hour); }
  tick(dt, w, k = 5) { let b = false; const s = this.s, q = reduced ? 1e3 : k; if (w.pin) { b = this.pin.y(w.pin, s, dt) || b; w.y = undefined; } else this.pin.el = null; for (const n of K) { if (w[n] === undefined) continue; const v = damp(s[n], w[n], q, dt); if (Math.abs(v - w[n]) > .0008 * Math.max(1, Math.abs(w[n]))) { b = true; s[n] = v; } else s[n] = w[n]; } if (s.t.distanceTo(w.t) > .0015) { s.t.lerp(w.t, 1 - Math.exp(-q * dt)); b = true; } else s.t.copy(w.t); if (w.hour !== undefined && w.hour !== this.hour) { const h = damp(this.hour, w.hour, reduced ? 1e3 : 7, dt); this.hour = Math.abs(h - w.hour) < .01 ? w.hour : h; this.W.hour(this.hour); b = true; } if (w.tint && w.tint !== this.tint) { this.tint = w.tint; document.documentElement.style.setProperty('--s', w.tint); this.W.tint(w.tint); } return b; }
}
/** Ties the piece to a spot on the page, so it scrolls away with the words it belongs to. */
export class Pin {
  at(el) { const r = el.getBoundingClientRect(); return 1 - (r.top + r.height / 2) / innerHeight * 2; }
  y(el, s, dt) { const t = this.at(el); if (el !== this.el) { this.el = el; this.off = s.y - t; } this.off = damp(this.off, 0, reduced ? 1e3 : 5, dt); if (Math.abs(this.off) < .002) this.off = 0; s.y = t + this.off; return this.off !== 0; }
}
/** Which of the sections is in the middle of the screen, and how far through it we are. */
export function where(list) { const y = scrollY + innerHeight * .5; let i = 0; list.forEach((e, n) => { if (e.offsetTop <= y) i = n; }); const e = list[i], h = e.offsetHeight - innerHeight; return [i, Math.max(0, Math.min(1, h > 40 ? (scrollY - e.offsetTop) / h : (y - e.offsetTop) / e.offsetHeight))]; }
export const phone = matchMedia('(max-width: 900px)');
export const say = (id, t) => { const e = $(id); if (e && e.textContent !== t) e.textContent = t; };
