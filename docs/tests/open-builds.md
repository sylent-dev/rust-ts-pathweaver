# Opening builds: the tests (4e, 4f, 4g, 4h, 4i, 4j, 4bis7, 6a, 5b5, 5c6, 5c7)

The home page of the first visit opens builds three ways: files dropped anywhere on the page, files chosen with a click on the zone, and the JSON of a build pasted in the zone become a field; when nothing opens, the zone says why. These tests check what only a real browser shows: the files of the desktop, the clipboard, the page lit under files. Since 4f1, a build opened shows its page: its header and its five tabs, their panels still empty; since 4f2, the band of the open builds over it, a tab per build and +, which chooses more; since 4f3, the band of the site over both, and between them the notice of the files refused; since 4f4, the box of What's next; since 4g4b, the About tab, its colophon and the links of its guide and its description; since 4h1, the level band under the header; since 4h4, the window of « N changes » under it; since 4i3, the warnings of the About tab, and « N warnings » in the header, which leads to them; since 4j1, the skills of the right column of the Overview; since 4bis7, the FAQ, its link in the band of the site, and the folders of the game it copies; since 6a, the sample build, opened from the first visit; since 5b5, the icons of passives rising behind the cards of What's next. Run the tests in a row. A ✅ is enough when it works; detail only what goes wrong.

## Before

1. In the folder of the project, on the branch of the step: `cd web && npm run dev`, then open the address it prints.
2. Run every test in Firefox, then the tests 1, 4, 8, 10, 11, 12, 13, 14, 17, 18, 19, 20, 21 and 23 again in a Chromium (Chrome, Edge, Brave).
3. Before each test, start from the first visit in a new private window, the private window of the test before closed (Firefox: Ctrl+Shift+P; a Chromium: Ctrl+Shift+N), at the address of step 1: since the library (8b), a reload opens again the builds left open, and a private window forgets them once closed.
4. The files of `inputs/builds/`: `ggg-titan-warrior-sample.build`, `pob-twobyul-deadeye.build`, `utkarshbehre-spark-comet.build`, `maxroll-aer0-ice-shot-amazon.build`, `mobalytics-animeprincess-coc-comet-annotated.build`, `poe2-tools-fubgun-ice-shot-campaign.build`, `maxroll-cptn-garbage-flameblast-gemling-mapping.build`, `ferox-shield-wall-leveling.build`; any image of the desktop, named `passive-tree.png` here; and a file `broken.build` made in a text editor, of these three lines:

   ```
   {
     "name": "Broken",,
   }
   ```

5. A file `long-guide.build` made in a text editor, of this line:

   ```
   { "name": "Long guide", "link": "https://mobalytics.gg-guides-and-builds-for-poe2.evil.io/x" }
   ```

6. A file `turned.build` made in a text editor, of this line, whose ids hold the mark that turns the text after it from right to left (written `\u202e` in JSON), and whose description of 60 lines makes its About tab scroll:

   ```
   { "name": "Turned", "description": "Line.\nLine.\nLine.\nLine.\nLine.\nLine.\nLine.\nLine.\nLine.\nLine.\nLine.\nLine.\nLine.\nLine.\nLine.\nLine.\nLine.\nLine.\nLine.\nLine.\nLine.\nLine.\nLine.\nLine.\nLine.\nLine.\nLine.\nLine.\nLine.\nLine.\nLine.\nLine.\nLine.\nLine.\nLine.\nLine.\nLine.\nLine.\nLine.\nLine.\nLine.\nLine.\nLine.\nLine.\nLine.\nLine.\nLine.\nLine.\nLine.\nLine.\nLine.\nLine.\nLine.\nLine.\nLine.\nLine.\nLine.\nLine.\nLine.\nLine.", "skills": [{ "id": "Gem/\u202eSkillGemTurned", "level_interval": [1, 40], "support_skills": [{ "id": "Gem/\u202eSupportGemTurned", "level_interval": [60, 80] }] }] }
   ```

7. Seven files that aren't builds (images, texts), one of them renamed with a name of more than 80 characters.

## The tests

