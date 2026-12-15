# Bhari

Heavy cotton hoodies and jackets from a rooftop in Old Dhaka

**Live:** https://bhari.sifat.codes/

![Bhari website preview](preview.jpg)

## About
- The home page is one long rooftop wall in three.js. Clothes hang from a washing line; you push them along it, turn one round, weigh it against iron weights, print your own words on its back, put it through a storm and end under a bulb you can switch off.
- The clothes are cut from flat patterns, sewn and hung on a hanger by a cloth simulation (`node tools/tailor.mjs`), so every fold comes from gravity. The result is stored in `cloth/`. In the browser a second, small simulation makes them swing, and the shader adds knit, ribs, seams, stitches, dye and print.
- `js/things.js` is what the wall has collected: vents, meters and their wires, an air conditioner, pots, torn bills, the palm shadow and a house crow. The plaster itself is a shader in `js/roof.js`, and no two stretches of it are the same.
- Seven pages: home, shop with filters and a size finder, product, print studio with a shareable link, the building (a story you scroll down floor by floor), bag and checkout, and a 404.
- Tools: live 3D product with dyes and sizes, print studio with price breaks, size finder, bag saved on the device, delivery by area, rooftop visit booking. Forms are validated and answer on the page; nothing is sent.
- Designed for phones too, with keyboard controls, reduced motion and a version for browsers without WebGL. Add `?reel` to the address for a hands-free tour.

## Style photos

The shop cards and product pages show a few style photos of other people in heavy hoodies and a rain shell, from [Unsplash](https://unsplash.com/license) (Unsplash License). They are not Bhari garments and are labelled as style photos. They are in `img/worn/`.
Michael Moloney, Sebastian Pociecha, Max Titov, @swltni, Conor Samuel and Egor Litvinov: thank you.

## Use it
Free to use under the MIT license: take the code for your own project.

    npx serve .

Open http://localhost:3000. It has no build step; three.js is bundled in `vendor/`.

All demos: https://sifat.codes/#websites · Instagram: [@sifat.ahmed_](https://www.instagram.com/sifat.ahmed_/) · hello@sifat.email

Built by [Sifat Ahmed](https://sifat.codes), full-stack developer.
