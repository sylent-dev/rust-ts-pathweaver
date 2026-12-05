// The Inventory tab in a real browser: the drawing at the size of a cell of the tab, in its half,
// the switch of the weapon set at its right, the slots it has no place for under it, then the
// tiles of the hints upcoming; the box of the hint shown at the right; the tab as high as the
// Overview and scrolling inside.

import { flushSync } from 'svelte';
import { afterEach, describe, expect, it } from 'vitest';
import type { ShownCell, ShownUpcomingHint } from '#lib/core.ts';
import { mountForTest, unmountEveryComponent } from '#lib/mounted-components.test-helper.ts';
import { plainText } from '#lib/markup/plain-text.test-helper.ts';
import { pageGameData } from '#lib/page/game-data.svelte.ts';
import { openedBuild, keptInTests } from '#lib/page/opened-build.test-helper.ts';
import { resetPageState } from '#lib/page/page-state.test-helper.ts';
import '#lib/style/base.css';
import '#lib/style/tokens.css';
import { tokenColour } from '#lib/style/token-colour.test-helper.ts';
import { cellHolding } from './shown-cells.test-helper.ts';
import InventoryTab from './InventoryTab.svelte';

afterEach(async () => {
	unmountEveryComponent();
	document.body.replaceChildren();
	await resetPageState();
});

/**
 * The tab of a build of these cells and these hints upcoming at every level, and of this count of
 * hints, alone on the page, the game data of the page loaded, in a window of this width.
 */
