// The head of a card of the Skills tab on a lighter shade, so that its title stands out (11bis-c, the owner,
// 2026-12-24): three shades beside the one of today, on the real skills of the build shown at 59, where Cast on
// Critical is new (its tag « NEW » astride the head, its title swept by a light). The control « Head of a skill »
// sets the shade on every Skills tab of the page. The cards on hover keep their deep head (a lighter one set
// aside by the owner, 2026-11-20). Then « Set I » and « Set II » with their capital, as the switches name them.

const skillHeadWindow = shade =>
  `<div class="app-window is-skill-head-${shade}" style="width:960px">${buildTabs("skills")}${skillsTab(59)}</div>`;
const statsHeadAlone = set => `<div class="app-window" style="width:300px"><div class="ps-alone">${statsHead(72, set)}</div></div>`;
// The card of the first passive taken in a weapon set alone.
const cardOfSet = set => {
  const [index, low] = TREE.taken.find(entry => entry[3] === set);
  return staticCard("", hoverHtml(TREE, index, low));
};

addSection(() => ["The head of a skill on a lighter shade, three to compare; « Set I » and « Set II » with their capital", [
  ["As it is · #070b12", skillHeadWindow("now")],
  ["1 · #0f1726", skillHeadWindow("1")],
  ["2 · #172133", skillHeadWindow("2")],
  ["3 · #1f2a40", skillHeadWindow("3")],
  ["The head of the stats of the passives: « Set I »", statsHeadAlone(1)],
  ["« Set II »", statsHeadAlone(2)],
  ["The card of a passive of set I", cardOfSet(1)],
  ["The card of a passive of set II", cardOfSet(2)],
]]);
