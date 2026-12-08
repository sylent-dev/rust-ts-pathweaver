# The website online: the tests (step 3, 6a, the favicon, 8bis-b)

The website is published to Cloudflare at each merge into `main`, at its own domain; these tests check that the address answers, that the core in WebAssembly loads there as it does on the owner's machine, that Cloudflare sends the headers of `web/static/_headers`, and that the links to Ko-fi open its page in a new tab without the page loading anything from it before. Run the tests in a row. A ✅ is enough when it works; detail only what goes wrong.

## Before

1. The pull request merged and the workflow **Deploy** green on `main` (the tab Actions of the repository).
2. Run the tests 1 to 7 in Firefox, then in a Chromium (Chrome, Edge, Brave), each in a private window, so that no copy of the website kept by the browser answers in its place; run the test 1 on the phone as well.
3. The file `inputs/builds/maxroll-aer0-ice-shot-amazon.build`, the largest of the corpus (71 KB).

## The tests

1. **The address**: type `pathweaver.sylent.tools` in the address bar.
   ✅ The page opens over `https://`, its padlock without a warning; it shows « Weave your path to level 100 » and the zone « Add your first build », never « The core of Pathweaver could not load. » under it. On the phone, held upright, one message in place of the page (4e1): the brand at the top, the yellow sticky note with its face, « It needs a wider screen » in large letters, and « The passive tree needs room to unfold » under it, nothing cut at the edges.

2. **A build opens**: drop the file of the corpus on the page.
   ✅ The page of the build shows « aer0's Ice Shot Amazon - Variant 1 » in its header, « by aer0 · Amazon Huntress » under it with its portrait (the core in WebAssembly read it, the game data loaded), never the zone saying « That build can't be read ».

3. **The headers**: open the tools of the browser (F12), tab Network, and reload the page.
   ✅ The response of the page itself (the first line, `/`) has `x-content-type-options: nosniff`, `x-frame-options: DENY` and `referrer-policy: strict-origin-when-cross-origin`; a file of `/_app/immutable/` (a `.js` or the `.wasm`) has `cache-control: public, max-age=31536000, immutable`; the `.wasm` (`pathweaver_bg….wasm`) has `content-type: application/wasm` (with another type the core still loads, more slowly, so the test 2 doesn't show it).

4. **Nothing from elsewhere**: in the same tab Network, after the reload, look at the column Domain (in Chromium, right-click the titles of the columns to show it).
   ✅ Every request goes to `pathweaver.sylent.tools`, the two fonts (`manrope-latin….woff2`, `archivo-latin….woff2`) included, none to another site (`cloudflareinsights.com`, `fonts.googleapis.com`, a script), and none has a path under `/cdn-cgi/`, where Cloudflare puts the scripts it adds.

5. **The sample build online**: reload the page; on the first visit, click **Open a sample build**, beside Paste JSON, the tab Network still open.
   ✅ The page of « Sample · Ice Shot Deadeye » shows at once, no warning in its header; in the tab Network, `sample.build` answers 200, from `pathweaver.sylent.tools` (Cloudflare serves a file in `.build`).

6. **The favicon**: look at the tab of the page with the system in its light scheme, then in its dark scheme (the setting of the desktop), the page reloaded each time; then open `pathweaver.sylent.tools/favicon.svg` in a tab of its own. A theme of the browser that forces its own colours (a dark theme of Firefox on a light system) may draw a dark tab over a light system: judge the P by the colour of the tab.
   ✅ The tab shows the mark of Pathweaver beside the title, its three bars in blue, its P dark on a light tab and light on a dark tab, never the grey globe of a page without an icon; `/favicon.svg` opens as the mark alone, not a page « Not found ».

7. **The links to Ko-fi**: reload the page, the tab Network open and empty, and look at the top of the first visit; click **Support it on Ko-fi**. Back on the tab of Pathweaver, click **Open a sample build**, scroll to the bottom of the page if the bar there isn't in view, and click **Support** at the right of the bar there, then **Discord** beside it.
   ✅ At the very top of the page, above the brand, a dark line: « Pathweaver is free. » in grey and « Support it on Ko-fi » in blue, bold; before the click, no request of the tab Network goes to `ko-fi.com` (filter on `ko-fi`: nothing). The click opens `https://ko-fi.com/sylentdev` in a new tab, the first visit still in its own. Under the page of the sample, a bar of the colour of the tree: « Path of Exile 2 · 0.5.5 » on its left, **Discord** and **Support** in blue on its right; Support opens the same page of Ko-fi in a new tab, Discord the invitation to the server of Sylent in another, the page of the build still in its own.

8. **Your own scenarios**: whatever else you want to try.

## Results

| Test | Result | Remark |
|---|---|---|
| 1. The address (Firefox, Chromium, phone) | | |
| 2. A build opens | | |
| 3. The headers | | |
| 4. Nothing from elsewhere | | |
| 5. The sample build online | | |
| 6. The favicon (light, dark) | | |
| 7. The links to Ko-fi | | |
| 8. Your own scenarios | | |