async function tabOf(
	cells: ShownCell[],
	{
		upcoming = [],
		hintCount = cells.length + upcoming.length,
		windowWidth = 960
	}: { upcoming?: ShownUpcomingHint[]; hintCount?: number; windowWidth?: number } = {}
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
				kept: keptInTests(
					undefined,
					undefined,
					() => ({ cells }),
					() => ({ hints: upcoming })
				)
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
function placeOf(tab: HTMLElement, part: string | Element): number[] {
	const origin = tab.getBoundingClientRect();
	const element = typeof part === 'string' ? partOf(tab, part) : part;
	const { left, top, width, height } = element.getBoundingClientRect();
	return [left - origin.left, top - origin.top, width, height].map(Math.round);
}

const BOW = cellHolding('Weapon1', { kind: 'unique', name: 'Widowhail' });
const UNKNOWN_SLOT = cellHolding('Pocket1', { kind: 'named', name: 'A lucky coin' });

/** A hint that comes at a level on the cell of a slot. */
function upcomingAt(level: number, { cell, shown }: ShownCell): ShownUpcomingHint {
	return { level, cell, hint: shown };
}

/** The hints upcoming of a build: a staff for set II at 65, the mana flask at 70, a free text. */
const UPCOMING = [
	upcomingAt(65, cellHolding('Weapon2', { kind: 'unique', name: 'The Searing Touch' })),
	upcomingAt(70, cellHolding('Flask1', { kind: 'named', name: 'Ultimate Mana Flask' }, 1)),
	upcomingAt(70, cellHolding('Ring1', { kind: 'unnamed' }))
];

/** The belt, its hint new at the level, with a note of its author. */
const NEW_BELT: ShownCell = (() => {
	const belt = cellHolding('Belt1', { kind: 'unique', name: 'Headhunter' });
	return {
		...belt,
		shown: {
			...belt.shown,
			isNew: true,
			held: { since: { kind: 'comesAtLevel' }, until: undefined },
			note: plainText('Swap at 85.')
		}
	};
})();

/** The words of the box: its name, its kind, the line of its levels, then each of its parts. */
function boxWordsOf(tab: HTMLElement): string[] {
	return [...tab.querySelectorAll('.hint-box :is(.name, .kind, .levels-line, .part)')].map((part) =>
		part.textContent.replace(/\s+/g, ' ').trim()
	);
}

/** Each tile of « Upcoming »: its name, then its level and its slot. */
function tilesOf(tab: HTMLElement): string[][] {
	return [...tab.querySelectorAll('.tile')].map((tile) =>
		[...tile.querySelectorAll('.name, .level-and-slot')].map((words) => words.textContent.trim())
	);
}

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

	it('tiles the hints upcoming in two columns, by their order, each its level and its slot', async () => {
		const tab = await tabOf([BOW], { upcoming: UPCOMING });
		expect(partOf(tab, '.upcoming h3').textContent).toBe('Upcoming');
		expect(tilesOf(tab)).toEqual([
			['The Searing Touch', '65 · Weapon · Set II'],
			['Ultimate Mana Flask', '70 · Flask · mana'],
			['A hint without text', '70 · Ring · left']
		]);
		// Two columns the width of the drawing, 4 pixels apart, the tiles 38 pixels high.
		const places = [...tab.querySelectorAll('.tile')].map((tile) => placeOf(tab, tile));
		const firstTop = places[0]?.[1] ?? 0;
		expect(places).toEqual([
			[32, firstTop, 196, 38],
			[32 + 200, firstTop, 196, 38],
			[32, firstTop + 42, 196, 38]
		]);
	});

	it('writes the name of a unique upcoming in its gold, the level in the accent', async () => {
		const tab = await tabOf([], { upcoming: UPCOMING });
		const [unique, named] = tab.querySelectorAll('.tile .name');
		expect([
			unique && getComputedStyle(unique).color,
			named && getComputedStyle(named).color === tokenColour('--unique'),
			getComputedStyle(partOf(tab, '.tile .level')).color
		]).toEqual([tokenColour('--unique'), false, tokenColour('--accent')]);
	});

	it('lays « Upcoming » across the left half, from under the slots to the bottom of the tab', async () => {
		const tab = await tabOf([BOW], { upcoming: UPCOMING });
		const [, drawingTop, , drawingHeight] = placeOf(tab, '.drawing > div');
		const [left, top, width, height] = placeOf(tab, '.upcoming');
		expect([left, width, top > drawingTop + drawingHeight, top + height]).toEqual([
			0,
			460,
			true,
			668
		]);
	});

	it('shows nothing of « Upcoming » when nothing comes', async () => {
		const tab = await tabOf([BOW]);
		expect([tab.querySelector('.upcoming'), tab.textContent.includes('Upcoming')]).toEqual([
			null,
			false
		]);
	});

	it('shows in the box at first the hint new at the level: its name, kind, levels, stats and note', async () => {
		const tab = await tabOf([BOW, NEW_BELT]);
		const words = boxWordsOf(tab);
		expect(words.slice(0, 3)).toEqual(['Headhunter', 'Unique belt · Heavy Belt', 'New at level 1']);
		expect([words[3]?.startsWith('(20-30)% increased Stun Threshold'), words[4]]).toEqual([
			true,
			'From the author Swap at 85.'
		]);
		expect(getComputedStyle(partOf(tab, '.hint-box .name')).color).toBe(tokenColour('--unique'));
	});

	it('shows the first hint drawn without one new, a weapon with the tag of its weapon set', async () => {
		const tab = await tabOf([BOW, cellHolding('Gloves1', { kind: 'named', name: 'Any gloves' })]);
		expect(boxWordsOf(tab).slice(0, 3)).toEqual([
			'Widowhail',
			'Unique bow · Crude Bow',
			'From the start Set I'
		]);
		expect(tab.querySelector('.hint-box .weapon-set-tag')?.textContent.trim()).toBe('Set I');
	});

	it('says the slot of an item the game data don’t know, and the first hint upcoming without a slot drawn', async () => {
		const manaFlask = cellHolding('Flask1', { kind: 'named', name: 'Any mana flask' }, 1);
		const tab = await tabOf([], { upcoming: [...UPCOMING.slice(2), upcomingAt(75, manaFlask)] });
		expect(boxWordsOf(tab)).toEqual(['A hint without text', 'Ring · left', 'From the start']);
		const flaskTab = await tabOf([], { upcoming: [upcomingAt(75, manaFlask)] });
		expect(boxWordsOf(flaskTab)).toEqual(['Any mana flask', 'Flask · mana', 'From the start']);
	});

	it('draws a file that names no gear without the switch, its slots empty', async () => {
		const tab = await tabOf([], { hintCount: 0 });
		expect([
			tab.querySelector('.sets'),
			partOf(tab, '[data-slot="Gloves1"]').textContent.trim(),
			partOf(tab, '.hint-pane').childElementCount
		]).toEqual([null, 'Gloves', 0]);
	});

	it('is as high as the Overview, scrolling inside', async () => {
		const tab = await tabOf([BOW, UNKNOWN_SLOT]);
		const scroller = partOf(tab, '.inventory-tab');
		scroller.style.setProperty('--build-tab-height', '300px');
		expect([scroller.clientHeight, scroller.scrollHeight > 300]).toEqual([300, true]);
	});
});
