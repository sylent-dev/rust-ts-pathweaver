// The sample build (6a, the owner, 2026-12-02): a .build file of Pathweaver that holds every part of the format
// (several stages and a respec, skills and their supports, every slot of both weapon sets, notes), downloaded from
// the first visit, to try the website without a build of one's own, or to see what a whole file holds.
// Three places for its link, on the control « Sample link » (css/home-drop.css, .home-sample):
// - L1, beside Paste JSON, a link of the same kind, a dot between them;
// - L2, a line of its own under Paste JSON, its question in the weak grey and its link in the accent;
// - L3, a link that opens the sample in the viewer as a dropped file would, the icon of its download beside it.
// The file is named `pathweaver-sample.build` once downloaded.

const SAMPLE_TEXT = {
  download: "Download a sample build",
  question: "No .build file at hand?",
  downloadShort: "Download a sample",
  open: "Open a sample build",
  downloadTitle: "Download the sample build",
};

const sampleLinks = variant => {
  const paste = dropLink("Paste JSON");
  if (variant === "line") {
    return `<div class="home-sample is-line">${paste}
      <p class="home-sample-line">${SAMPLE_TEXT.question} ${dropLink(SAMPLE_TEXT.downloadShort).replace('role="button"', 'download="pathweaver-sample.build"')}</p></div>`;
  }
  if (variant === "open") {
    return `<div class="home-sample">${paste}<span class="home-sample-dot" aria-hidden="true">·</span>
      ${dropLink(SAMPLE_TEXT.open)}<a class="home-sample-download" href="#" download="pathweaver-sample.build" title="${SAMPLE_TEXT.downloadTitle}" aria-label="${SAMPLE_TEXT.downloadTitle}">${icon(16, ICONS.download)}</a></div>`;
  }
  return `<div class="home-sample">${paste}<span class="home-sample-dot" aria-hidden="true">·</span>
    ${dropLink(SAMPLE_TEXT.download).replace('role="button"', 'download="pathweaver-sample.build"')}</div>`;
};

addSection(() => ["6a · A sample build to download from the first visit: choose its link with « Sample link »", [
  ["The first visit in a window of 900 px, its foot under it", withFoot(homeWidth(), dropHome({ foot: true, link: sampleLinks(chosen.sampleLink) }), { bleed: true })],
  ["A file over the page: the links stay under the zone", dropHome({ drag: true, link: sampleLinks(chosen.sampleLink) })],
]]);
