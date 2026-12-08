# The library: the tests (8b, 8c1, 8c2, 8d1, 8d2, 8bis-b)

Since 8b, the page keeps in the browser every build opened, and the open builds as they change (their order in the band, the level of each, the one shown): at the next visit, they open again as they were left, the page showing nothing but its graph paper until they do. Since 8c1, the library has its page, reached by the brand and **My library** in the band of the site; since 8c2, a row per build, and the library is the home page once no build is open; since 8d1, the bin of a row, which asks, then removes the build for good; since 8d2, a storage that doesn't open within 2 seconds is given up, the builds of the visit kept in the memory of the page, as in a browser that refuses to keep them. These tests check what only a real browser shows: the page loaded again, the browser closed and started again, the way to the library with the router of the website, its rows, a build removed for good, and the storage of the browser that never answers, forgets or refuses. Run the tests in a row. A ✅ is enough when it works; detail only what goes wrong.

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
   ✅ My library shows the library under the two bands: « My library », the strip « Add a build » over « Drop .build files here, or click to choose them » with **Paste JSON** against its right, « Your builds stay in this browser. Nothing is sent anywhere. », at the bottom of the window the bar « Path of Exile 2 · 0.5.5 » with Discord and Support on its right, no foot of the site; My library in white, no tab the current one, the tab of the sample still in the band. The build dropped opens and is shown, in a second tab. Paste JSON turns the strip into a field, taller, the button saying **Drop a file instead**; Esc gives the strip back. The brand shows the library too, from the page of a build and from the FAQ, the two tabs still in the band. Ctrl+click opens the website in a new tab of the browser, and the first tab still shows « Titan Warrior ».

4. **The rows of the library**: in the first tab of the browser, the one test 3 opened with Ctrl+click closed, with the two builds of test 3 open, « Titan Warrior » shown, drop `poe2-tools-fubgun-ice-shot-campaign.build`, then click **My library**. Hover the rows one after the other. Click the row of the sample. Click **My library**, close the tab of « Titan Warrior » with its ×, then click its row. Last, close every tab with its ×.
   ✅ Beside « My library », « 3 builds · the last opened first » in grey. Under the strip, three rows touching, one in two a shade lighter, each lighter still under the pointer: « Ice Shot - Campaign », « Titan Warrior », « Sample · Ice Shot Deadeye », in that order; each with its portrait in colour on its left, the full height of the row, its name over « by Fubgun · Deadeye (Ranger) · levels 1–100 », « by Grinding Gear Games · Titan (Warrior) · snapshot », « by Pathweaver · Deadeye (Ranger) · levels 1–100 », and « today, » and the time on its right. The row of the sample shows its tab at the level it was left at, the order of the rows unchanged when My library is clicked again. The row of « Titan Warrior », its tab closed, opens it again, shown in a tab, and it is the first row of the library. Every tab closed, the library shows, its three rows still there.

5. **A build removed**: in the library test 4 leaves (« Titan Warrior », « Ice Shot - Campaign », « Sample · Ice Shot Deadeye », none open), click the row of « Titan Warrior », then **My library**. Hover the bin at the right of its row, then click it. Click **Cancel**. Then, with the keyboard only (Cancel gave it back to that bin): press Enter, then Esc; press Tab twice, to the bin of « Ice Shot - Campaign », press Enter, then Shift+Tab, to **Remove**, and Enter. Click the bin of « Titan Warrior », then **Remove**. Last, reload the page.
   ✅ Under the pointer, the bin turns red and its lid lifts a pixel. Clicked, the row asks in its place, in a red shade: « Remove “Titan Warrior” from the library for good? », then « Its tab closes too. » in grey, a red **Remove** and **Cancel**. Cancel gives the row back, the tab of « Titan Warrior » still in the band. Enter on the bin makes the row ask, the ring of the keyboard on **Cancel**; Esc gives the row back, the ring on the bin. The row of the campaign asks without « Its tab closes too. »; removed, its row is gone, the ring of the keyboard on the row after it, the sample's, and beside the title, « 2 builds · the last opened first ». « Titan Warrior » removed, its row and its tab are gone, with the band of the open builds, and beside the title, « 1 build · the last opened first ». Reloaded, the library shows the sample alone.

