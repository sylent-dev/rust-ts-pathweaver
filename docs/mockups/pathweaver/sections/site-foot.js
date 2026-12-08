// The foot of the site (4bis2): the whole foot under the first visit and the pages of text, after the foot of Exile
// Market; the width with « Home width ». No foot under the page of a build nor, since 8 bis, under the library, which
// take the status bar (the owner, 2026-12-08: no double).

addSection(() => ["4 bis · The foot of the first visit (and of the pages of text)", [
  ["The first visit in a window of 900 px: the foot at the bottom of the window, the paper running on over it (4bis6)", withFoot(homeWidth(), dropHome({ foot: true }), { bleed: true })],
]]);
