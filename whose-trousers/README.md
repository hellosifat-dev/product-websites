# Whose Trousers

A clothes shop with a cast. Six neighbours in one Glasgow close share a wardrobe, so every piece in the shop can be taken off one person and put on another.

**Live:** https://whose-trousers.sifat.codes/

![Whose Trousers](preview.jpg)

## What is in it

- **The stage** (`index.html`): turn it to choose a person, and the whole page takes their colour. Take the outfit apart and each piece floats off with its price on it.
- **Further down the page**: sort out six people wearing each other’s trousers, spin a washing machine and pull something out, walk down the street through five outfits, then find the light cord.
- **All the clothes** (`shop.html`): thirty pieces on kitchen pulleys that swing as you scroll. Sort by owner or by price.
- **Try it on somebody** (`piece.html`): any piece on any of the six, in three colours, with a size finder.
- **Mix a look** (`mix.html`): change one layer at a time, send the look as a link, or keep it as a picture.
- **The house** (`house.html`): the tenement with its front wall off. Knock on a door.
- **Your bag** (`bag.html`): a neighbour wears whatever is in it while you fill in the form.

## How it is made

Static HTML, CSS and JavaScript. No build step, no framework. [three.js](https://threejs.org) is in `vendor/`. There are no model files: the people and the clothes are cut by code.

| File | Job |
| --- | --- |
| `js/data.js` | The six people and the thirty pieces, with how each one is cut and printed |
| `js/cut.js` | The tailor. Turns a body and a pattern into geometry, so a coat fits whoever puts it on |
| `js/print.js` | Draws every fabric on a canvas |
| `js/person.js` | Two-tone shading, ink outlines, joints that reach for a target, faces, and clothes that come off |
| `js/stage.js` | One renderer for the page, copied into each scene. Only scenes on screen are drawn |
| `js/home.js` | The five scenes on the home page |
| `js/core.js` | Page colour, menu, bag, look links, forms |

With reduced motion turned on, nothing moves by itself and everything still works. Without WebGL, the pages show still pictures.

Add `?reel` to the home page to watch it play by itself.

## Run it

```
npx serve .
```

Any static server works. Opening the files directly does not, because the scripts are modules.

## Licence

MIT. The shop, its people and their trousers are made up. Fonts: Londrina Solid and Karla, both SIL Open Font License.

Made by [Sifat Ahmed](https://sifat.codes/).

Textures from [Poly Haven](https://polyhaven.com) (CC0): cotton jersey, wool bouclé, rough linen and brown leather for the weave of the clothes; oak veneer for the floorboards; concrete for the stone; asphalt for the road. Style photos on the home page from [Unsplash](https://unsplash.com) (Unsplash License), by Matas Katinas, Jamie Fenn, Daniel Adesina and Praise Judah. They show how people wear this sort of thing; they are not the shop's clothes, and the people in them do not endorse it.
