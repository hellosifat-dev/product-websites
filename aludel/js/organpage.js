// The full-size organ, the recipe it writes, and the order form.
import { $, initForm, esc } from './core.js';
import { note, NOTES, MAX_DROPS } from './data.js';
import { open, play } from './show.js';
import { initOrgan } from './organ.js';

const el = $('.organ'), list = $('.r-list'), sum = $('.r-sum'), title = $('#mk-title'); let typed = false; title.addEventListener('input', () => { typed = true; });
el.addEventListener('mix', e => {
  const { drops, name, price, n } = e.detail, c = NOTES.map(q => [q, drops.filter(d => d === q.id).length]).filter(q => q[1]).sort((a, b) => b[1] - a[1]);
  list.innerHTML = c.map(([q, k]) => `<li><b>${k}</b><span>${esc(q.name)} <small>${esc(q.say)}</small></span><i style="width:${Math.max(6, k / MAX_DROPS * 100)}%;background:${q.col}"></i></li>`).join('') || '<li><b>0</b><span>Nothing yet. Go up and tip a vial.</span></li>';
  sum.textContent = n ? `${n} drops, €${price} for 50 ml, ready in six weeks.` : ''; if (!typed) title.value = n ? name : '';
});
const ok = await open(2), organ = initOrgan(el); if (ok) play();
const form = $('#make-form'); initForm(form, d => {
  if (organ.drops.length < 6) { let p = $('.err.few', form); if (!p) { p = document.createElement('p'); p.className = 'err few'; p.setAttribute('role', 'alert'); $('.btn', form).before(p); } p.textContent = `That is ${organ.drops.length} drops. Put in at least six and send it again.`; return; }
  form.classList.add('sent'); form.innerHTML = `<h2 tabindex="-1">${esc(d.get('title'))} is on the bench</h2><p>Thank you, ${esc(d.get('name'))}. Teodora has your ${organ.drops.length} drops. She will write to ${esc(d.get('email'))} when it clears, in about six weeks.</p><p>This is a demonstration site, so nothing was sent and nobody is mixing anything.</p><a class="btn" href="samples.html">Put a vial of it in my tin</a>`; $('h2', form).focus();
});
