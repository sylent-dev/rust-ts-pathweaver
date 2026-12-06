# The passive tree: the tests (5b3)

The Overview and the Tree tab draw the passive tree of the game in a canvas: the whole tree, with the icons and the frames of the game, dragged with the pointer and zoomed with the wheel. Until step 5c, the tree reads no build: every passive is greyed, as one the build hasn't taken, and the tree opens framed whole. These tests check what only a real browser shows: the drag, the wheel, the sharpness of the canvas and its speed. Run the tests in a row. A ✅ is enough when it works; detail only what goes wrong.

## Before

1. In the folder of the project, on the branch of the step: `cd web && npm run dev`, then open the address it prints.
2. Run every test in Firefox, then again in a Chromium (Chrome, Edge, Brave), in a window at least 960 pixels wide.
3. Reload the page (F5) before each test: until the library (step 8), a reload closes the builds open and gives the first visit back.
4. The sample build, opened by **Open a sample build** on the first visit.

## The tests

1. **The whole tree**: open the sample build and look at the Overview, left of the right column.
   ✅ The whole tree of the game, in the middle of its room with a margin around it: a wide ring of passives and links around an empty disc, dark and greyed on the graph paper, none of its passives lit. Nothing of it is cut by an edge, and the right column and its drawer are as before.

2. **The drag**: press the tree anywhere and drag it; without releasing, move the pointer over the right column, then above the tree over the level band, and back; release. Then move the pointer over the tree without pressing.
   ✅ The pointer is an open hand over the tree, a closed hand while it is pressed. The tree follows the pointer, the passive pressed staying under it, also while the pointer is outside the tree; the level doesn't change and no text of the page is selected. Released, the tree stays where it was left; moved without pressing, the pointer moves nothing.

3. **The wheel**: make the window short enough for the page to scroll (a scrollbar at its right). Put the pointer on a passive near the edge of the tree and turn the wheel down as far as it goes; then up, notch by notch, counting the notches, as far as it goes. On a laptop, do it again with two fingers on the touchpad.
   ✅ Each notch moves the tree at once, without a glide, and the passive under the pointer stays under it; the page never scrolls while the pointer is over the tree. Turned down, the tree shrinks around the pointer until it is about 125 pixels wide, its passives become dots, and it stops there. From there to the closest, the wheel takes 26 notches, the 27th changing nothing: the zoom stops once a small passive is a round frame about 50 pixels wide. Note the count if it differs, with the browser and the mouse. On a touchpad the tree comes closer and goes away smoothly, slower than with a wheel, never by a jump.

4. **The art and the links**: zoom in on a part of the ring until the icons read, and drag along it; then go to the inner edge of the ring, around the empty disc.
   ✅ Each passive is an icon of the game, greyed, in its frame: small round frames, larger ones for the notables, the largest for the keystones, and the frames of the jewel sockets without an icon. The links join the middles of their passives, some straight, some curved along the arc of a circle, as in the game; no link crosses the empty disc. Around the disc, the six starts of the classes are empty circles with a thin line, without art. Nothing flickers while the tree is dragged.

5. **The Tree tab and the window**: click the **Tree** tab; drag and zoom the tree there; then make the window wider and narrower, and zoom the page of the browser in and out (Ctrl and +, Ctrl and −, then Ctrl and 0).
   ✅ On the Tree tab the tree is alone in the whole width of the window, framed whole, and is dragged and zoomed as in the Overview. While the window changes, the tree is never stretched nor blurred, and what was at the middle of its room stays there; with the page zoomed, the icons and the links stay sharp.

6. **The speed**: in the Chromium, open its tools (F12), press Ctrl+Shift+P, type « fps » and choose **Show frames per second (FPS) meter**. On the Tree tab, with the whole tree in view, drag the tree in circles for a few seconds; then zoom in until the icons read and drag again. In Firefox, the same by eye.
   ✅ The tree follows the pointer without lagging behind it, the whole tree in view too. Note the frames per second the meter shows in both cases, and the size of the window: with the whole tree in view, it is the costliest drawing (3,917 passives and 4,552 links).

7. **Your own scenarios**: whatever else you want to try: another build of `inputs/builds/`, the level moved while the tree is zoomed, the tree dragged far out of its room and brought back, another tab opened and the Overview shown again, a second screen.

## Results

| Test | Result | Remark |
|---|---|---|
| 1. The whole tree | | |
| 2. The drag | | |
| 3. The wheel | | |
| 4. The art and the links | | |
| 5. The Tree tab and the window | | |
| 6. The speed | | |
| 7. Your own scenarios | | |
