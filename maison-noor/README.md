# Maison Noor

Four eaux de parfum from Old Dhaka, each with its own colour world and a glass bottle you can move through.

**Live:** https://maison-noor.sifat.codes/

![Maison Noor website preview](preview.jpg)

## About
- A website for a fictional perfume and attar house in Dhaka: a product slider for four fragrances (Gulab, Oud Raat, Beli, Kesar), each with a saturated colour field, a giant word behind the bottle and its own procedural pieces (rose petals and dew, oud chips and smoke, jasmine and leaves, saffron threads and amber resin) flying at several depths, some in front of the bottle.
- The bottle is built in three.js: thick transmissive glass with dispersion, the juice inside, a faceted brass dome cap and a label drawn on a canvas. Changing fragrance spins the bottle, spreads the new colour from behind it like ink and swaps every piece. The pieces move away from the cursor.
- Scroll is the timeline: the hero, the house story, the notes pyramid and the scent quiz each pin while the camera, bottle and pieces regroup (a halo, three orbiting rings for top, heart and base notes, a vortex). The whole site recolours with the active fragrance.
- Working tools: a four-question scent quiz, a gift-card builder with a live preview, a bag drawer saved in localStorage with a validated demo checkout that never sends data, review filters and a product page per fragrance (`scent.html?id=gulab`) with sizes, quantity and full notes. `?reel` plays an unattended demo for screen recording.
- Responsive and accessible: skip link, keyboard and swipe control for the slider, a tablist for notes, labelled forms with inline errors, a reduced-motion mode with still frames and a designed fallback without WebGL.

## Use it
Free to use under the MIT license: take the code for your own project.

    npx serve .

Open http://localhost:3000. It has no build step; three.js is bundled in `vendor/`.

All demos: https://sifat.codes/#websites · Instagram: [@sifat.ahmed_](https://www.instagram.com/sifat.ahmed_/) · hello@sifat.email

Built by [Sifat Ahmed](https://sifat.codes), full-stack developer.
