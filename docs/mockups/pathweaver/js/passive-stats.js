// The stats of the passives (step 10, specs.md, Passive tree): the lines of the passives the build has taken at
// the level, the shared ones and those of the weapon set chosen, added up by the rule measured at 10a (the owner,
// 2026-12-12), on the passives of the mock-up (the tree of 0.5, so its lines differ a little from the website's).
// In a panel opened on demand from the bar of the tree, the lines changed at the level first and in the accent
// (10b, the owner, 2026-12-13, of a block always shown beside the tree of the Tree tab, and of the lines as taken or
// from A to Z, without a mark). Its styles are in css/passive-stats.css.

// A list, the icon of « Stats » in the bar of the tree.
ICONS.statsList = '<path d="M6 4h7.5M6 8h7.5M6 12h7.5"/><path d="M2.5 4h.01M2.5 8h.01M2.5 12h.01" stroke-width="2.2"/>';

const STAT_NUMBER = /\d+(?:\.\d+)?/g;
// A keyword in brackets as its words, as the cards show it: `[Critical|Critical Hit]` is « Critical Hit ».
const shownStat = text => text.replace(/\[(?:[^\]|]*\|)?([^\]]*)\]/g, "$1");
// The words of a stat written both ways, the first the side kept for the line once added up.
const STAT_OPPOSITES = [["increased", "reduced"], ["faster", "slower"]];
const wordAt = word => new RegExp(`\\b${word}\\b`);