1. **Several files dropped**: select `ggg-titan-warrior-sample.build`, `pob-twobyul-deadeye.build` and `utkarshbehre-spark-comet.build` in the file manager and drop them together anywhere on the page, outside the zone.
   ✅ The first visit gives way to a build at once, without a button: one of the three (the last in the order the system gives them, « Titan Warrior », « TwobyulDeadeye » or « Spark - Comet »), its header: its name, its portrait on the left, and under it « by Grinding Gear Games · Titan Warrior », « Deadeye Ranger » alone for TwobyulDeadeye, which names no author, or « by UtkarshBehre · Stormweaver Sorceress »; under the header the five tabs, **Overview** in white over its bar.

2. **A build and an image dropped together**: drop `ggg-titan-warrior-sample.build` and `passive-tree.png` together; hover the red × on the right of the notice, then click it. Drop `passive-tree.png` alone on the page of the build.
   ✅ « Titan Warrior » shows. At the top, the band of the site: the mark and « Pathweaver » on the left, **Report a bug** on the right, in blue, white on hover with a line that sweeps under it. Under that band, a band in a dark red shade, the whole width of the window, says « passive-tree.png isn't a text file », the name white and the reason red, without a period; under it, the band of the open builds. On hover the × turns white and grows a little; the click takes the notice away, the tab of « Titan Warrior » touching the band of the site again; Tab then shows the ring of the keyboard on the × of that tab, not on **Report a bug**. The image dropped alone brings the notice back, the build still shown.

3. **Choose files**: click the zone, choose `utkarshbehre-spark-comet.build` in the dialog of the system, open it.
   ✅ The dialog lets several files be chosen; « Spark - Comet » shows at once.

4. **Files over the page**: drag `passive-tree.png` over the page without letting go, move it around, then take it out of the window and let go there.
   ✅ While it is over the page, the whole grid lights up in blue around the pointer, the zone grows a little with its three notes, lit, its corners closing in on the +, and says « Let go to open it » over « 1 file over the page ». Out of the window, the page is as before, nothing lit.

5. **An image alone**: drop `passive-tree.png` alone.
   ✅ Nothing opens; the zone stays, without its icon, a thin red line around it, and says « That isn't a .build file » over « passive-tree.png isn't a text file », the name white and the reason red, « Drop a .build file here, or click to choose it » at its foot. A click anywhere in the zone, its words included, opens the dialog of the system.

6. **A broken .build**: drop `broken.build`.
   ✅ « That build can't be read » over « broken.build isn't valid JSON at line 2 », without the text of the line.

7. **Two, then seven files refused**: drop `passive-tree.png` and `broken.build` together; then drop the seven files that aren't builds together, the one of the long name first.
   ✅ « These files can't be read », then a line each: the two files, each name white and its reason red. For the seven: the first three lines, then « and 4 more » in grey, no list that scrolls; the long name is cut by « … » at the edge of the zone, its line on one line.

8. **A paste from poe.ninja**: on poe.ninja, open a build of Path of Exile 2 and copy its JSON with the button of the page that copies it; on Pathweaver, click **Paste JSON** under the zone, then press Ctrl+V.
   ✅ After the click, the zone becomes a black field in its place, a thin blue line around it, the caret in it, « Paste the JSON of a build » over « Ctrl+V: it opens at once · Esc: back to the files », and the link under it says **Drop a file instead**. After Ctrl+V, the build opens at once, without a button, its name that of poe.ninja; the browser asks no permission.

9. **Back to the files**: click **Paste JSON**, then press Esc; click **Paste JSON** again, then **Drop a file instead**.
   ✅ Each time, the zone comes back as at first, « Add your first build », and the link says **Paste JSON** again. After Esc, the keyboard is on **Paste JSON**: Enter turns the zone into the field again.

10. **A text refused**: copy the three lines of `broken.build`, click **Paste JSON** and paste them; then drop `passive-tree.png` on the field.
    ✅ The text stays in the field, in grey, a thin red line around it, and « This text isn't valid JSON at line 2 » in red at its foot, under the text. The image dropped gives the zone back, which says « That isn't a .build file » (test 5).

11. **+ in the band**: drop `ggg-titan-warrior-sample.build`; click the white **+** at the end of the band over its header, choose `pob-twobyul-deadeye.build` and `utkarshbehre-spark-comet.build` together in the dialog of the system, open them; then click **+** again and choose `pob-twobyul-deadeye.build` alone.
    ✅ The dialog opens at once and lets several files be chosen; the page stays, with three tabs side by side, one of the two chosen shown (the one the dialog lists last): its tab in white, its portrait the only one in colour, the two others grey and dimmed. Chosen again, « TwobyulDeadeye » isn't added a fourth time: its tab is shown.

