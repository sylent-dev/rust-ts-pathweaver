// 8 bis · The donations (the owner, 2026-12-08; js/donations.js): the line of the pages of the site, above everything;
// in the viewer and the library, a status bar at their bottom, the version of the game on its left, Discord and
// Support on its right.

addSection(() => ["8 bis · The donations: « Pathweaver is free. » on the pages of the site, a status bar in the viewer and the library", [
  ["The viewer: the status bar at its bottom (1,440 × 1,000)", donationWindow(1440, 1000)],
  ["The first visit: the line above everything, the brand and the links floating under it", withFreeLine(dropHome({ foot: true }))],
  ["The library: the status bar at its bottom, without the foot of the site", libraryHome({ builds: LIBRARY.slice(0, 5) })],
  ["The FAQ: the line over the page of text", withFreeLine(textWindow(true, faqArticle()))],
]]);