6. **The last build removed**: in the library test 5 leaves, click the bin of « Sample · Ice Shot Deadeye », then **Remove**. Reload the page. Then click **Open a sample build**, and close its tab with its ×.
   ✅ Removed, the page shows the first visit at once: its drop zone, **Paste JSON** and **Open a sample build**, no band at the top. Reloaded, the first visit again. The sample opens as a new build: its tab closed, the library shows it alone, « 1 build · the last opened first », opened « today, » at the time of now.

7. **A storage that never answers**: in the library test 6 leaves (the sample alone, no build open), open a second tab of the browser at the same address. In that second tab, open the console of the browser (F12, then the Console tab), type `allow pasting` and Enter if it asks, then paste this line and press Enter; it holds the storage of the website busy, without changing anything kept, until its tab closes (its `2` is one more than `DATABASE_VERSION` of `web/src/lib/library/library-storage.ts`: raised with it):

   ```js
   const r = indexedDB.open('pathweaver', 2); r.onupgradeneeded = () => { const busy = () => { r.transaction.objectStore('builds').count().onsuccess = busy; }; busy(); };
   ```

   Go back to the first tab, open its console too, and reload it (F5), watching it. Then close the second tab, and reload the first one again.
   ✅ Reloaded while the second tab holds the storage, the first tab shows its graph paper alone for about 2 seconds, then the first visit, never the library; its console then says « library: the browser keeps nothing, the builds are kept for this visit », with « the storage didn't open within 2000 ms ». The second tab closed, the reload shows the library again, the sample in it.

8. **A private window**: open a private window at the address (Firefox: Ctrl+Shift+P; a Chromium: Ctrl+Shift+N). Click **Open a sample build**, drop `ggg-titan-warrior-sample.build`, then reload (F5). Click **My library**. Then close the private window, every private window, and open a new one at the address.
   ✅ The private window first shows the first visit. Reloaded, its two tabs come back, the Titan Warrior shown; My library shows two rows, « Titan Warrior » and « Sample · Ice Shot Deadeye ». The new private window shows the first visit again, no build open: the builds were forgotten once it closed. Nothing on the page says that the window is private.

9. **The data of the site blocked**: in a normal window, block the data of this site for the address of the development server (Firefox: Settings, Privacy & Security, Cookies and Site Data, **Manage Exceptions…**, the address, **Block**, **Save Changes**; a Chromium: Settings, Privacy and security, Site settings, **On-device site data**, **Not allowed to save data on your device**, **Add**, the address). Load the address, with its console open. Click **Open a sample build**, drop `ggg-titan-warrior-sample.build`, click **My library**, then close the tab of « Titan Warrior » with its ×. Reload the page. Last, remove the exception.
   ✅ The page works as in a window that keeps the builds: the two builds open in two tabs; My library shows their two rows; « Titan Warrior » closed, its tab is gone and its row stays. Nothing on the page says that the builds aren't kept; the console says « library: the browser keeps nothing, the builds are kept for this visit » once, at once, with an error of the browser, never « the storage didn't open within 2000 ms », which would mean the browser makes the page wait rather than refuse. Reloaded, the first visit shows, no build open, never the library: nothing was kept.

10. **Your own scenarios**: whatever else you want to try (a pasted build, a build removed then dropped again, the FAQ opened then left, a level dragged on the track then the page reloaded at once, two pages of Pathweaver side by side, a build opened yesterday).

## Results

| Test | Result | Remark |
|---|---|---|
| 1. The page loaded again | | |
| 2. The browser closed and started again | | |
| 3. The way to the library | | |
| 4. The rows of the library | | |
| 5. A build removed | | |
| 6. The last build removed | | |
| 7. A storage that never answers | | |
| 8. A private window | | |
| 9. The data of the site blocked | | |
| 10. Your own scenarios | | |
