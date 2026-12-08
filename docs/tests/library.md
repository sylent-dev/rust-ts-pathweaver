# The library: the tests (8b, 8c1, 8c2)

Since 8b, the page keeps in the browser every build opened, and the open builds as they change (their order in the band, the level of each, the one shown): at the next visit, they open again as they were left, the page showing nothing but its graph paper until they do. Since 8c1, the library has its page, reached by the brand and **My library** in the band of the site; since 8c2, a row per build, and the library is the home page once no build is open. These tests check what only a real browser shows: the page loaded again, the browser closed and started again, the way to the library with the router of the website, and its rows. Run the tests in a row. A ✅ is enough when it works; detail only what goes wrong.

## Before

1. In the folder of the project, on the branch of the step: `cd web && npm run dev`, then open the address it prints.
2. Run every test in Firefox, then again in a Chromium (Chrome, Edge, Brave), each in a normal window, not a private one: the tests need what the browser keeps.
3. The browser keeps the data of sites when it closes (Firefox: Settings, Privacy & Security, Cookies and Site Data, « Delete cookies and site data when Firefox is closed » off; a Chromium: in the site settings of Privacy and security, the data of sites not deleted when every window closes): else test 2 fails whatever the code.
4. When the page shows a build or the library of an earlier run, delete the data of the site, until the first visit shows (Firefox: the padlock of the address bar, « Clear cookies and site data »; a Chromium: the padlock, « Site settings », « Delete data »), then reload.
5. The sample build, opened by **Open a sample build** on the first visit, and the files of `inputs/builds/`: `poe2-tools-fubgun-ice-shot-campaign.build`, `ggg-titan-warrior-sample.build`.

## The tests

1. **The page loaded again**: open the sample build and press ← four times. Drop `poe2-tools-fubgun-ice-shot-campaign.build` and click ◀. Drop `ggg-titan-warrior-sample.build`, then click the tab of the Ice Shot campaign. Reload the page (F5), watching it as it comes back. Click the tab of « Sample · Ice Shot Deadeye ». Then close the tab of « Titan Warrior » with its × and reload again.
   ✅ Before the reload, the level band of the sample says 70, that of the campaign 60. Once reloaded, the page shows its graph paper alone for an instant, never the drop zone of the first visit; then the three tabs come back in the same order, « Sample · Ice Shot Deadeye », the campaign, « Titan Warrior », the campaign shown at 60. The sample shows at 70. After the second reload, two tabs, the sample shown.

2. **The browser closed and started again**: with the two builds of test 1 open, the sample shown, quit the browser, every window (Ctrl+Q), and start it again at the address. Then open a private window at the same address (Firefox: Ctrl+Shift+P; a Chromium: Ctrl+Shift+N). Last, in the normal window, close both tabs with their × and reload.
   ✅ The browser started again shows the two tabs in their order, the sample shown at 70, the campaign at 60 when its tab is clicked. The private window shows the first visit, no build open: it doesn't share the builds of the normal window. Both tabs closed, the library shows under the band of the site alone, without the band of the open builds; the reload shows its graph paper alone for an instant, then the library again, never the first visit.

3. **The way to the library**: in the library test 2 leaves, click the row of « Sample · Ice Shot Deadeye », then click **My library** in the band of the site. Drop `ggg-titan-warrior-sample.build` on the library. Click **My library** again, then **Paste JSON**, then press Esc. Click the tab of « Titan Warrior », then the brand « Pathweaver » at the left of the band. Click the tab of « Titan Warrior », then **FAQ**, then the brand at the top left of the FAQ. Last, click the tab of « Titan Warrior », then Ctrl+click **My library**.
   ✅ My library shows the library under the two bands: « My library », the strip « Add a build » over « Drop .build files here, or click to choose them » with **Paste JSON** against its right, « Your builds stay in this browser. Nothing is sent anywhere. », the foot of the site at the bottom; My library in white, no tab the current one, the tab of the sample still in the band. The build dropped opens and is shown, in a second tab. Paste JSON turns the strip into a field, taller, the button saying **Drop a file instead**; Esc gives the strip back. The brand shows the library too, from the page of a build and from the FAQ, the two tabs still in the band. Ctrl+click opens the website in a new tab of the browser, and the first tab still shows « Titan Warrior ».

4. **The rows of the library**: in the first tab of the browser, the one test 3 opened with Ctrl+click closed, with the two builds of test 3 open, « Titan Warrior » shown, drop `poe2-tools-fubgun-ice-shot-campaign.build`, then click **My library**. Hover the rows one after the other. Click the row of the sample. Click **My library**, close the tab of « Titan Warrior » with its ×, then click its row. Last, close every tab with its ×.
   ✅ Beside « My library », « 3 builds · the last opened first » in grey. Under the strip, three rows touching, one in two a shade lighter, each lighter still under the pointer: « Ice Shot - Campaign », « Titan Warrior », « Sample · Ice Shot Deadeye », in that order; each with its portrait in colour on its left, the full height of the row, its name over « by Fubgun · Deadeye (Ranger) · levels 1–100 », « by Grinding Gear Games · Titan (Warrior) · snapshot », « by Pathweaver · Deadeye (Ranger) · levels 1–100 », and « today, » and the time on its right. The row of the sample shows its tab at the level it was left at, the order of the rows unchanged when My library is clicked again. The row of « Titan Warrior », its tab closed, opens it again, shown in a tab, and it is the first row of the library. Every tab closed, the library shows, its three rows still there.

5. **Your own scenarios**: whatever else you want to try (a pasted build, the FAQ opened then left, a level dragged on the track then the page reloaded at once, two pages of Pathweaver side by side, a build opened yesterday).

## Results

| Test | Result | Remark |
|---|---|---|
| 1. The page loaded again | | |
| 2. The browser closed and started again | | |
| 3. The way to the library | | |
| 4. The rows of the library | | |
| 5. Your own scenarios | | |
