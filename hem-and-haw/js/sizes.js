import { $$, store } from './core.js';
import { tape } from './tape.js';
$$('.tape-box').forEach(tape);
const mark = () => { const s = store.get('size', {}).size; $$('[data-size]').forEach(r => r.classList.toggle('mine', r.dataset.size === s)); }; addEventListener('size', mark); mark();
