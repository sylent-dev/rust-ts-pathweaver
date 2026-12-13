// The state of the page put back as a fresh page has it, for the browser tests: its modules are
// singletons, which a test file shares across its tests.

import { libraryRows } from '#lib/library/library-rows.svelte.ts';
import { shownTab } from './build-tab.svelte.ts';
import { chosenHint } from './chosen-hint.svelte.ts';
import { filesTransfer } from './dropped-files.test-helper.ts';
import { fileDrop } from './file-drop.svelte.ts';
import { openBuilds } from './open-builds.svelte.ts';
import { opening } from './opening.svelte.ts';
import { popup } from './popup.svelte.ts';
import { statsPanel } from './stats-panel.svelte.ts';
import { treeSearch } from './tree-search.svelte.ts';
import { shownWeaponSet } from './weapon-set.svelte.ts';

/** A drag of a file heard by the page from no element, as no test fires one. */
function dragFromNowhere(type: 'dragenter' | 'dragleave'): DragEvent {
	return new DragEvent(type, { dataTransfer: filesTransfer([new File([''], 'a.build')]) });
}

/**
 * Puts the state of the page back as a fresh page has it, for the `afterEach` of a test file: no
 * file refused, no file over the page, no build open, no window open over the page nor the panel
 * of the stats, the Overview the tab shown, the first weapon set, no text searched in the tree,
 * no hint chosen in the Inventory tab, the library not read and no row in it (the tests empty
 * its storage themselves). Two values stay as the last test left them, which nothing reads before it writes them again: the count of the files
 * over the page and whether the files refused were the first visit's.
 */
export async function resetPageState(): Promise<void> {
	// The files still being read first, which would write their refusals after.
	await opening.open([]);
	opening.dismissRefused();
	// Files that enter the page and leave it from the same element: nothing is over it any more.
	fileDrop.enter(dragFromNowhere('dragenter'));
	fileDrop.leave(dragFromNowhere('dragleave'));
	for (const build of openBuilds.all) {
		openBuilds.close(build.contentKey);
	}
	popup.close();
	statsPanel.close();
	shownTab.show('overview');
	shownWeaponSet.show(1);
	treeSearch.search('');
	chosenHint.forget();
	await libraryRows.forget();
}
