// The state of the page put back by the tests, in a real browser, the core loaded.

import { describe, expect, it } from 'vitest';
import { shownTab } from './build-tab.svelte.ts';
import { filesTransfer, NOT_TEXT_FILE } from './dropped-files.test-helper.ts';
import { fileDrop } from './file-drop.svelte.ts';
import { openBuilds } from './open-builds.svelte.ts';
import { openedBuild } from './opened-build.test-helper.ts';
import { opening } from './opening.svelte.ts';
import { popup } from './popup.svelte.ts';
import { resetPageState } from './page-state.test-helper.ts';

/** Where each part of the state of the page stands. */
function pageState(): unknown[] {
	return [
		opening.refused,
		fileDrop.isOver,
		openBuilds.all.length,
		popup.openName,
		shownTab.current
	];
}

describe('the state of the page put back', () => {
	it('is that of a fresh page, after a file refused, files over an element, a build, a window and a tab', async () => {
		await opening.open([NOT_TEXT_FILE]);
		const over = new DragEvent('dragenter', { dataTransfer: filesTransfer([NOT_TEXT_FILE]) });
		document.body.dispatchEvent(over);
		fileDrop.enter(over);
		openBuilds.open(openedBuild('Ember'));
		popup.open('builds-menu');
		shownTab.show('skills');
		const before = pageState();

		await resetPageState();

		expect([before, pageState()]).toEqual([
			[
				[{ kind: 'refused', fileName: 'passive-tree.png', refusal: { reason: 'notText' } }],
				true,
				1,
				'builds-menu',
				'skills'
			],
			[[], false, 0, undefined, 'overview']
		]);
	});

	it('waits for the files still being read, which open and are refused after it otherwise', async () => {
		const reading = opening.open([NOT_TEXT_FILE, new File(['{ "name": "Late" }'], 'late.build')]);

		await resetPageState();
		await reading;

		expect([opening.refused, openBuilds.all.length]).toEqual([[], 0]);
	});
});
