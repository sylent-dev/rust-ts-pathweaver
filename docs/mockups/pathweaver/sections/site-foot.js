// The foot of the site (4bis2): the whole foot under the two home pages, the first visit and the library, after the
// foot of Exile Market, tried with the panel « Foot » (a temperature, 7 to 10, then each control alone); the width
// with « Home width ». The library comes with step 8, its foot with it. The thin line under the page of a build
// has its section just below, for after the whole foot (the owner, 2026-11-30).

addSection(() => ["4 bis · The thin line under the page of a build, for after the whole foot: try « Thin foot »", [
  ["The page of a build, scrolled to its foot: one thin line", withFoot(homeWidth(), buildWindow(homeWidth(), overview()), { thin: true })],
]]);

addSection(() => ["4 bis · The foot of the two home pages (and of the pages of text): try the panel « Foot », top right", [
  ["The first visit, scrolled to its foot: its paper running on over the foot, fading into the shade", withFoot(homeWidth(), dropHome({ foot: true }), { bleed: true })],
  ["The library of five builds, its foot under it (step 8)", withFoot(homeWidth(), libraryHome({ builds: LIBRARY.slice(0, 5) }))],
]]);