12. **Six builds in a narrow window**: make the window of the browser 900 pixels wide (half of a screen of 1,920); drop together the first six `.build` files of `inputs/builds/` in the order of the file manager. Click **+2 ▾**, then a build of its menu. Make the window as wide as the screen, click the sixth tab, then make the window 900 pixels wide again. Open the menu with the keyboard (Tab to **+2 ▾**, Enter), Tab to a build, press Esc; open it again and click outside it; open it again and drop `passive-tree.png`, then `ggg-titan-warrior-sample.build`.
    ✅ Four tabs, the build shown in the last of them, then **+2 ▾** in blue, then **+**. The click opens a menu under the band, which grows out of **+2 ▾** and settles; the two builds without a tab are listed, each its portrait in colour, its name over its ascendancy. The build clicked shows at once, its tab in the place of the last one, whose build goes first into the menu; the menu is closed. As wide as the screen, every build has a tab and **+2 ▾** leaves; at 900 pixels again, the sixth build moves to the place of the fourth tab, whose build goes first into the menu, and stays there. Esc closes the menu, the keyboard back on **+2 ▾**; a click outside closes it; `passive-tree.png` dropped alone leaves it open, the `.build` file dropped closes it.

13. **What's next**: on the first visit, click **What's next** at the top right; close the box with its ×. Drop `ggg-titan-warrior-sample.build`, click **What's next** in the band of the site; close with Esc. Open it again, press the mouse button on a line of a card, move to the dark veil and let go there; then click on the dark veil, outside the box. Then turn on the reduced motion of the system (GNOME: Settings, Accessibility, Seeing, Reduced Animation; Windows: Settings, Accessibility, Visual effects, Animation effects off; macOS: Accessibility, Display, Reduce motion), reload, and open the box once more.
    ✅ The page darkens and a panel opens in its middle, two cards side by side, a thin grey line between them: the left one, « Version 2 · The Editor Update », a large portrait of a sorceress at its top, comes down from a little above; the right one, « Version 3 · The Community Update », four portraits side by side, comes up from a little below. Their portraits fade into the panel under their names; each line after a small blue diamond. Behind the cards, faint round icons of passives of the tree, in colour and of three sizes, rise without end from under the panel and fade out before its top, each at its own moment, never all together. While it is open, **What's next** stays white. ×, Esc and the click on the veil each close it; after each, Tab shows the ring of the keyboard on the drop zone on the first visit, on the tab of « Titan Warrior » on the page of the build. The press begun on a card and let go on the veil leaves the box open. With less motion, the box and its veil only fade in, the cards in place, and no icon rises behind them.

14. **The links of the About tab**: drop `maxroll-aer0-ice-shot-amazon.build` and click the **About** tab; hover the guide in the colophon at the left, under « Guide », and leave the pointer there a second; click it. Back on the tab of Pathweaver, hover the second chip of the description, « maxroll.gg », and click it. Then drop `mobalytics-animeprincess-coc-comet-annotated.build`, show its **About** tab, hover its guide and click it. Then drop `long-guide.build` and show its **About** tab. Last, drop `ggg-titan-warrior-sample.build` and show its **About** tab.
    ✅ The colophon shows the portrait of the Amazon fading toward its foot, the name of the build over it, then each fact under its title in grey: « Levels » over « 1–100 », « Entries » over « 171 passives », « 16 skills », « 58 supports » and « 26 items », « Guide » over the guide: « maxroll.gg » in blue, semi-bold, turning white on hover, « from the description » small and grey under it. Its tooltip gives its whole address, `https://maxroll.gg/poe2/build-guides/ice-shot-amazon-build-guide`; the click opens it in a new tab, the page of Pathweaver staying as it was in its own tab. The chip of the description gives `https://maxroll.gg/poe2/planner/0pgpe000` in its tooltip and opens the planner in a new tab. The guide of the Mobalytics build, « mobalytics.gg », has no « from the description » under it, gives `https://mobalytics.gg/poe-2/builds/animeprincess-coc-comet-stormweaver` in its tooltip and opens it in a new tab. The guide of « Long guide » reads « …and-builds-for-poe2.evil.io » on one line, inside the dark pane, its whole address in its tooltip. The colophon of « Titan Warrior » says « a snapshot » under « Levels », and « none » in grey under « Guide ».

