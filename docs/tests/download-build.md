# Downloading a build: the tests (7a, 7b)

The header of a build and the colophon of its About tab show its file, « Download .build » over its size: a click downloads the file exactly as it was opened, under the name of the build, and opens under the header a box that says where the game reads it, the folder of the system of the browser first, with an icon that copies it as in the FAQ; a drag takes the file out of the page in a Chromium. These tests check what only a real browser and a real desktop show: the file saved on the disk, the drag to a folder, the clipboard, the system of the browser. Run the tests in a row. A ✅ is enough when it works; detail only what goes wrong.

## Before

1. In the folder of the project, on the branch of the step: `cd web && npm run dev`, then open the address it prints.
2. Run every test in Firefox, then the tests 1, 2 and 4 again in a Chromium (Chrome, Edge, Brave).
3. Before each test, start from the first visit in a new private window, the private window of the test before closed (Firefox: Ctrl+Shift+P; a Chromium: Ctrl+Shift+N), at the address of step 1: since the library (8b), a reload opens again the builds left open, and a private window forgets them once closed.
4. The sample build, opened by **Open a sample build** on the first visit, and the files of `inputs/builds/`: `companion-fixture-deadeye.build` (its fields in an order the core wouldn't write), `chatgpt-untether-gemling.build` (a « / » in its name).
5. A terminal in the folder of the project, for `cmp`, and the folder where the browser saves its downloads (`~/Downloads` by default). Before the tests of each browser, delete from it the `.build` files of an earlier run: a browser saves a second file of the same name as `… (1).build`, and `cmp` would read the first.

## The tests

1. **The file saved, as it was**: open the sample build. Look at the right of the header, leave the pointer on the file, then click it. Then open `companion-fixture-deadeye.build` and `chatgpt-untether-gemling.build` with + in the band of the open builds, and download each from the header. Compare each file saved with its source: `cmp web/static/sample.build ~/Downloads/"Sample · Ice Shot Deadeye.build"`, `cmp inputs/builds/companion-fixture-deadeye.build ~/Downloads/"Fixture Deadeye.build"`, `cmp inputs/builds/chatgpt-untether-gemling.build ~/Downloads/"Gemling Legionnaire — Untether Physical Bleed Mana — 123 Passives.build"`. Last, drop one of the files saved on the page.
   ✅ At the right of the header, a white page with a folded corner and « .build » on it, beside « Download .build » in blue over « 29 KB » in grey; « Download .build » turns to the colour of the text on hover, and the tooltip says « Sample · Ice Shot Deadeye.build ». The click saves the file under that name, without a « .json » or a « .txt » added. The Gemling's file is named with a space where its name writes « / ». Each `cmp` prints nothing: the files are the same, byte for byte. The file dropped opens as its source did.

2. **The box**: open the sample build and click the file in the header. Click the other system on the right of the box, then the first again. Click the file once more. Click it again, then press Esc. Click it again, then click the tree. Open the **About** tab and click the file at the foot of the colophon.
   ✅ Under the header, against its right edge, a dark box pops open: « WHERE THE GAME READS IT » small in grey, **Windows** and **Linux** on its right, the system of the computer in the colour of the text and semi-bold (test 4); the folder of that system on a black block, in a monospace font, broken after a slash only, the copy icon on its right; for Linux, « Is the game in another Steam library? Start the same path from the folder of that library. » under it; then « The game watches this folder: a file put there shows in its Build Planner. » The other system shows its folder, the box stays open. The second click on the file closes the box and downloads nothing more: the list of the downloads of the browser gains no line. Esc closes it; a click on the tree closes it. From the colophon, the file downloads and the box opens under the header.

3. **The folder copied**: open the sample build, click the file, then the copy icon of the folder shown. Paste the clipboard in the address bar of the file manager (Dolphin, Files, the Explorer of Windows) and press Enter. Then click the icon twice quickly.
   ✅ « Copied » in blue rises over the icon and fades away in about a second. The file manager opens the `BuildPlanner` folder of the game when the game is installed (else it says the folder doesn't exist: the path is still the one pasted, whole). Two quick clicks show the word once, started again, never two words.

4. **The system shown first**: on Linux (a Steam Deck too), open the sample build and click the file; then on Windows, if one is at hand.
   ✅ On Linux, **Linux** is the system shown first, with `~/.local/share/Steam/steamapps/compatdata/2694490/pfx/drive_c/users/steamuser/Documents/My Games/Path of Exile 2/BuildPlanner`; on Windows, **Windows**, with `%USERPROFILE%\Documents\My Games\Path of Exile 2\BuildPlanner`.

5. **The drag**: in a Chromium, open the sample build and drag the file of the header onto the desktop or into a folder open in the file manager. Then do the same in Firefox.
   ✅ In the Chromium, a file « Sample · Ice Shot Deadeye.build » appears where it is dropped, the same as `web/static/sample.build` (`cmp` prints nothing). In Firefox, nothing is saved: the drag takes no file, which `specs.md` allows.

6. **Where the game reads the builds**: open the sample build, then the **About** tab. Read the foot of the description, then click **the FAQ** in it.
   ✅ Under the description, small and grey: « The game reads the builds of its Build Planner in a folder of its own: the FAQ says where. », « the FAQ » in blue, turning to the colour of the text on hover. The click opens the FAQ with « How do I get a .build file into the game? » open, its folders in it, and the address ends with `/faq#build-in-game`.

7. **Your own scenarios**: whatever else you want to try (a build pasted with Paste JSON and downloaded, a file of the corpus that opens with warnings, a small window).

## Results

| Test | Result | Remark |
|---|---|---|
| 1. The file saved, as it was | | |
| 2. The box | | |
| 3. The folder copied | | |
| 4. The system shown first | | |
| 5. The drag | | |
| 6. Where the game reads the builds | | |
| 7. Your own scenarios | | |
