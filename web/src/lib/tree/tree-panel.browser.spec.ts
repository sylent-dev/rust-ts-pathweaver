// The panel of the passive tree on the page of a build, in a real browser: the tree of the game
// drawn in the Overview, beside the right column, and alone on the Tree tab.

import { flushSync } from 'svelte';
import { afterEach, describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import BuildTabPanel from '#lib/build/BuildTabPanel.svelte';
import { mountForTest, unmountEveryComponent } from '#lib/mounted-components.test-helper.ts';
import { shownTab } from '#lib/page/build-tab.svelte.ts';
import { pageGameData } from '#lib/page/game-data.svelte.ts';
import { openBuilds } from '#lib/page/open-builds.svelte.ts';
import { openedBuild } from '#lib/page/opened-build.test-helper.ts';
import { resetPageState } from '#lib/page/page-state.test-helper.ts';
import '#lib/style/tokens.css';
import '#lib/style/base.css';

afterEach(async () => {
	unmountEveryComponent();
	await resetPageState();
	document.body.replaceChildren();
});

/** The panel of the tabs of a build shown in a page of 960 pixels, the game data loaded. */
async function panelOfABuild(): Promise<HTMLElement> {
	await page.viewport(960, 800);
	await pageGameData.load();
	const build = openedBuild('a build');
	openBuilds.open(build);
	const target = document.createElement('div');
	target.style.cssText = 'position: absolute; left: 0; top: 0; width: 960px;';
	document.body.append(target);
	mountForTest(BuildTabPanel, { target, props: { id: 'panel', build } });
	flushSync();
	return target;
}

/** The canvas of the tree in the panel. */
function canvasIn(panel: HTMLElement): HTMLCanvasElement {
	const canvas = panel.querySelector('canvas');
	if (canvas === null) {
		throw new Error('no canvas of the tree');
	}
	return canvas;
}

/** How many pixels of a canvas hold something. */
function paintedPixelCount(canvas: HTMLCanvasElement): number {
	const pixels = canvas.getContext('2d')?.getImageData(0, 0, canvas.width, canvas.height).data;
	let count = 0;
	for (let alphaAt = 3; alphaAt < (pixels?.length ?? 0); alphaAt += 4) {
		if ((pixels?.[alphaAt] ?? 0) > 0) {
			count += 1;
		}
	}
	return count;
}

describe('the panel of the passive tree', () => {
	it('draws the tree of the game in the Overview, in the room the right column leaves', async () => {
		const panel = await panelOfABuild();

		const canvas = canvasIn(panel);

		// 960 pixels less the 330 of the column: the line between the two has no width in the style.
		await expect.poll(() => [canvas.clientWidth, canvas.clientHeight]).toEqual([630, 668]);
		await expect.poll(() => paintedPixelCount(canvas)).toBeGreaterThan(3_917);
	});

	it('draws the tree alone on the Tree tab, in the whole window', async () => {
		const panel = await panelOfABuild();

		shownTab.show('tree');
		flushSync();

		const canvas = canvasIn(panel);
		await expect.poll(() => [canvas.clientWidth, canvas.clientHeight]).toEqual([960, 668]);
		await expect.poll(() => paintedPixelCount(canvas)).toBeGreaterThan(3_917);
	});
});
