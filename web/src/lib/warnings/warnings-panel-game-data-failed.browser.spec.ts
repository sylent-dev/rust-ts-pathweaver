// The warnings panel of the About tab and « N warnings » of the header when the game data of the
// page couldn't load, in a file of its own: it replaces their load by one that fails, for every
// test of the file.

import { flushSync } from 'svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import AboutTab from '#lib/about/AboutTab.svelte';
import BuildHeader from '#lib/build/BuildHeader.svelte';
import type { BuildWarnings, ShownBuild } from '#lib/core.ts';
import { pageGameData } from '#lib/page/game-data.svelte.ts';
import { mountForTest, unmountEveryComponent } from '#lib/mounted-components.test-helper.ts';
import {
	buildWithWarnings,
	ROLLING_SLAM_OF_ANOTHER_FOLDER_ID,
	skillGemEntry
} from './warned-build.test-helper.ts';

vi.mock('#lib/game-data/game-data.ts', async (importOriginal) => ({
	...(await importOriginal<typeof import('#lib/game-data/game-data.ts')>()),
	loadGameData: () => Promise.reject(new Error('offline'))
}));

afterEach(() => {
	unmountEveryComponent();
});

/** A build of an unknown skill and these warnings of the core. */
function buildOfAnUnknownSkillAnd(warningsOfTheCore: Partial<BuildWarnings>): ShownBuild {
	return buildWithWarnings([skillGemEntry(ROLLING_SLAM_OF_ANOTHER_FOLDER_ID)], warningsOfTheCore);
}

/** Waits until the load of the game data the component mounted starts has failed. */
async function untilTheGameDataFailed(): Promise<void> {
	await vi.waitFor(() => {
		expect(pageGameData.state.kind).toBe('failed');
	});
	flushSync();
}

/** The warnings panel of the About tab of a build of an unknown skill and these warnings. */
async function warningsPanelOfABuildOf(
	warningsOfTheCore: Partial<BuildWarnings>
): Promise<HTMLElement | null> {
	const build = buildOfAnUnknownSkillAnd(warningsOfTheCore);
	mountForTest(AboutTab, { target: document.body, props: { build } });
	await untilTheGameDataFailed();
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
			crowdedLevels: [{ level: 2, changeCount: 1200 }]
		});

		const title = warningsPanel?.querySelector('h3');
		expect([
			title?.textContent.trim(),
			warningsPanel?.getAttribute('aria-labelledby'),
			title?.id,
			warningsPanel?.querySelectorAll('.line').length
		]).toEqual(['1 warning', 'warnings-title', 'warnings-title', 1]);
	});

	it('draws no « N warnings » in the header for a file without a warning', async () => {
		const build = buildOfAnUnknownSkillAnd({});
		mountForTest(BuildHeader, { target: document.body, props: { build } });
		await untilTheGameDataFailed();

		expect(document.querySelector('header .warning-count')).toBeNull();
	});
});