15. **The level band**: drop `poe2-tools-fubgun-ice-shot-campaign.build`. Click ◀; press ← twice, then →; hover the blue tick of level 42 on the track, exactly (it is one pixel wide), and wait a second; click in the middle of the track, then click ▶ twice. Then drop `maxroll-cptn-garbage-flameblast-gemling-mapping.build`, click ◀ twice, then ▶ twice; then drop `ggg-titan-warrior-sample.build`.
    ✅ Under the header, a dark band: « LEVEL » in small grey capitals over a large « 100 » on the left; then a column of three blocks: ◀ and « 60 », « 0 changes » in grey, ▶ and « – » greyed; then the track, a line with blue ticks, « 1 » and « 100 » under its ends, a white bar at its right end. The click on ◀ slides the bar to its level: « 60 », « 14 changes » in blue on a blue shade (« 13 changes » for a moment, while the game data load), ◀ « 46 », ▶ « 100 », the last marker passed. ← goes to 46, then 42 (« 18 changes »), → back to 46, the bar sliding each time. The tick of 42 says « Level 42: 18 changes ». The click shows the level under it, about 50, « 0 changes » in grey, ◀ « 46 », ▶ « 60 »; ▶ slides the bar to 60, then to 100, where ▶ is greyed with « – » again. The guide of the maps opens at 100, its track from « 65 » to « 100 », ◀ « 90 »; at 90, ◀ « 65 », the lowest level of the guide, which it slides to; at 65, ◀ greyed with « – », ▶ « 90 », then at 90, ▶ « 100 ». « Titan Warrior » says « A snapshot: the same at every level » over its track, ◀ and ▶ greyed with « – », and no « N changes » between them.

16. **The arrows of a field and under a box**, in Firefox: on the first visit, click **Paste JSON**, type `abc`, then press ← twice. Drop `poe2-tools-fubgun-ice-shot-campaign.build`, click ◀ (level 60), click **What's next**, press → and ←; click on the words of a line of a card, press → and ← again; close the box with Esc, then press ← once more.
    ✅ ← moves the caret of the field between « a » and « b », no build opening. Under the box, the arrows change nothing: once the box is closed, the level is still 60, ◀ « 46 »; the last ← goes to 46.

17. **The window of « N changes »**: drop `poe2-tools-fubgun-ice-shot-campaign.build`, click ◀ (level 60), then click « 14 changes ». Hover a line, then click the line « 8 passives of set I ». Click « 14 changes » again; press the mouse button on the white bar of the track, drag it to the left until the box of the level says 46, move down out of the band, over the tabs, and let go there. Press ←, then click under the window, on the page. Click « N changes » once more, then press Esc.
    ✅ The window opens under the band, from the left edge of the column of ◀ and ▶: « 14 CHANGES AT 60 » in small grey capitals, then 9 lines « − SKILL » (Ice Shot first, Tornado Shot last), each with a small hexagon before its name, the mark of its gem, « + PASSIVE 7 passives », « + PASSIVE 8 passives of set I », « + PASSIVE 11 passives of set II », « + PASSIVE 2 passives of the ascendancy », « − PASSIVE 5 passives given back ». On hover a line is lighter and says where it leads at its right in blue (« Skills », « Tree »). The click on the passives closes the window, the Overview still shown. After the drag let go over the tabs, at 46, the window is still open: « 3 CHANGES AT 46 », a line « ⇄ GEAR » (Weapon), then two « − GEAR » (Weapon, Offhand); after ← it shows « 18 CHANGES AT 42 ». The click on the page closes it, and so does Esc.

