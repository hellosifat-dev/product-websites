# Ostler

A demo website for a fictional workshop in Leeds that builds steel bicycles by hand. Six pages, no build step.

Live: https://ostler.sifat.codes/

![The home page](preview.jpg)

## The idea

Everything happens in front of one roller shutter. It lifts when you arrive, it is the menu and the page change, and at the end of the home page it lifts again at dawn so the bicycle can ride out. The bicycle is one parametric model, written in code, and every page uses it.

## What you can do

- **Home**: walk round the bicycle, take it apart, hold a torch to a joint until the brass runs, paint it and watch the room follow, push the pedal and change gear, switch between four ways of riding, then follow it out.
- **Build yours**: a live 3D builder with frame, size, colours, bars, gears, tyres, bags and your name on the seat tube. Price, weight and waiting time update as you go, and the whole build fits in a link.
- **Four bicycles**: four bicycles hung by their front wheels. Push them.
- **Find your size**: four measurements drive a rider who pedals in your proportions and give a frame size, saddle height and reach.
- **The workshop**: eight hanging tubes that ring, the five jobs, this week's bench, and a form to book a visit.
- **404**: a flat tyre with a pump.

Add `?reel` to the home or build page for a hands-free tour.

## How it is built

- Plain HTML, CSS and JavaScript modules. [three.js](https://threejs.org) is in `vendor/`.
- `js/bike.js` makes the bicycle: frame geometry per size, brazed sleeves, 32 laced spokes a wheel, and a chain that follows its own sprockets.
- `js/data.js` holds prices, paints, sizes, the fitting sums and the link format.
- `js/room.js` is the light, the floor and the shutter. `js/home.js` is the story on the home page.
- `js/dawn.js` is the road at the end: sky, fells, trees, a dry stone wall and telephone wires, in layers that move at their real distances.
- `tex/` holds the surfaces and the landscape. They are all made by code, by the pages in `tools/`. No photographs are used.
- Drawing stops when nothing moves, off screen and in hidden tabs, and resolution drops on slow machines. Without WebGL the pages show still pictures. With reduced motion, nothing moves by itself.

## Run it

Serve the folder with any static server, for example `npx serve`.

## Licence

MIT, see [LICENSE](LICENSE). Fonts: Grenze Gotisch and Alegreya Sans, from Google Fonts. Ostler, its people and its prices are made up.

Website by [Sifat Ahmed](https://sifat.codes/)
