// The drawer of the inventory of the Overview mounted for the tests in a real browser, and what
// they read of it.

import { flushSync } from 'svelte';
import type { CharmsOfTheGame, ShownCell, ShownInventory } from '#lib/core.ts';
import { mountForTest } from '#lib/mounted-components.test-helper.ts';
import { pageGameData } from '#lib/page/game-data.svelte.ts';
import { openBuilds } from '#lib/page/open-builds.svelte.ts';
import { keptInTests, openedBuild } from '#lib/page/opened-build.test-helper.ts';
import InventoryDrawer from './InventoryDrawer.svelte';

/** What the core gives of the inventory at a level, the charms of the game data given. */
export type InventoryAt = (level: number, charms: CharmsOfTheGame) => ShownInventory;

/**
 * The drawer of a build of these cells at every level, or of the cells the core gives, and of
 * this count of hints, at the level of the build shown (1 without one), in a column of 330 pixels,
 * which the card of a slot lies beside, the game data of the page loaded.
 */
export async function drawerOf(
	cells: ShownCell[] | InventoryAt,
	hintCount = 1
): Promise<HTMLElement> {
	await pageGameData.load();
	const target = document.createElement('div');
	target.style.width = '330px';
	document.body.append(target);
	const inventoryAt: InventoryAt = Array.isArray(cells) ? () => ({ cells }) : cells;
	const build = openedBuild('key');
	mountForTest(InventoryDrawer, {
		target,
		props: {
			build: {
				totals: { ...build.totals, hints: hintCount },
				kept: keptInTests(undefined, undefined, inventoryAt)
			},
			get level() {
				return openBuilds.level ?? 1;
			},
			column: target
		}
	});
	flushSync();
	return target;
}

/**
 * Whether the drawing is unrolled: its sheet shown whole, and the drawing risen from behind the
 * bar into it. Read once the motion is over, or with less motion.
 */
export function isUnrolled(drawer: HTMLElement): boolean {
	const [sheet, unrolled] = [drawer.querySelector('.sheet'), drawer.querySelector('.unrolled')];
	return (
		sheet !== null &&
		unrolled !== null &&
		getComputedStyle(sheet).clipPath === 'inset(0px)' &&
		getComputedStyle(unrolled).transform === 'none'
	);
}
