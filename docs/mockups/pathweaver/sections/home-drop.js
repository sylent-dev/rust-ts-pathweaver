// The first visit (2l, css/home-drop.css, js/grid-fluid.js; the owner's E1b, 2026-11-18): the
// page holds a zone made to drop the files on, « Add your first build » in it, Paste JSON in a link
// under it, the mark of the brand in a watermark behind, the sources at the foot. Files dropped
// anywhere on the page still open.
// Beside Paste JSON, a dot between them, « Open a sample build » (6a, the owner, 2026-12-02, L3 of three, without the
// icon of its download): it opens the sample build of Pathweaver, a file that holds every part of the format, as a
// file dropped; a link of its own beside it, a line under Paste JSON, and the icon of its download set aside (the
// owner: to try the website at once; the file stays at /sample.build, and the page of a build downloads it, step 7).

// What the zone holds: at rest, its call; while a file is over the page, « Let go ». A variant may
// give its own (`zone`, and `state`, a class of the zone: an error), and the link under it
// (`link`). The zone is a block that acts as a button; a variant may make it a field (`field`).
const dropZoneCall = drag => `${dropMark(56)}
  <strong>${drag ? "Let go to open it" : "Add your first build"}</strong>
  <span>${drag ? "1 file over the page" : "Drop a .build file here, or click to choose it"}</span>`;

// With the foot of the site under it (`foot`, 4bis2): the line of sources gone; « Your builds stay in this browser »
// gone from under the link too (the owner, 2026-12-01, 4bis6: the FAQ and the legal notice say it), the page taking
// the height its foot leaves it in the window.
const dropLinks = () => `<div class="home-sample">${dropLink("Paste JSON")}<span class="home-sample-dot" aria-hidden="true">·</span>${dropLink("Open a sample build")}</div>`;
const dropHome = ({ drag = false, zone = dropZoneCall(drag), state = "", field = false, link = dropLinks(), local = HOME_TEXT.local, foot = false } = {}) => homeWindow("drop", `
  <div class="home-drop-mark">${logoMark(620)}</div>
  <div class="home-drop-top">${homeBrand(26)}${homeLinks()}</div>
  <div class="home-drop-main">
    ${homeTitle()}
    <div class="home-drop-stage">
      <div class="home-drop-zone ${state}" ${field ? "" : 'role="button" tabindex="0"'}>${zone}</div>
      ${homeNotes()}
    </div>
    ${link}
  </div>
  ${foot ? "" : `<div class="home-drop-sources">From ${SOURCES.join(" · ")} · ${local}</div>`}`, { band: false, fill: foot })
  .replace('home-drop"', `home-drop${drag ? ' is-drag" data-held="' : ""}" data-home-fluid`);

addSection(() => ["Home · the first visit: move the pointer over the graph paper",
  [["At rest: hover the zone, drag any file over the window", dropHome()],
   ["A file over the page: the zone lights up", dropHome({ drag: true })]]]);
