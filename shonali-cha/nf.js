// 404: shared header, cart and menu only.
import { boot } from './common.js';
boot({ solidAfter: () => scrollY > 40 });
