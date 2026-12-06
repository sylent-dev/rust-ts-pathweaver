// The icons of notable passives that rise behind the cards of What's next: which, how large, from
// where and when, and where each is in its sheet.

import { describe, expect, it } from 'vitest';
import type { DrawnPassive } from '#lib/core.ts';
import type { Rectangle } from '#lib/game-data/format.ts';
import { passiveOfEveryBuild } from '#lib/game-data/game-data.test-helper.ts';
import { backgroundOfIcon, RISING_ICON_COUNT, risingIcons } from './rising-icons.ts';

/** The icon of an index in the sheets of {@link treeOf}: a square of 10 pixels in a row. */
const iconAt = (index: number): Rectangle => ({ x: index * 10, y: 0, width: 10, height: 10 });

/** A tree of these passives, its sheet holding twenty icons. */
const treeOf = (passives: DrawnPassive[]) => ({
	drawn: { passives, links: [] },
	sheets: { scale: 0.5, icons: Array.from({ length: 20 }, (_, index) => iconAt(index)), frames: {} }
});

const passive = (kind: DrawnPassive['kind'], iconIndex?: number): DrawnPassive =>
	passiveOfEveryBuild({ x: 0, y: 0, kind, iconIndex });

describe("the icons that rise behind the cards of What's next", () => {
	it('are those of the notables, each icon once, in the order of the tree', () => {
		const tree = treeOf([
			passive('small', 1),
			passive('notable', 7),
			passive('keystone', 2),
			passive('notable', 3),
			passive('notable', 7),
			passive('notable'),
			passive('notable', 5)
		]);

		expect(
			risingIcons(tree)
				.slice(0, 4)
				.map(({ icon }) => icon)
		).toEqual([iconAt(7), iconAt(3), iconAt(5), iconAt(7)]);
	});

	it('are fourteen, taken again from the first when the tree has fewer notables', () => {
		const icons = risingIcons(treeOf([passive('notable', 4), passive('notable', 9)]));

		expect(icons.map(({ icon }) => icon.x)).toEqual([
			40, 90, 40, 90, 40, 90, 40, 90, 40, 90, 40, 90, 40, 90
		]);
		expect(icons).toHaveLength(RISING_ICON_COUNT);
	});

	it('are of three sizes in turn, spread across the box, each later than the one before', () => {
		const icons = risingIcons(treeOf([passive('notable', 4)]));

		expect(icons.map(({ sizePixels }) => sizePixels)).toEqual([
			18, 24, 30, 18, 24, 30, 18, 24, 30, 18, 24, 30, 18, 24
		]);
		expect(icons.map(({ leftPercent }) => leftPercent)).toEqual([
			0, 53, 6, 59, 12, 65, 18, 71, 24, 77, 30, 83, 36, 89
		]);
		expect(icons.map(({ delayMilliseconds }) => delayMilliseconds)).toEqual([
			-0, -370, -740, -1110, -1480, -1850, -2220, -2590, -2960, -3330, -3700, -4070, -4440, -4810
		]);
	});

	it('leave out a notable whose icon the sheet does not hold', () => {
		const icons = risingIcons(treeOf([passive('notable', 20), passive('notable', 6)]));

		expect(new Set(icons.map(({ icon }) => icon))).toEqual(new Set([iconAt(6)]));
	});

	it('are none for a tree without a notable that has an icon', () => {
		expect(risingIcons(treeOf([passive('small', 1), passive('notable')]))).toEqual([]);
	});
});

describe('the background of an icon that rises', () => {
	it('shows its icon of the sheet in its square, the whole sheet scaled with it', () => {
		// An icon of 49 pixels at (98, 196) of a sheet of 1,029 by 1,508, shown 24 pixels wide.
		const icon = { x: 98, y: 196, width: 49, height: 49 };

		expect(backgroundOfIcon(icon, 24, { width: 1029, height: 1508 })).toEqual({
			position: '-48px -96px',
			size: '504px 738.6122448979592px'
		});
	});
});
