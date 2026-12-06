// The icons that rise behind the cards of What's next, in a real browser: drawn from the sheet of
// the icons in colour once it has loaded, rising, none with less motion nor without the sheet.

import { flushSync } from 'svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { commands } from 'vitest/browser';
import type { DrawnPassive } from '#lib/core.ts';
import { mountForTest, unmountEveryComponent } from '#lib/mounted-components.test-helper.ts';
import type { TreeOfTheGame } from '#lib/game-data/game-data.ts';
import { treeOf } from '#lib/tree/tree.test-helper.ts';
import RisingIcons from './RisingIcons.svelte';

afterEach(() => {
	unmountEveryComponent();
	document.body.replaceChildren();
	vi.restoreAllMocks();
});

/** Two notables, their icons of 32 pixels side by side in a sheet of 256 by 256 pixels. */
const twoNotables: TreeOfTheGame = treeOf(
	[
		{ x: 0, y: 0, kind: 'notable', iconIndex: 1 },
		{ x: 100, y: 0, kind: 'notable', iconIndex: 0 }
	] satisfies DrawnPassive[],
	{
		scale: 0.5,
		icons: [
			{ x: 0, y: 0, width: 32, height: 32 },
			{ x: 32, y: 0, width: 32, height: 32 }
		],
		frames: {}
	}
);

/** The icons shown, once the component has had the time to load its sheet. */
async function iconsOf(tree: TreeOfTheGame): Promise<HTMLElement[]> {
	const box = document.createElement('div');
	box.style.cssText = 'position: relative; width: 640px; height: 480px;';
	document.body.append(box);
	mountForTest(RisingIcons, { target: box, props: { tree } });
	flushSync();
	// Long enough for a sheet written in the page to load.
	await new Promise((resolve) => setTimeout(resolve, 200));
	return [...box.querySelectorAll<HTMLElement>('.rising > span')];
}

describe("the icons that rise behind the cards of What's next", () => {
	it('draws fourteen icons of the notables from the sheet of the icons in colour', async () => {
		const icons = await iconsOf(twoNotables);

		expect(icons).toHaveLength(14);
		const [first, second] = icons.map((icon) => getComputedStyle(icon));
		// The icon of the first notable, the second of its sheet, 18 pixels wide: the sheet of 256
		// pixels scaled by 18/32.
		expect([
			first?.backgroundImage,
			first?.width,
			first?.backgroundPosition,
			first?.backgroundSize
		]).toEqual([`url("${twoNotables.sheetAddresses.icons}")`, '18px', '-18px 0px', '144px 144px']);
		expect([second?.width, second?.backgroundPosition, icons[1]?.style.left]).toEqual([
			'24px',
			'0px 0px',
			'53%'
		]);
	});

	it('makes them rise without end, each at its own moment, without catching the pointer', async () => {
		const icons = await iconsOf(twoNotables);

		const [first, second] = icons.map((icon) => getComputedStyle(icon));
		expect([first?.animationIterationCount, first?.animationDelay, second?.animationDelay]).toEqual(
			['infinite', '0s', '-0.37s']
		);
		expect(getComputedStyle(icons[0]?.parentElement ?? document.body).pointerEvents).toBe('none');
	});

	it('draws none when the system asks for less motion', async () => {
		await commands.setMotion('reduce');

		expect(await iconsOf(twoNotables)).toEqual([]);
	});

	it('draws none when the sheet cannot load, and says so', async () => {
		const logged = vi.spyOn(console, 'error').mockImplementation(() => undefined);
		const tree = {
			...twoNotables,
			sheetAddresses: { ...twoNotables.sheetAddresses, icons: 'data:image/webp;base64,' }
		};

		expect(await iconsOf(tree)).toEqual([]);
		expect(logged.mock.calls.map(([said]) => said)).toEqual([
			'whats-next: the sheet of the icons could not load'
		]);
	});
});
