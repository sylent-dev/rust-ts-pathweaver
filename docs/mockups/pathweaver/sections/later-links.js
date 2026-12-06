// The links of the passives taken later (5c3, the owner, 2026-12-06): faded, solid, in the colour of
// the weapon set of the next level the build takes them at, as the player will take them next
// (specs.md, Passive tree), at 60 % (the owner, of a slider from 0.1 to 0.8); those of both sets keep
// the colour of the later passives. The sample takes two passives of
// set I at 70 and two of set II at 72: at 69, all four are taken later.

addSection(() => ["The links taken later, in the colour of their weapon set, at 60 %", [
  ["Set I at level 69 · its two passives taken later, at 70",
    gameTree("laterSetI", 520, 380, "The passives of set I of the sample, at level 69")],
  ["Set I at level 72 · taken, set I strong",
    gameTree("takenSetI", 520, 380, "The passives of set I of the sample, at level 72")],
  ["Set II at level 69 · its two passives taken later, at 72",
    gameTree("laterSetII", 520, 380, "The passives of set II of the sample, at level 69")],
  ["Set II at level 72 · taken, set II faint while set I is chosen",
    gameTree("takenSetII", 520, 380, "The passives of set II of the sample, at level 72")],
]]);
