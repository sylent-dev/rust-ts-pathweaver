# The passive tree: the tests (5b3, 5b4, 5c3, 5c4)

The Overview and the Tree tab draw the passive tree of the build in a canvas, with the icons and the frames of the game, dragged with the pointer, zoomed with the wheel, and zoomed by − and + and framed again by the buttons at the bottom right of the tree, which glide. At the level shown, the passives the build has taken are lit in colour, those it takes later faded and the others dimmed, the links in the colours of their weapon sets; what the build takes at this very level is ringed; its ascendancy sits at the centre over its portrait; and the tree opens framed on the passives of the build, as the frame button frames it again. A legend at the top names the colours of the links; the bar at the bottom counts the points spent at the level and switches the weapon set shown, the same as the inventory's. These tests check what only a real browser shows: the tree of the build at its levels, the drag, the wheel, the glide of the buttons, the sharpness of the canvas and its speed, the legend, the counts and the switch of the weapon set. Run the tests in a row. A ✅ is enough when it works; detail only what goes wrong.

## Before

1. In the folder of the project, on the branch of the step: `cd web && npm run dev`, then open the address it prints.
2. Run every test in Firefox, then again in a Chromium (Chrome, Edge, Brave), in a window at least 960 pixels wide.
3. Reload the page (F5) before each test: until the library (step 8), a reload closes the builds open and gives the first visit back.
4. The sample build, opened by **Open a sample build** on the first visit (`web/static/sample.build`): a Deadeye, which takes a passive at each level from 2 to 88, gives ten back at its respec at 60, and takes two passives of set I at 70 and two of set II at 72.
5. For tests 11 and 12, the Titan of `inputs/builds/ggg-titan-warrior-sample.build`, a snapshot.

## The tests

1. **The tree of the build**: open the sample build and look at the Overview, left of the right column, at level 100, where it opens.
   ✅ The tree is framed on the passives of the sample, in the middle of its room with a margin around it, its ascendancy included: none of them is cut by an edge. The passives it has taken are icons in colour, in the frames of a passive taken, and the links between them white and thicker; the other passives and links stay dark and greyed. At the centre, in the empty disc inside the ring of the starts of the classes, the Deadeye: its passives over its portrait in a disc, faint (40 %), not linked to the rest of the tree. The links of set I are red, two of them: between its two passives, and from the rest of the tree to the first; those of set II green and fainter, three of them. Nothing is ringed, nothing being new at 100. The right column and its drawer are as before.

2. **The levels**: click ◀, left of the level, until the level reads 72, then 70, then 60; then drag the slider of the level to 69, then to 59.
   ✅ At 72, three passives are ringed in the blue of the accent, the two of set II among them; at 70, three, the two of set I among them; at 60, thirteen, two of them in the Deadeye at the centre. At 69, the four passives of the sets are greyed, their links red and green but faint and thin, as are the links of every passive taken later; those of the passives taken later in both sets are a faint grey blue. At 59, the passives taken at 60 are greyed with their faint links, and ten passives lit there are dimmed at 60 and after: those the respec gives back. Each level draws the tree again at once, without moving it.

3. **The drag**: press the tree anywhere and drag it; without releasing, move the pointer over the right column, then above the tree over the level band, and back; release. Then move the pointer over the tree without pressing.
   ✅ The pointer is an open hand over the tree, a closed hand while it is pressed. The tree follows the pointer, the passive pressed staying under it, also while the pointer is outside the tree; the level doesn't change and no text of the page is selected. Released, the tree stays where it was left; moved without pressing, the pointer moves nothing.

4. **The wheel**: make the window short enough for the page to scroll (a scrollbar at its right). Put the pointer on a passive near the edge of the tree and turn the wheel down as far as it goes; then up, notch by notch, counting the notches, as far as it goes. On a laptop, do it again with two fingers on the touchpad.
   ✅ Each notch moves the tree at once, without a glide, and the passive under the pointer stays under it; the page never scrolls while the pointer is over the tree. Turned down, the tree shrinks around the pointer until it is about 125 pixels wide, its passives become dots, and it stops there. From there to the closest, the wheel takes 26 notches, the 27th changing nothing: the zoom stops once a small passive is a round frame about 50 pixels wide. Note the count if it differs, with the browser and the mouse. On a touchpad the tree comes closer and goes away smoothly, slower than with a wheel, never by a jump.

5. **The art and the links**: zoom in on a part of the ring until the icons read, and drag along it; then go to the inner edge of the ring, around the empty disc.
   ✅ Each passive is an icon of the game in its frame, in colour when taken, greyed otherwise: small round frames, larger ones for the notables, the largest for the keystones, and the frames of the jewel sockets without an icon; the passives of the Deadeye at the centre have frames of their own. The links join the middles of their passives, some straight, some curved along the arc of a circle, as in the game; no link crosses the empty disc. Around the disc, the six starts of the classes are empty circles with a thin line, without art. Nothing flickers while the tree is dragged.

6. **The Tree tab and the window**: click the **Tree** tab; drag and zoom the tree there; then make the window wider and narrower, and zoom the page of the browser in and out (Ctrl and +, Ctrl and −, then Ctrl and 0).
   ✅ On the Tree tab the tree is alone in the whole width of the window, framed on the passives of the sample, and is dragged and zoomed as in the Overview. While the window changes, the tree is never stretched nor blurred, and what was at the middle of its room stays there; with the page zoomed, the icons and the links stay sharp.

7. **The speed**: in the Chromium, open its tools (F12), press Ctrl+Shift+P, type « fps » and choose **Show frames per second (FPS) meter**. On the Tree tab, zoomed out with − until the whole tree is in view, drag the tree in circles for a few seconds; then zoom in until the icons read and drag again. In Firefox, the same by eye.
   ✅ The tree follows the pointer without lagging behind it, the whole tree in view too. Note the frames per second the meter shows in both cases, and the size of the window: with the whole tree in view, it is the costliest drawing (3,936 passives for the Deadeye of the sample).

