# Sonora

A launch and shop site for Sonora One, fictional repairable wireless headphones, with a 3D configurator you can take apart.

**Live:** https://sonora-audio.sifat.codes/

![Sonora website preview](preview.jpg)

## About
- The home page is a product film you scroll: the headphones float in the middle of a full-bleed world tinted to the chosen finish, with a giant word behind them, sound rings, wave ribbons at three depths and a field of foam, felt and washers that regroups as you go.
- Eight chapters on one timeline: the reveal and spin, active noise control, a fly-through the knit into the driver and out into the exploded view (with labels placed from 3D coordinates), a cushion close-up, a 60-hour battery gauge, a turning carousel of five finishes that recolours the world, the lineup (whose models morph into the product pages with View Transitions) and the reservation form.
- Every model is built procedurally in three.js (swept headband, lathe ear cups, torus cushions, knit grille texture, earbuds with a charging case). Lit like a product shot: key, rim and fill lights, clearcoat shells, sheen cushions, contact shadows, subtle bloom and grain.
- Shop pages: a product page per model (`product.html?id=one|air|buds`) with colour, cushion or tip, engraving preview and live price; a compare table for 2 or 3 models with the selection kept in the URL; a cart drawer saved in localStorage; a demo checkout with validated delivery fields and an inline order confirmation; a support page with an accessible accordion, spare parts and warranty registration.
- All products, prices and specs come from one data module, `data/products.js`. No payment fields and nothing is sent anywhere.
- Responsive from 360px to 1920px, keyboard and screen-reader friendly. With reduced motion the chapters become plain sections over still frames, and without WebGL the page falls back to drawings.

## Use it
Free to use under the MIT license: take the code for your own project.

    npx serve .

Open http://localhost:3000. It has no build step; three.js is bundled in `vendor/`.

All demos: https://sifat.codes/#websites · Instagram: [@sifat.ahmed_](https://www.instagram.com/sifat.ahmed_/) · hello@sifat.email

Built by [Sifat Ahmed](https://sifat.codes), full-stack developer.
