// Entry point for every page. Shared UI first, then the page's own module; the 3D stage loads on demand.
import { initCart } from './cart.js';
import { initNav, initReveals, initMagnets, initCounters, isReel } from './ui.js';

const page = document.body.dataset.page;
if (isReel) document.documentElement.classList.add('reel');

initNav();
initCart();

// The nav turns solid once the full-bleed stage has scrolled away.
const nav = document.getElementById('top-nav'), track = document.querySelector('.stage-track, .pstage, .lost');
const navState = () => {
  const end = track ? track.getBoundingClientRect().bottom : 0;
  nav.classList.toggle('solid', end < 70);
};
addEventListener('scroll', navState, { passive: true });
navState();

const stageMod = () => import('./stage.js').then(m => m.createStage);

if (page === 'home') {
  const h = await import('./home.js');
  h.initMenu(); h.initBuilder(); h.initPlans(); h.initDelivery(); h.initReviews(); h.initFaq(); h.initContact();
  initReveals(); initMagnets(); initCounters();
  h.initHero(await stageMod());
} else if (page === 'drink') {
  const d = await import('./drink-page.js');
  initReveals(); initMagnets(); initCounters();
  d.initDrink(await stageMod());
} else if (page === 'lost') {
  const d = await import('./drink-page.js');
  initMagnets();
  d.initLost(await stageMod());
}
