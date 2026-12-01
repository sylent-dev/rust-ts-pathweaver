// Icons as SVG lines in the colour of the text: text symbols (◀, ⚠, ×) render small and off-center.
const icon = (size, body, extra = "") => `<svg class="app-icon" width="${size}" height="${size}" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ${extra}>${body}</svg>`;
const ICONS = {
  previous: '<path d="M11 2.5 4.5 8l6.5 5.5z" fill="currentColor"/>',
  next: '<path d="M5 2.5 11.5 8 5 13.5z" fill="currentColor"/>',
  close: '<path d="M4.5 4.5l7 7M11.5 4.5l-7 7"/>',
  plus: '<path d="M8 3v10M3 8h10"/>',
  // The + that adds a build (the band of the builds), its ends cut flat like the icon of the drop
  // zone it leads to (sections/home-drop.js); the + of the zoom keeps the round ends of its -.
  add: '<path d="M8 3v10M3 8h10" stroke-linecap="butt"/>',
  minus: '<path d="M3 8h10"/>',
  down: '<path d="M4.5 6.5 8 10l3.5-3.5"/>',
  warning: '<path d="M8 2.2 14.3 13.5H1.7z"/><path d="M8 6.5v3.2M8 11.6v.1"/>',
  link: '<path d="M6.8 9.2a3 3 0 0 0 4.2 0l2-2a3 3 0 0 0-4.2-4.2l-.9.9"/><path d="M9.2 6.8a3 3 0 0 0-4.2 0l-2 2a3 3 0 0 0 4.2 4.2l.9-.9"/>',
  download: '<path d="M8 2.5v8M4.8 7.5 8 10.7l3.2-3.2M3 13.5h10"/>',
  // The bin of a row of the library (2l2), which asks once, in the row; its lid apart, so that it
  // can open on hover (css/library.css); its body empty, its outline alone, without the two lines
  // in it (the owner, 2026-11-18, after a filled one).
  bin: '<g class="bin-lid"><path d="M2.5 4.5h11M6 4.5V2.8h4v1.7"/></g><path d="M4 4.5l.8 8.7h6.4l.8-8.7"/>',
  arrow: '<path d="M2.5 8h11M9 3.5 13.5 8 9 12.5"/>',
  // Copy a folder of the game (the FAQ, 4bis3: the owner, 2026-12-01, an icon rather than « Copy »): a sheet over
  // another.
  copy: '<rect x="5.5" y="5.5" width="8" height="8" rx="1.2"/><path d="M10.5 5.5V3.7a1.2 1.2 0 0 0-1.2-1.2H3.7a1.2 1.2 0 0 0-1.2 1.2v5.6a1.2 1.2 0 0 0 1.2 1.2h1.8"/>',
};