8. **− and +, and the frame**: on the Overview, move the pointer over the three buttons at the bottom right of the tree; click + three times quickly, then − once, and wait; then drag the tree aside, its middle near an edge of its room, and click the frame, the third button. Last, press the tree on the dark gradient at the bottom, left of the buttons, and drag it.
   ✅ The buttons − + and the frame, small and grey on a gradient that darkens to the bottom of the tree, without a box; under the pointer, a button turns white on a faint tile. Each click glides the tree in about a fifth of a second around the middle of its room, slowing to the end, the middle staying still; the three clicks of + add up without a jerk, the tree ending a little less than three times closer, and − then takes it back one step. The frame glides the tree back to the passives of the sample, in the middle of its room, in about a third of a second, the zoom and the centre moving together. The tree pressed on the gradient follows the pointer as anywhere else.

9. **A glide stopped**: zoom in with + five times and drag the tree aside, then click the frame and at once press the tree and drag it before the glide ends. Do it again with the wheel: zoom in with + five times and drag the tree aside, click the frame and at once turn the wheel.
   ✅ The drag stops the glide where it is: the tree follows the pointer from there and never goes on toward the frame once released. The wheel stops it the same way and zooms at once from where it was, around the pointer.

10. **Less motion**: ask the browser for less motion. In Firefox, open `about:config`, create `ui.prefersReducedMotion` as a Number set to `1`; in the Chromium, open its tools (F12), press Ctrl+Shift+P, type « reduced » and choose **Emulate CSS prefers-reduced-motion: reduce**, the tools left open. Click +, −, then the frame. Then give the motion back: delete the line of `about:config` in Firefox; in the Chromium, press Ctrl+Shift+P in its tools again and choose **Do not emulate CSS prefers-reduced-motion**.
   ✅ With less motion, each click moves the tree at once to where its glide would end, without any glide; once the motion is given back, the buttons glide again.

11. **Another build on the Tree tab**: on the Tree tab, zoom in with + three times; drop `ggg-titan-warrior-sample.build` on the page; then click the tab of the sample in the band of the open builds.
   ✅ The Titan opens on the Tree tab framed on its own passives, with the portrait of the Titan at the centre, not at the zoom left on the sample. Back to the sample, its tree is framed on its passives again, at the level it was left at.

12. **The legend and the counts**: open the sample build and look at the top of the tree, then at the middle of the bar at its bottom; click ◀ until the level reads 72, then 70; drag the slider of the level to 2. Press the tree on the words of the legend and drag it, then on the counts. Last, drop `ggg-titan-warrior-sample.build` on the page.
    ✅ At the top of the tree, in the middle, a line of small grey words over a dark gradient that clears downward: « shared » after a short white line, « set I » after a red one, « set II » after a green one, « new at 100 » after a white dot ringed in blue, each mark on the middle of the letters beside it. In the middle of the bar, in small grey figures: « 87 points · I 2 · II 2 · Ascendancy 8/8 ». At 72, « new at 72 » and « 71 points · I 2 · II 2 · Ascendancy 6/8 »; at 70, « 69 points · I 2 · II 0 · Ascendancy 6/8 »; at 2, « new at 2 » and « 1 point · I 0 · II 0 · Ascendancy 0/8 », « point » without an s. The counts stay in the middle of the bar whatever the width of the window. Pressed on the legend or on the counts, the tree follows the pointer as anywhere else. The Titan, a snapshot, has no « new at » in its legend: « shared », « set I », « set II » alone; its counts read « 32 points · I 0 · II 0 · Ascendancy 2/8 ».

13. **The weapon set**: open the sample build; look at the bottom left of the tree, then click **Set II** there and watch the links. Look at the switch of the inventory, at the right of « Inventory » at the foot of the right column. Click **Set I** in that switch, then go to the **Tree** tab and to the **Inventory** tab. Last, ask the browser for less motion as in test 10, click **Set II** under the tree, then give the motion back.
    ✅ **Set I** and **Set II** at the bottom left, without a box, « Set I » in red and « Set II » grey; under the pointer, a button sits on a faint tile. Set I shown, the two red links of set I are strong and the three green links of set II faint. At the click of **Set II**, in about a fifth of a second, the green links grow strong as the red ones fade, never by a jump; « Set II » turns green and « Set I » grey. The switch of the inventory shows **Set II** too, filled with green, and its slots show the weapons of set II. A click of **Set I** in the inventory brings the tree back to set I, its links swapping their strength the same way, and its buttons back to « Set I » in red. The Tree tab and the Inventory tab show set I too. With less motion, the links of set II are strong at once, without a glide, and the colour of the buttons changes at once.

14. **Your own scenarios**: whatever else you want to try: another build of `inputs/builds/`, the level moved while the tree is zoomed, the tree dragged far out of its room and brought back, another tab opened and the Overview shown again, a second screen, many quick clicks of − and + up to the bounds of the zoom, the buttons reached with Tab and pressed with Enter, Set I and Set II clicked in a quick row, a build opened while set II is shown.

## Results

| Test | Result | Remark |
|---|---|---|
| 1. The tree of the build | | |
| 2. The levels | | |
| 3. The drag | | |
| 4. The wheel | | |
| 5. The art and the links | | |
| 6. The Tree tab and the window | | |
| 7. The speed | | |
| 8. − and +, and the frame | | |
| 9. A glide stopped | | |
| 10. Less motion | | |
| 11. Another build on the Tree tab | | |
| 12. The legend and the counts | | |
| 13. The weapon set | | |
| 14. Your own scenarios | | |
