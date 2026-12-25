# Thole

A website for a fictional watchmaker in Dundee whose hand-wound watch really runs down. Hold the crown to wind it: it shows your real time, keeps going for 52 hours after you close the tab, and stops if you forget it.

**Live:** https://thole.sifat.codes/

![Thole website preview](preview.jpg)

## About

- A three.js watch built part by part: case, dial, hands, seven wheels, escapement, balance and hairspring, all turning at their real ratios. It comes apart as you scroll, goes back together, and its hands glow when the lamp goes out.
- The headline gets heavier as you wind and thinner as the spring runs down. The spring is kept in your browser, and a calendar reminder tells you when to wind again.
- "Make yours" with five dials, hands, leather straps, two cases and your own words cut into the back, plus a link that opens the same watch for someone else.
- A movement you put together one piece at a time, the watch at its true size on your screen (set with a bank card), and a tool that works out how many seconds a day your own watch gains or loses.
- Works by keyboard, with reduced motion and without WebGL. Add `?reel` to the home page to start with an empty spring. Forms are checked on the page and never send anything. The watchmaker and its people are invented.

## Use it

MIT licensed, so you can use it for your own projects. Run it locally with `npx serve .` and open http://localhost:3000. It has no build step; three.js is bundled in `vendor/`.

All demos: https://sifat.codes/#websites · Instagram: [@sifat.ahmed_](https://www.instagram.com/sifat.ahmed_/) · hello@sifat.email

Built by [Sifat Ahmed](https://sifat.codes), full-stack developer.
