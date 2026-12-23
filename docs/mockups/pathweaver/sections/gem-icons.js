// The icons of the game in place of the marks of the gems (11bis-a, the owner, 2026-12-23): a skill and a support
// alike, wherever a mark is drawn: the rows of the skills of the Overview, the supports of the cards of the Skills
// tab and the skills they trigger, the lines of the window of « N changes ». « Gem mark » in the bar at the top
// switches the shapes of 2g3, the icon alone and the icon edged in the colour of its attribute, on the whole page;
// « Icon size » tunes its side by eye. A gem without an icon keeps its shape; a gem the data don't know, its « ? ».
addSection(() => ["The icons of the game in place of the marks of the gems: « Gem mark » and « Icon size » in the bar at the top, on the whole page", [
  ["The Overview at the level of the band: the rows of the skills, their supports at the right",
    `<div class="app-window" style="width:960px">${levelBand()}${overview()}</div>`],
  ["The Skills tab at the level of the band: the supports of each card",
    skillsTabWindow(true, STATE.level)],
  ...[[70, "dexterity", "An Amazon at 70: Herald of Ice, Freezing Mark and Ghost Dance, dexterity and intelligence, the ring in two halves"],
    [31, "grenades", "A Mercenary at 31: four grenades, strength and dexterity; Pounce, strength and intelligence"]].map(([level, source, label]) =>
    [label, `<div class="app-window" style="width:340px"><aside class="app-side graph-paper">${skillList(level, source)}</aside></div>`]),
  ["The window of « N changes »: the swap of a leveling build to its end",
    changesCase("swap", "the swap to the end")],
]]);
