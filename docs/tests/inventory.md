# The inventory: the tests (6e, 6e2, 6f3)

The right column of the Overview ends with the drawer of the inventory: a bar, always there, with « Inventory », the switch of the weapon set and a thumbnail per hinted slot; the drawing of the slots unrolls over the skills from the bar, like a roller blind, once the pointer has stayed on it, or at a tap on a touch screen; a hinted slot opens the card of its hint at the left of the column. These tests check what only a real browser shows: the hover and its wait, the motion, a touch screen. Run the tests in a row. A ✅ is enough when it works; detail only what goes wrong.

## Before

1. In the folder of the project, on the branch of the step: `cd web && npm run dev`, then open the address it prints.
2. Run every test in Firefox, then the tests 1, 2, 4 and 5 again in a Chromium (Chrome, Edge, Brave).
3. Reload the page (F5) before each test: until the library (step 8), a reload closes the builds open and gives the first visit back.
4. The sample build, opened by **Open a sample build** on the first visit, and the files of `inputs/builds/`: `pob-twobyul-deadeye.build`, `maxroll-aer0-ice-shot-amazon.build`.

## The tests

1. **The bar**: open the sample build, which opens at level 100. Look at the bottom of the right column, then click **Set II**. Open the Skills tab and come back to the Overview, then click **Set I**. Drag the level band to 1. Then open `pob-twobyul-deadeye.build` with + in the band of the open builds.
   ✅ The bar at the bottom of the column, on a background a shade lighter than the column, its graph paper going on: « Inventory » at the left, at the right a box in two halves, **Set I** filled in red, **Set II** in grey; under them, two rows of small square boxes, eight in the first, the eighth under the right edge of the switch, seven in the second, the rows as far apart as the boxes: the images of the gear of the build, Widowhail first. The skills end above the bar, never under it. **Set II** turns green and its colour fades in, once; the first two thumbnails become another bow and another quiver; the others stay. Back from the Skills tab, **Set II** is still the set shown; **Set I** gives the first thumbnails back. At level 1, twelve thumbnails, eight then four, two of them grey sticky notes with three lines, turned (« Any bow », « Any evasion body armour »). For the Deadeye of Path of Building: « The file names no gear » in grey under « Inventory », no switch, no thumbnail.

2. **The drawing**: on the sample build at level 100, pass the pointer over the bar without stopping, from the skills down to below the column. Then leave it on the bar, still; then move it up over the drawing, then out of the column. Do it again with **Set II**; then click **Set I**, drag the level band to 1 and do it again; then once more with **Set II**. Then open `maxroll-aer0-ice-shot-amazon.build`, which opens at its highest level, and do it again.
   ✅ Passed over, nothing unrolls. Left on the bar, after a short wait (a fifth of a second) the drawing rises from behind the bar over the skills, like a blind, on the same background as the bar, in a fifth of a second; the bar doesn't move. The slots as in the game: the bow at the top left, two cells by four, the quiver at the top right, the helmet between them, the amulet at its right, the body armour in the middle, the rings on each side, the gloves and the boots under them, the belt under the body armour, the two flasks at the bottom with the three charms between them. Over the drawing it stays open; out of the column it rolls back at once. With **Set II**, another bow and another quiver in the place of Widowhail and of the quiver. At level 1, « Any bow » and « Any evasion body armour » written in their boxes, the three charms empty boxes without a name; with **Set II**, « Weapon » and « Offhand » in grey in their empty boxes. For the Amazon of Maxroll: its three charms drawn in the three boxes of the charms, nothing listed under the drawing.

3. **Less motion**: turn on the reduced motion of the system (GNOME: Settings, Accessibility, Seeing, Reduced Animation; Windows: Settings, Accessibility, Visual effects, Animation effects off; macOS: Accessibility, Display, Reduce motion), reload, open the sample build, leave the pointer on the bar, then click **Set II**.
   ✅ After the same short wait, the drawing is there at once, without rising; it goes away at once too. The green of **Set II** is there at once, without fading in. Turn the reduced motion off again after the test.

4. **A touch screen**: on a computer with a touch screen (a laptop or a tablet, with the window at least 900 pixels wide), or else in a Chromium with its device toolbar (F12, then Ctrl+Shift+M, the « Dimensions » at least 900 pixels wide, a device with touch), open the sample build, tap the bar, tap a slot of the drawing, then tap a skill above it, or the tree at the left of the column. With a keyboard at hand, tap the bar again and press Esc.
   ✅ The tap on the bar unrolls the drawing at once, without the wait of the pointer; the tap on a slot leaves it open; the tap on the skill or the tree rolls it back at once, and so does Esc.

5. **The card of a slot**: on the sample build at level 100, unroll the drawing and leave the pointer on the gloves, then move it slowly onto the card and over its stats; then out of the card, over the tree. Leave it on the last thumbnail of the bar, then on Widowhail in the drawing, and press ← on the keyboard while the card is open, the pointer still on Widowhail. Then, on a touch screen as in test 4, tap the bar, tap the gloves, wait two seconds, and tap the tree.
   ✅ On the gloves, at once, a card at the left of the column, over the tree, which shows through it a little, its middle at the height of the gloves: « Maligaro's Virtuosity » in gold, « Unique gloves · Fine Bracers » in grey, six lines of stats, « Gloves · From level 70 », then « From the author » and the note, « The critical hits » in gold. It stays while the pointer moves onto it, and closes a moment after the pointer leaves it. The last thumbnail opens the card of « Nascent Hope », « Unique charm · Thawing Charm », its middle at the height of the thumbnail; Widowhail, a card with « Its quiver counts twice: take the best one. »; at ← the level moves to the marker before and the card closes at once, the pointer still on Widowhail. On the touch screen, the card of the gloves stays after the finger lifts, and goes away with the drawing at the tap on the tree.

6. **Your own scenarios**: whatever else you want to try: other builds of `inputs/builds/`, the level moved while the drawing is open, a narrow window, the zoom of the browser.

## Results

| Test | Result | Remark |
|---|---|---|
| 1. The bar | | |
| 2. The drawing | | |
| 3. Less motion | | |
| 4. A touch screen | | |
| 5. The card of a slot | | |
| 6. Your own scenarios | | |
