// Demo checkout: validates everything, sends nothing, clears the cart on success.
import { boot, readCart, cartTotals, clearCart, openCart, check, liveClear, EMAIL, esc, money } from './common.js';

const $ = s => document.querySelector(s);
boot({ solidAfter: () => scrollY > 40 });
const form = $('#co-form');
const EXPRESS = 180;
const F = form.elements;

function totals() {
  const c = readCart(), t = cartTotals(c);
  const express = F.ship.value === 'express';
  const ship = t.sub === 0 ? 0 : express ? EXPRESS : t.ship;
  return { c, sub: t.sub, ship, total: t.sub + ship, count: t.count };
}
function render() {
  const t = totals();
  $('#co-items').innerHTML = t.c.length
    ? t.c.map(i => `<li><span>${esc(i.name)} · ${esc(i.size)} × ${i.qty}</span><span>${money(i.price * i.qty)}</span></li>`).join('')
    : '<li><span>Your cart is empty.</span><a href="index.html#blends">Browse blends</a></li>';
  $('#co-totals').innerHTML = `<li><span>Subtotal</span><span>${money(t.sub)}</span></li>
    <li><span>Delivery</span><span>${t.sub === 0 ? '-' : t.ship ? money(t.ship) : 'Free'}</span></li>
    <li><strong>Total</strong><strong>${money(t.total)}</strong></li>`;
  $('#ship-std').textContent = t.sub >= 1500 ? 'Free' : '৳80';
}
render();
form.addEventListener('change', render);
addEventListener('storage', render);
document.addEventListener('click', e => { if (e.target.closest('.cart-item button, .cart-close')) setTimeout(render, 0); });
$('#edit-cart').addEventListener('click', openCart);
liveClear(form);

const PHONE = /^(\+?88)?01[3-9]\d{8}$/;
form.addEventListener('submit', e => {
  e.preventDefault();
  const results = [
    check(F.name, [[v => v.length >= 2, 'Please enter your full name.'], [v => v.length <= 60, 'That name is too long for the label.']]),
    check(F.email, [[v => v.length > 0, 'We need an email for the receipt.'], [v => EMAIL.test(v), 'That email does not look right.']]),
    check(F.phone, [[v => v.length > 0, 'The rider needs a mobile number.'], [v => PHONE.test(v.replace(/[\s-]/g, '')), 'Use a Bangladeshi mobile number, like 01712 345678.']]),
    check(F.city, [[v => v.length > 0, 'Choose a city.']]),
    check(F.address, [[v => v.length >= 6, 'Please add a street address with a house or road number.']]),
    check(F.postcode, [[v => /^\d{4}$/.test(v), 'Postcodes in Bangladesh have 4 digits.']])
  ];
  const t = totals();
  $('#co-err').textContent = '';
  if (!t.c.length) { $('#co-empty').textContent = 'Your cart is empty. Add a blend before placing an order.'; return; }
  $('#co-empty').textContent = '';
  if (results.includes(false)) {
    $('#co-err').textContent = 'Please fix the highlighted fields.';
    form.querySelector('[aria-invalid="true"]')?.focus();
    return;
  }
  const no = 'SC-' + String(Date.now()).slice(-6);
  const first = F.name.value.trim().split(' ')[0];
  $('#done-text').textContent = `${first}, order ${no} for ${money(t.total)} (${t.count} item${t.count > 1 ? 's' : ''}) is noted. Pay ${F.pay.value === 'cod' ? 'the rider on delivery' : 'at the Srimangal tea house'}. This was a demo, so nothing was sent anywhere.`;
  form.hidden = true;
  const done = $('#done'); done.hidden = false; done.focus();
  clearCart(); render();
});