18. **The warnings**: make the window narrower than 1,600 pixels and low enough that the page has a scroll bar at its right (or zoom the page to 150 %, then back to 100 % before making the window wide: at 150 %, a screen of 1,920 pixels gives the page 1,280). Drop `ferox-shield-wall-leveling.build`, then click « 18 warnings » at the right of the header, the Overview shown. Hover the name of the first line of the panel, then its sticky note « ? ». Make the window 1,600 pixels wide or more, then narrower than 1,600 pixels again. Drop `turned.build` and show its **About** tab; drag the scroll bar of the tab down as far as it goes (the wheel, once the tab is at its end, would scroll the page), then click « 3 warnings ».
    ✅ At the right of the header, « 18 warnings » in yellow on a pale yellow, the full height of the header. The click shows the **About** tab, the bands and the header still in view, the warnings over the description: « 18 warnings » in yellow, then « Not in the game data of 1.0.0: a file made for another version of the game is the usual cause. The rest of the build shows as usual. » in grey, « GEMS · 18 » in small grey capitals, then 18 lines, each a yellow sticky note « ? », a name in semi-bold, what carries it in grey, its levels at the right: the first « SupportGemBrink on Punch 1–100 », the third « SupportGemBrink on SkillGemRollingSlam 1–100 », the last « SkillGemScavengedPlating 1–100 »; no reason at the end of the lines. The name gives `Metadata/Items/Gems/SupportGemBrink` in its tooltip, the sticky note « Not in the game data of 1.0.0 ». From 1,600 pixels, the warnings stand in a column of their own between the colophon and the description. For « Turned », the header says « 3 warnings »; the tab scrolls down to the end of the 60 lines of its description, and the click scrolls it back up to the warnings, the bands and the header still in view: the page itself doesn't move; the panel lists « GEMS · 2 » (the skill at « 1–40 », the support « on » the skill at « 60–80 ») and « LEVELS · 1 » (the support « on » the skill « at 1–40 », « 60–80 », « outside its skill » at the end, its tooltip « Applies at no level: its levels never meet those of its skill. »). Each name reads backwards (« denruTmeGllikS »), but nothing around it moves: « on » before the name of the skill, « at 1–40 » after it, the levels and the reason at their place on the right.

19. **The passives the tree doesn't draw**: drop `mobalytics-fubgun-ice-shot-deadeye-live-gear.build`, then click « 17 warnings » at the right of the header. Hover the reason at the end of the ninth line, then its sticky note « ? ». Click the **Overview** tab and look at the centre of the tree.
    ✅ The header says « 17 warnings » once the page has loaded (the file, written for 0.5, names passives 1.0 removed). The **About** tab shows « 17 warnings », « The ids without a reason aren't in the game data of 1.0.0: a file made for another version of the game is the usual cause. The rest of the build shows as usual. », « PASSIVES · 17 », then 17 lines, each a yellow sticky note « ? » and « 1–100 » at the right: the first seven an id without a reason (`criticals52` first), then the name of a passive in semi-bold, « of the Pathfinder » in grey and « other ascendancy » at the right, the eighth « Skill Speed », the ninth « Relentless Pursuit »; the fifteenth `AscendancyRanger3Notable8_1` without a reason, the last « Traveller's Wisdom ». The reason and the sticky note both say « Not offered to the ascendancy of the build: the tree doesn't draw it, nor count it in the points spent. The window of « N changes » still lists it. ». On the Overview, the centre of the tree draws the Deadeye and its passives alone, none of the Pathfinder.
20. **The skills of the Overview**: drop `mobalytics-animeprincess-coc-comet-annotated.build`, the Overview shown. Zoom the page to 125 % (Ctrl and +), then to 150 %, then back to 100 % (Ctrl and 0). Drop `ferox-shield-wall-leveling.build`. Hover the title « Skills » of the column, then click it.
    ✅ At the right of the page, a dark column of 330 pixels, the place of the tree empty at its left: « Skills », then a row per skill, a small hexagon before its name (« Sigil of Power » first, « Frost Bomb » last), blue for most, teal for « Cast on Critical »; small diamonds at the right of the rows, the supports, red, green, blue or beige; under « Cast on Critical », « ↳ » and a blue hexagon before « Comet », a little indented. At 100, 125 and 150 %, each hexagon sits on the middle of the letters of its name, neither higher nor lower than at 100 %, and the diamonds of a row stay on one line. In the rows of « Ferox », a tilted yellow sticky note « ? » in place of a hexagon or a diamond for the gems the game data don't know, a skill of them named by the end of its id (« SkillGemWarBanner »). On hover, « Skills » turns blue and a line sweeps under it from the left; the click shows the **Skills** tab.

