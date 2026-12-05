// The Inventory tab in a real browser: the drawing at the size of a cell of the tab, in its half,
// the switch of the weapon set at its right, the slots it has no place for under it, the tab as
// high as the Overview and scrolling inside.

import { flushSync } from 'svelte';
import { afterEach, describe, expect, it } from 'vitest';
import type { ShownCell } from '#lib/core.ts';
import { mountForTest, unmountEveryComponent } from '#lib/mounted-components.test-helper.ts';
import { pageGameData } from '#lib/page/game-data.svelte.ts';
import { openedBuild, keptInTests } from '#lib/page/opened-build.test-helper.ts';
import { resetPageState } from '#lib/page/page-state.test-helper.ts';
import '#lib/style/base.css';
import '#lib/style/tokens.css';
import { cellHolding } from './shown-cells.test-helper.ts';
import InventoryTab from './InventoryTab.svelte';

afterEach(async () => {
	unmountEveryComponent();
	document.body.replaceChildren();
	await resetPageState();
});

/**
 * The tab of a build of these cells at every level and of this count of hints, alone on the page,
 * the game data of the page loaded, in a window of this width.
 */
async function tabOf(
	cells: ShownCell[],
	{ hintCount = cells.length, windowWidth = 960 } = {}
): Promise<HTMLElement> {
	await pageGameData.load();
	const target = document.createElement('div');
	target.style.container = 'window / inline-size';
	target.style.width = `${windowWidth}px`;
	document.body.append(target);
	const build = openedBuild('key');
	mountForTest(InventoryTab, {
		target,
		props: {
			build: {
				totals: { ...build.totals, hints: hintCount },
				kept: keptInTests(undefined, undefined, () => ({ cells }))
			},
			level: 1
		}
	});
	flushSync();
	return target;
}

/** An element of the tab, by its selector. */
function partOf(tab: HTMLElement, selector: string): HTMLElement {
	const part = tab.querySelector<HTMLElement>(selector);
	if (part === null) {
		throw new Error(`no ${selector}`);
	}
	return part;
}

/** Where an element is from the left and the top of the tab, and its size, in pixels. */
function placeOf(tab: HTMLElement, selector: string): number[] {
	const origin = tab.getBoundingClientRect();
	const { left, top, width, height } = partOf(tab, selector).getBoundingClientRect();
	return [left - origin.left, top - origin.top, width, height].map(Math.round);
}

const BOW = cellHolding('Weapon1', { kind: 'unique', name: 'Widowhail' });
const UNKNOWN_SLOT = cellHolding('Pocket1', { kind: 'named', name: 'A lucky coin' });

describe('the Inventory tab', () => {
	it('draws the slots at 44 pixels a cell, 32 pixels from its left edge, the switch at its right', async () => {
		const tab = await tabOf([BOW]);
		const [drawingLeft, drawingTop, drawingWidth] = placeOf(tab, '.drawing > div');
		const [switchLeft, switchTop, switchWidth, switchHeight] = placeOf(tab, '.sets');
		expect([drawingLeft, drawingWidth, switchLeft + switchWidth]).toEqual([32, 396, 32 + 396]);
		// The switch above the drawing, 8 pixels over it.
		expect(drawingTop - (switchTop + switchHeight)).toBe(8);
		expect(partOf(tab, '[data-slot="Weapon1"]').querySelector('img')?.alt).toBe('Widowhail');
	});

	it('draws the slots at 56 pixels a cell from a window of 1,600 pixels', async () => {
		const tab = await tabOf([BOW], { windowWidth: 1600 });
		const [drawingLeft, , drawingWidth] = placeOf(tab, '.drawing > div');
		expect([drawingLeft, drawingWidth]).toEqual([32, 504]);
		expect(placeOf(tab, '.hint-pane')[0]).toBe(568);
	});

	it('cuts the tab in two at 460 pixels, the pane at the right', async () => {
		const tab = await tabOf([BOW]);
		expect(placeOf(tab, '.hint-pane').slice(0, 3)).toEqual([460, 0, 960 - 460]);
	});

	it('lists the slots the drawing has no place for under it', async () => {
		const tab = await tabOf([BOW, UNKNOWN_SLOT]);
		const [, drawingTop, , drawingHeight] = placeOf(tab, '.drawing > div');
		const [listLeft, listTop] = placeOf(tab, '.unplaced');
		expect(listLeft).toBe(32);
		expect(listTop).toBeGreaterThanOrEqual(drawingTop + drawingHeight);
		expect(partOf(tab, '.unplaced').textContent).toContain('A lucky coin');
	});

	it('draws a file that names no gear without the switch, its slots empty', async () => {
		const tab = await tabOf([], { hintCount: 0 });
		expect([
			tab.querySelector('.sets'),
			partOf(tab, '[data-slot="Gloves1"]').textContent.trim()
		]).toEqual([null, 'Gloves']);
	});

	it('is as high as the Overview, scrolling inside', async () => {
		const tab = await tabOf([BOW, UNKNOWN_SLOT]);
		const scroller = partOf(tab, '.inventory-tab');
		scroller.style.setProperty('--build-tab-height', '300px');
		expect([scroller.clientHeight, scroller.scrollHeight > 300]).toEqual([300, true]);
	});
});
