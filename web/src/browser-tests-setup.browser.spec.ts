// The setup of the browser tests (browser-tests-setup.ts): a test that asks for less motion and
// leaves it on doesn't hand it to the test after it, in this file or in the next one of its page.

import { expect, it } from 'vitest';
import { commands } from 'vitest/browser';

const LESS_MOTION = '(prefers-reduced-motion: reduce)';

it('asks for less motion and leaves it on', async () => {
	await commands.setMotion('reduce');

	expect(matchMedia(LESS_MOTION).matches).toBe(true);
});

it('starts with the motion of the system, whatever the test before left on', () => {
	expect(matchMedia(LESS_MOTION).matches).toBe(false);
});
