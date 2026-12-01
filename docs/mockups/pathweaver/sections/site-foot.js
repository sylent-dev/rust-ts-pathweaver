// The foot of the site (4bis2): the whole foot under the two home pages, the first visit and the library, after the
// foot of Exile Market; the width with « Home width ». The library comes with step 8, its foot with it. No foot under
// the page of a build.

addSection(() => ["4 bis · The foot of the two home pages (and of the pages of text)", [
  ["The first visit in a window of 900 px: the foot at the bottom of the window, the paper running on over it (4bis6)", withFoot(homeWidth(), dropHome({ foot: true }), { bleed: true })],
  ["The library of five builds, its paper running on over its foot too (step 8)", withFoot(homeWidth(), libraryHome({ builds: LIBRARY.slice(0, 5) }), { bleed: true })],
]]);
