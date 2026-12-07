// The Inventory tab in a real browser: the drawing at the size of a cell of the tab, in its half,
// the switch of the weapon set at its right, the slots it has no place for under it, then the
// tiles of the hints upcoming; the box of the hint shown at the right; the tab as high as the
// Overview and scrolling inside.

import { afterEach, describe, expect, it } from 'vitest';
import { commands, page, userEvent } from 'vitest/browser';
import type { CharmsOfTheGame, ShownCell } from '#lib/core.ts';
import { unmountEveryComponent } from '#lib/mounted-components.test-helper.ts';
import { resetPageState } from '#lib/page/page-state.test-helper.ts';
import '#lib/style/base.css';
import '#lib/style/tokens.css';
import { tokenColour } from '#lib/style/token-colour.test-helper.ts';
import {
	BOW,
	boxWordsOf,
	NEW_BELT,
	partOf,
	placeOf,
	tabOf,
	tilesOf,
	UNKNOWN_SLOT,
	UPCOMING,
	upcomingAt
} from './inventory-tab.test-helper.ts';
import { cellHolding } from './shown-cells.test-helper.ts';
import { heightsInRooms } from '#lib/build/tab-room.test-helper.ts';

afterEach(async () => {
	unmountEveryComponent();
	document.body.replaceChildren();
	await resetPageState();
});

/** The colour and the background of an element, as the browser computes them. */
function looksOf(element: Element): string[] {
	const style = getComputedStyle(element);
	return [style.color, style.backgroundColor];
}

/** The colour of this background (`var(--hover-tile)`), as the browser computes it. */
function backgroundOf(background: string): string {
	const probe = document.createElement('div');
	probe.style.background = background;
	document.body.append(probe);
	const colour = getComputedStyle(probe).backgroundColor;
	probe.remove();
	return colour;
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

	it('shows set II pressed in its colour on its colour at 20 %, hovered too, as the tag of the box', async () => {
		// No fade of the set just chosen, so that its colour is read settled.
		await commands.setMotion('reduce');
		const tab = await tabOf([BOW, cellHolding('Weapon2', { kind: 'named', name: 'Any staff' })]);
		await userEvent.click(page.getByRole('button', { name: 'Set II' }));
		const setTwo = partOf(tab, '.sets [aria-pressed="true"]');
		await userEvent.hover(setTwo);
		const setTwoLooks = [
			tokenColour('--tree-set-2'),
			backgroundOf('color-mix(in srgb, var(--tree-set-2) 20%, transparent)')
		];
		expect([
			setTwo.textContent.trim(),
			setTwo.matches(':hover'),
			looksOf(setTwo),
			looksOf(partOf(tab, '.hint-box .weapon-set-tag'))
		]).toEqual(['Set II', true, setTwoLooks, setTwoLooks]);
	});

	it('shows the set not shown in the weak grey without a background, lighter on hover', async () => {
		const tab = await tabOf([BOW]);
		const setTwo = partOf(tab, '.sets [aria-pressed="false"]');
		const atRest = looksOf(setTwo);
		await userEvent.hover(setTwo);
		expect([setTwo.textContent.trim(), atRest, setTwo.matches(':hover'), looksOf(setTwo)]).toEqual([
			'Set II',
			[tokenColour('--weak'), 'rgba(0, 0, 0, 0)'],
			true,
			[tokenColour('--text'), backgroundOf('var(--hover-tile)')]
		]);
	});

	it('says the slot of an item the game data don’t know, and the first hint upcoming without a slot drawn', async () => {
		const manaFlask = cellHolding('Flask1', { kind: 'named', name: 'Any mana flask' }, 1);
		const tab = await tabOf([], { upcoming: [...UPCOMING.slice(2), upcomingAt(75, manaFlask)] });
		expect(boxWordsOf(tab)).toEqual(['A hint without text', 'Ring · left', 'New at level 70']);
		const flaskTab = await tabOf([], { upcoming: [upcomingAt(75, manaFlask)] });
		expect(boxWordsOf(flaskTab)).toEqual(['Any mana flask', 'Flask · mana', 'New at level 75']);
	});

	it('says what a grey note is in its tooltip, on a small slot, a line of the list and a tile', async () => {
		const ring = cellHolding('Ring1', { kind: 'named', name: 'Any ring' });
		const pocket = cellHolding('Pocket1', { kind: 'unnamed' });
		const tab = await tabOf([ring, pocket], {
			upcoming: [upcomingAt(70, cellHolding('Ring2', { kind: 'named', name: 'Any ring' }))]
		});
		const titleIn = (selector: string) =>
			tab.querySelector(`${selector} .note`)?.getAttribute('title');
		expect([titleIn('[data-slot="Ring1"]'), titleIn('.unplaced'), titleIn('.tile')]).toEqual([
			'A text of the author, not an item of the game',
			'A hint without text',
			'A text of the author, not an item of the game'
		]);
	});

	it('gives the core the charms of the game data, which draw a charm of Trinket1 in its box and on its tile', async () => {
		// The core places a charm of `Trinket1` in `Charm1` when the charms it is given name it.
		const charmOn = (charms: CharmsOfTheGame, column: number): ShownCell =>
			charms.bases.includes('Thawing Charm')
				? cellHolding('Charm1', { kind: 'named', name: 'Thawing Charm' }, column)
				: cellHolding('Trinket1', { kind: 'named', name: 'Thawing Charm' }, column);
		const tab = await tabOf((_level, charms) => [charmOn(charms, 0)], {
			upcoming: (_level, charms) => [upcomingAt(70, charmOn(charms, 1))]
		});
		expect([
			tab.querySelector('[data-slot="Charm1"] img')?.getAttribute('alt'),
			tab.querySelector('.unplaced'),
			tilesOf(tab)
		]).toEqual(['Thawing Charm', null, [['Thawing Charm', '70 · Charm · 2']]]);
	});

	it('draws a file that names no gear without the switch, its slots empty', async () => {
		const tab = await tabOf([], { hintCount: 0 });
		expect([
			tab.querySelector('.sets'),
			partOf(tab, '[data-slot="Gloves1"]').textContent.trim(),
			partOf(tab, '.hint-pane').childElementCount
		]).toEqual([null, 'Gloves', 0]);
	});

	it('takes the height of its room, never less than the least of a tab, scrolling inside, on the colour of the side column', async () => {
		const room = await tabOf([BOW, UNKNOWN_SLOT]);
		const scroller = partOf(room, '.inventory-tab');
		expect([...heightsInRooms(room, scroller), getComputedStyle(scroller).backgroundColor]).toEqual(
			[668, 120, true, 2000, tokenColour('--side-column')]
		);
	});
});
