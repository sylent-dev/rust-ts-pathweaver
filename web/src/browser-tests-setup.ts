// Loaded before each file of the browser tests (vite.config.ts, the project `browser`).
//
// A file runs in a page of Chromium that the next files of its session use too, one after the
// other, in an order that changes from run to run. The wish for less motion a test asks for
// (`commands.setMotion`) belongs to that page: left on, it reaches the next file, where the fluid
// of the graph paper draws no canvas, and where every motion is still (first seen on 2026-12-02:
// the last test of the FAQ left it on for the first visit). Given back after each test, here,
// whatever the file: a test asks for less motion and need not give it back.

import { afterEach } from 'vitest';
import { commands } from 'vitest/browser';

afterEach(async () => {
	await commands.setMotion('no-preference');
});
