// The passives a file writes that the tree of the build doesn't draw (5c7), in the warnings panel of the About tab,
// under « Passives », after « Ascendancy »: an id the game data don't know (the made-up id of a fixture of the
// corpus, a line as an unknown gem's, the sentence over the parts saying why), and a passive of an ascendancy the
// build doesn't name (ten passives of the Pathfinder in a file of Mobalytics that names a Deadeye), named as the game
// names it, « of the Pathfinder » after it, its levels, a reason at its end and what follows in its tooltip. Neither
// drawn on the tree nor counted in the points; the window of « N changes » still lists them, read from the file.

const PATHFINDER_PASSIVES = [
  ["AscendancyRanger3Small4", "Skill Speed"],
  ["AscendancyRanger3Notable2", "Relentless Pursuit"],
  ["AscendancyRanger3Small3", "Skill Speed"],
  ["AscendancyRanger3Notable1_", "Running Assault"],
  ["AscendancyRanger3Start", "Pathfinder"],
  ["AscendancyRanger3Small8", "Passive Points"],
  ["AscendancyRanger3Notable8_Choice_", "Path Seeker"],
  ["AscendancyRanger3Notable8_1", "Path of the Sorceress"],
  ["AscendancyRanger3Small9", "Passive Points"],
  ["AscendancyRanger3Notable9", "Traveller's Wisdom"],
].map(([id, name]) => ({ part: "passive", id, name, ascendancyOfIt: "Pathfinder", levels: [1, 100] }));

const DEADEYE = {
  ...BUILDS.abouts.warnings,
  name: "Live Gear - 0.5 Fubgun Ice Shot Deadeye",
  author: "Fubgun",
  ascendancy: "Deadeye",
  class: "Ranger",
  portrait: "ranger1",
  description: "",
  link: "",
  file: "mobalytics-fubgun-ice-shot-deadeye-live-gear.build",
  size: 12881,
  counts: { passives: 185, skills: 10, supports: 42, hints: 16 },
};
BUILDS.abouts.pathfinderPassives = { ...DEADEYE, warnings: PATHFINDER_PASSIVES };
BUILDS.abouts.passivesOfBothKinds = {
  ...DEADEYE,
  warnings: [
    { part: "passive", id: "not_a_real_passive_123", levels: [41, 100] },
    ...PATHFINDER_PASSIVES.slice(0, 3),
    ...BUILDS.abouts.warnings.warnings.slice(0, 2),
  ],
};

addSection(() => ["The passives the tree doesn't draw: an unknown id, a passive of another ascendancy", [
  ["A Deadeye of Mobalytics with ten passives of the Pathfinder", aboutTabWindow("pathfinderPassives")],
  ["Both kinds, with two unknown gems: an unknown passive without a reason, the sentence naming the version", aboutTabWindow("passivesOfBothKinds")],
]]);