21. **The FAQ and back**: drop `ggg-titan-warrior-sample.build`; click **FAQ** in the band of the site. Click the question « Is my build sent anywhere? », then click it again. Click « How do I get a .build file into the game? », then **Back to the home page** under the questions. Then make the window about 600 pixels high, type in the address bar the address `npm run dev` printed followed by `/faq#sent-anywhere` (`http://localhost:5173/faq#sent-anywhere`), and press Enter. Open « Where do I find a .build file? », click **Legal notice** in the foot, then the Back of the browser; press Back once more. Last, reload `/faq`, press Tab until the ring of the keyboard is on « Where do I find a .build file? », then Enter, and Enter again.
    ✅ The FAQ shows on the graph paper, without the bands: the brand at the top left, **FAQ** white at the top right beside **Report a bug** and **What's next** in blue; « Questions », « Yours isn't here? Ask on Discord, in #pw-help. », then three questions folded, a grey « + » at the right of each. The click opens the answer, sliding down as it fades in, the « + » turning into a blue « − », and the address ends with `/faq#sent-anywhere`; the second click fades it out and slides it up, the « − » a grey « + » again as soon as it starts, and the address ends with `/faq` again. **Back to the home page** fills with blue from the left on hover and gives back « Titan Warrior », its bands and its tab. The address typed opens the FAQ scrolled to « Is my build sent anywhere? », open, the two others closed. Opening « Where do I find a .build file? » makes the address end with `/faq#where-build-file`; Back from the legal notice gives the FAQ at that address, « Where do I find a .build file? » open and the two others closed; the second Back leaves the FAQ for the page before it, without going through `/faq#sent-anywhere`. Enter opens the question and Enter closes it, the ring of the keyboard staying on it.

22. **A folder of the game copied**: on the FAQ, open « How do I get a .build file into the game? ». Make the window 900 pixels wide. Click the icon at the right of the folder of Linux, then, at once, the one of Windows; then click the one of Linux again. Open the file manager (Files on GNOME or Dolphin: Ctrl+L), paste in its address bar and press Enter. On a Windows computer, if one is at hand, copy the folder of Windows the same way and paste it in the address bar of the explorer.
    ✅ « Windows » and « Linux » in white, semi-bold, each over its folder on a dark block, in a monospace font; at 900 pixels the folder of Linux breaks after a « / », never inside a name; under it, in grey, « Is the game in another Steam library? Start the same path from the folder of that library. ». The icon turns white on hover; the click makes « Copied » rise in blue from it and fade within a second; the click on Windows takes the word of Linux away at once and makes it rise from Windows. Pasted, the folder of Linux opens `BuildPlanner` of the game when it is installed in the first Steam library; the folder of Windows opens `C:\Users\<name>\Documents\My Games\Path of Exile 2\BuildPlanner` in the explorer.

23. **A build dropped on the legal notice**: click **Legal notice** in the foot, then drop `pob-twobyul-deadeye.build` on it.
    ✅ The page of the build shows at once, at the address of the home page: « TwobyulDeadeye », its bands and its tab.

24. **The sample build**: click **Open a sample build**, beside Paste JSON under the zone. Close the private window, open a new one at the address, and click **Paste JSON**, then **Drop a file instead**.
    ✅ Paste JSON and Open a sample build on one line, in blue, a grey dot between them; the click shows at once the page of « Sample · Ice Shot Deadeye », by Pathweaver, its tab in the band, no warning in its header. While the zone is the field, only « Drop a file instead » is under it; Open a sample build comes back with the zone.

25. **Your own scenarios**: whatever else you want to try.

## Results

| Test | Result | Remark |
|---|---|---|
| 1. Several files dropped | | |
| 2. A build and an image dropped together | | |
| 3. Choose files | | |
| 4. Files over the page | | |
| 5. An image alone | | |
| 6. A broken .build | | |
| 7. Two, then seven files refused | | |
| 8. A paste from poe.ninja | | |
| 9. Back to the files | | |
| 10. A text refused | | |
| 11. + in the band | | |
| 12. Six builds in a narrow window | | |
| 13. What's next | | |
| 14. The links of the About tab | | |
| 15. The level band | | |
| 16. The arrows of a field and under a box | | |
| 17. The window of « N changes » | | |
| 18. The warnings | | |
| 19. The passives the tree doesn't draw | | |
| 20. The skills of the Overview | | |
| 21. The FAQ and back | | |
| 22. A folder of the game copied | | |
| 23. A build dropped on the legal notice | | |
| 24. The sample build | | |
| 25. Your own scenarios | | |
