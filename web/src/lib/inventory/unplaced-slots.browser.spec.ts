// The slots the drawing has no place for in a real browser: a line each under the drawing, its
// thumbnail, its slot and the name of its item, « Unknown » after a unique the game data don't know.

import { flushSync } from 'svelte';
import { afterEach, describe, expect, it } from 'vitest';
import type { HintedItem, ShownCell } from '#lib/core.ts';
import { mountForTest, unmountEveryComponent } from '#lib/mounted-components.test-helper.ts';
import { pageGameData } from '#lib/page/game-data.svelte.ts';
import '#lib/style/tokens.css';
import { tokenColour } from '#lib/style/token-colour.test-helper.ts';
import UnplacedSlots from './UnplacedSlots.svelte';

afterEach(() => {
	unmountEveryComponent();
	document.body.replaceChildren();
});

/** A cell of a slot holding an item, its hint there from the start, without a note. */
function cellHolding(slot: string, item: HintedItem, column = 0): ShownCell {
	return {
		cell: { slot, column, row: 0 },
		shown: {
			onSlot: { slot, item },
			note: undefined,
			isNew: false,
			held: { since: { kind: 'theStart' }, until: undefined }
		},
		others: []
	};
}

/** The list of the cells the drawing of the first weapon set has no place for. */
async function listOf(cells: ShownCell[]): Promise<HTMLElement> {
	await pageGameData.load();
	const target = document.createElement('div');
	target.style.width = '300px';
	document.body.append(target);
	mountForTest(UnplacedSlots, { target, props: { cells, weaponSet: 1 } });
	flushSync();
	return target;
}

describe('the slots the drawing has no place for', () => {
	it('lists the cells without a box, a line each: its thumbnail, its slot, its item', async () => {
		const list = await listOf([
			cellHolding('Weapon1', { kind: 'unique', name: 'Widowhail' }),
			cellHolding('Trinket1', { kind: 'named', name: 'Any charm' }, 2),
			cellHolding('Weapon3', { kind: 'unique', name: 'Widowhail' }),
			cellHolding('Belt1', { kind: 'unique', name: 'Belt of 0.6' }, 1),
			cellHolding('Quiver', { kind: 'unnamed' })
		]);
		const lines = [...list.querySelectorAll('li')].map((line) => [
			line.querySelector('img')?.alt ??
				(line.querySelector('.warning-mark') === null ? 'grey note' : '?'),
			...[...line.querySelectorAll('span:not(.thumbnail):not(.thumbnail *)')].map((part) =>
				part.textContent.trim()
			)
		]);

		expect(lines).toEqual([
			['grey note', 'Trinket', 'Any charm'],
			['Widowhail', 'Weapon3', 'Widowhail'],
			['?', 'Belt', 'Belt of 0.6', 'Unknown'],
			['grey note', 'Quiver', 'A hint without text']
		]);
		const unknown = list.querySelector('.unknown-word');
		expect(unknown && getComputedStyle(unknown).color).toBe(tokenColour('--unknown-note'));
	});

	it('is nothing when the drawing has a place for every cell', async () => {
		const list = await listOf([cellHolding('Weapon1', { kind: 'unique', name: 'Widowhail' })]);
		expect(list.querySelector('ul')).toBeNull();
	});
});
