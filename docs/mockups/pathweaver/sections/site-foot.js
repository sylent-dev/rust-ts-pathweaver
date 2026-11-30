// The foot of the site under every page (4bis2): the page of a build and the first visit, each scrolled to its foot;
// the headings and the fluid tried with « Foot headings » and « Foot fluid », the width with « Home width ».

addSection(() => ["4 bis · The foot of the site, under every page: try « Foot headings » and « Foot fluid » at the top", [
  ["The page of a build, scrolled to its foot", withFoot(homeWidth(), buildWindow(homeWidth(), overview()))],
  ["The first visit, scrolled to its foot: « Your builds stay » under Paste JSON, the line of sources gone", withFoot(homeWidth(), dropHome({ foot: true }))],
]]);
