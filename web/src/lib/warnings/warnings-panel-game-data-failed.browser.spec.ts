// The warnings panel of the About tab when the game data of the page couldn't load, in a file of
// its own: it replaces their load by one that fails, for every test of the file.

import { flushSync, mount, unmount } from 'svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import AboutTab from '#lib/about/AboutTab.svelte';
import type { BuildWarnings, OpenedBuild } from '#lib/core.ts';
import { pageGameData } from '#lib/page/game-data.svelte.ts';
import { openedBuild } from '#lib/page/opened-build.test-helper.ts';
import { ROLLING_SLAM_OF_ANOTHER_FOLDER_ID, skillGemEntry } from './warned-build.test-helper.ts';

vi.mock('#lib/game-data/game-data.ts', () => ({
	loadGameData: () => Promise.reject(new Error('offline'))
}));

let mountedAboutTab: ReturnType<typeof mount> | undefined;

afterEach(() => {
	if (mountedAboutTab !== undefined) {
		void unmount(mountedAboutTab);
		mountedAboutTab = undefined;
	}
});

/**
 * The warnings panel of the About tab of a build of an unknown skill and these warnings, once
 * the load of the game data its colophon starts has failed.
 */
async function warningsPanelOfABuildOf(
	warningsOfTheCore: Partial<BuildWarnings>
): Promise<HTMLElement | null> {
	const build: OpenedBuild = {
		...openedBuild('key'),
		gemEntries: [skillGemEntry(ROLLING_SLAM_OF_ANOTHER_FOLDER_ID)],
		warnings: { ...openedBuild('key').warnings, ...warningsOfTheCore }
	};
	mountedAboutTab = mount(AboutTab, { target: document.body, props: { build } });
	await vi.waitFor(() => {
		expect(pageGameData.state.kind).toBe('failed');
	});
	flushSync();
	return document.querySelector('.warnings');
}

describe('the warnings panel when the game data could not load', () => {
	it('says so alone, without a title, for a file without a warning', async () => {
		const warningsPanel = await warningsPanelOfABuildOf({});

		expect([
			warningsPanel?.querySelector('h3'),
			warningsPanel?.getAttribute('aria-labelledby'),
			warningsPanel?.querySelector('.intro')?.textContent,
			warningsPanel?.querySelectorAll('.line').length
		]).toEqual([
			null,
			null,
			"The game data couldn't load: the ids they don't know aren't listed.",
			0
		]);
	});

	it('titles the warnings of the file over it', async () => {
		const warningsPanel = await warningsPanelOfABuildOf({
			crowdedLevels: [{ level: 2, changes: 1200 }]
		});

		const title = warningsPanel?.querySelector('h3');
		expect([
			title?.textContent.trim(),
			warningsPanel?.getAttribute('aria-labelledby'),
			title?.id,
			warningsPanel?.querySelectorAll('.line').length
		]).toEqual(['1 warning', 'warnings-title', 'warnings-title', 1]);
	});
});