// How a line adds up: `key` the lines it adds up with, `template` its text with each number as #, the numbers
// that add up (`added`: none for a line without a number or of « more » and « less », both of « # to # », else the
// first, the others in the key) and the sign they add with; `opposite` the words of the stat written both ways.
function statKey(text, place) {
  const numbers = (text.match(STAT_NUMBER) ?? []).map(Number);
  let template = text.replace(STAT_NUMBER, "#");
  if (numbers.length === 0) return { key: template, template, numbers, added: 0, sign: 1 };
  // « more » and « less » multiply: each line as it is written.
  if (/#% (more|less)\b/.test(template)) return { key: `${template}\u0000${place}`, template, numbers, added: 0, sign: 1 };
  let sign = 1, opposite;
  if (numbers.length === 1) {
    for (const [up, down] of STAT_OPPOSITES) {
      if (wordAt(down).test(template)) { template = template.replace(wordAt(down), up); sign = -1; }
      if (wordAt(up).test(template)) { opposite = [up, down]; break; }
    }
    if (!opposite && template.includes("-#")) { template = template.replace("-#", "+#"); sign = -1; }
    if (!opposite && template.includes("+#")) opposite = ["+#", "-#"];
  }
  const added = /# to #/.test(template) ? 2 : 1;
  const others = numbers.slice(added);
  return { key: others.length ? `${template}\u0000${others.join(",")}` : template, template, numbers, added, sign, opposite };
}

// The passives of a graph (the tree, or the ascendancy) taken at the level in the set chosen and the shared ones,
// each once, with the level it is taken from, by that level.
const passivesTakenAt = (graph, taken, level, set) => {
  const from = new Map();
  for (const [index, low, high, entrySet] of taken) {
    if ((entrySet === 0 || entrySet === set) && appliesAt([low, high], level)) from.set(index, Math.min(low, from.get(index) ?? low));
  }
  return [...from].map(([index, low]) => ({ graph, index, low }));
};

// A number added up, as the game writes it: 0.58, never 0.5800000001.
const statNumber = value => String(Math.round(value * 100) / 100);

// The text of a line added up, its numbers apart so that they can be marked; none when it adds up to zero.
function statLine(line) {
  if (line.added === 0) return line.template.split("#").flatMap((part, i) => i ? [{ number: statNumber(line.numbers[i - 1]) }, part] : [part]);
  const net = line.sums[0];
  if (line.opposite && net === 0) return null;
  let template = line.template;
  const sums = [...line.sums];
  if (net < 0 && line.opposite) {
    const [up, down] = line.opposite;
    template = up === "+#" ? template.replace("+#", "-#") : template.replace(wordAt(up), down);
    sums[0] = -net;
  }
  const numbers = [...sums, ...line.numbers.slice(line.added)];
  return template.split("#").flatMap((part, i) => i ? [{ number: statNumber(numbers[i - 1]) }, part] : [part]);
}

// The lines of the passives taken at the level in the set, added up, in the order they are first taken (by the
// level of the passive that first gives them, then the order of the tree); statsLines puts those changed at the
// level first, as it knows the level before.
function passiveStats(level, set = STATE.set) {
  const passives = [...passivesTakenAt(TREE, TREE.taken, level, set), ...passivesTakenAt(TREE.ascendancy, TREE.ascendancyTaken, level, set)]
    .sort((a, b) => a.low - b.low);
  const lines = new Map();
  passives.forEach(({ graph, index }, place) => {
    for (const stat of graph.info[index][1]) {
      const key = statKey(shownStat(TREE.texts[stat]), `${place}.${stat}`);
      const line = lines.get(key.key) ?? lines.set(key.key, { ...key, sums: key.numbers.slice(0, key.added).map(() => 0) }).get(key.key);
      for (let i = 0; i < line.added; i++) line.sums[i] += key.sign * key.numbers[i];
    }
  });
  const shown = [...lines.values()].map(line => ({ key: line.key, parts: statLine(line) })).filter(line => line.parts);
  return { passives: passives.length, lines: shown };
}

const statText = parts => parts.map(part => typeof part === "string" ? part : part.number).join("");
// What a line is for the player, whatever its words (11bis-d, the owner, 2026-12-24): « 5% reduced Movement Speed
// Penalty » is good. The lines of the build of the mock-up alone, sorted by hand; the rule that reads any line of
// the game is in the code. A line that only states a value is neither, and keeps the white.
const STATS_BAD = /^#% reduced (maximum Mana|Critical Damage Bonus|Spell Area Damage|Mana Regeneration Rate)|^#% less Magnitude of Shock/;
const STATS_NEITHER = /^Maximum Life is #/;
const statSense = text => {
  const template = text.replace(STAT_NUMBER, "#");
  return STATS_NEITHER.test(template) ? "" : STATS_BAD.test(template) ? " is-bad" : " is-good";
};
const statHtmlOf = parts => {
  const sense = statSense(statText(parts));
  return parts.map(part => typeof part === "string"
    ? escapeHtml(part).replace(/\r?\n/g, "<br>") : `<span class="ps-number app-number${sense}">${escapeHtml(part.number)}</span>`).join("");
};

// The lines at the level, those new or changed since the level before first, their numbers in the accent (none at
// the first level, which nothing comes before), the others as taken under them; « No passive taken at N » when
// there are none.
function statsLines(level, set = STATE.set) {
  const { passives, lines } = passiveStats(level, set);
  if (lines.length === 0) return `<p class="ps-empty app-weak">${passives ? `No stats on the passives taken at ${level}` : `No passive taken at ${level}`}</p>`;
  const before = level > 1 ? new Map(passiveStats(level - 1, set).lines.map(line => [line.key, statText(line.parts)])) : null;
  const isChanged = line => Boolean(before) && before.get(line.key) !== statText(line.parts);
  lines.sort((a, b) => isChanged(b) - isChanged(a));
  return `<ul class="ps-lines">${lines.map(line => `<li${isChanged(line) ? ' class="is-changed"' : ""}>${statHtmlOf(line.parts)}</li>`).join("")}</ul>`;
}

// The head of the stats: their title, the level and the set they add up, and what they leave out (the counts of the
// passives are those of the bar of the tree).
function statsHead(level, set, close = "") {
  return `<div class="ps-head">
    <h2 class="app-side-title is-first app-title">Passive stats</h2>${close}
    <p class="ps-sub app-weak">At <span class="app-number">${level}</span> · <span class="ps-set is-set${set}">${SET_NAMES[set]}</span> · passives only, no jewels nor gear</p>
  </div>`;
}

// A panel opened on demand: « Stats » in the bar of the tree, the panel over the right of the tree, above the bar,
// its lines scrolled inside it; the cross, Esc or « Stats » again closes it. Open by view of the tree, as the
// search: the windows of the mock-up that share a view open it together; closed until then.
STATE.statsOpen = {};
const statsButton = view =>
  `<button type="button" class="tc-stats" data-action="stats-toggle" data-view="${view}" aria-pressed="${Boolean(STATE.statsOpen[view])}">${icon(14, ICONS.statsList)}<span>Stats</span></button>`;
const statsPanel = (level, view) => STATE.statsOpen[view]
  ? `<div class="ps-panel is-look-${chosen.statsLook}">${statsHead(level, STATE.set, `<button type="button" class="ps-close" data-action="stats-toggle" data-view="${view}" aria-label="Close the stats">${icon(14, ICONS.close)}</button>`)}
      <div class="ps-scroll">${statsLines(level)}</div></div>` : "";
ACTIONS["stats-toggle"] = element => {
  const view = element.dataset.view;
  STATE.statsOpen[view] = !STATE.statsOpen[view];
  return true;
};
document.addEventListener("keydown", event => {
  if (event.key !== "Escape") return;
  const panel = event.target.closest?.(".app-tree")?.querySelector(".ps-panel");
  const view = panel?.closest(".app-tree")?.querySelector("canvas[data-view]")?.dataset.view;
  if (view && STATE.statsOpen[view]) { STATE.statsOpen[view] = false; renderSheet(); }
});

