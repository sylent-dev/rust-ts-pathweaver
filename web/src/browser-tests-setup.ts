// Loaded before each file of the browser tests (vite.config.ts, the project `browser`).
//
// A file runs in a page of Chromium that the next files of its session use too, one after the
// other, in an order that changes from run to run. The wish for less motion a test asks for
// (`commands.setMotion`) belongs to that page: left on, it reaches the next file, where the fluid
// of the graph paper draws no canvas, and where every motion is still (first seen on 2026-12-02:
// the last test of the FAQ left it on for the first visit). Given back before each test, here,
// whatever the file and however the test before ended: a test asks for less motion and need not
// give it back. Before the `beforeEach` of the file, which may ask for it again.
//
// The library, emptied before each test, once the writes of the test before are done: the builds
// a test opens join it, in the IndexedDB of the page, which the next files share.
//
// The core, loaded before the file, which the game data of the tests read their tree through
// (`keptTreeInTests`); a test that loads it again finds it loaded.

import { beforeEach } from 'vitest';
import { commands } from 'vitest/browser';
import { loadCore } from '#lib/core.ts';
import { library } from '#lib/library/library.ts';
import { clearIndexedDbStorage } from '#lib/library/library-storage.ts';

await loadCore();

beforeEach(async () => {
	await commands.setMotion('no-preference');
	await library.written();
	await clearIndexedDbStorage();
});
