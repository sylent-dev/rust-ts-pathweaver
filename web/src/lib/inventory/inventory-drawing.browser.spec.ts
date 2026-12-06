// The drawing of the inventory in a real browser: the boxes of the slots where the game has them,
// at the size of a cell, each holding the item of its cell, the name of an empty slot where it
// fits.

import { flushSync } from 'svelte';
import { afterEach, describe, expect, it } from 'vitest';
import type { ShownCell } from '#lib/core.ts';
import { mountForTest, unmountEveryComponent } from '#lib/mounted-components.test-helper.ts';
import { pageGameData } from '#lib/page/game-data.svelte.ts';
import '#lib/style/base.css';
import '#lib/style/tokens.css';
import { CARD_NEVER_OPENED, cellHolding } from './shown-cells.test-helper.ts';
import type { WeaponSet } from '#lib/page/weapon-set.svelte.ts';
import { slotsOfTheSet } from './inventory-layout.ts';
import InventoryDrawing from './InventoryDrawing.svelte';

afterEach(() => {
	unmountEveryComponent();
	document.body.replaceChildren();
});

/** The drawing of these cells for a weapon set, at the size of a cell its place sets, if any. */
async function drawingOf(
	cells: ShownCell[],
	weaponSet: WeaponSet = 1,
	cellPixels?: number
): Promise<HTMLElement> {
	await pageGameData.load();
	const target = document.createElement('div');
	if (cellPixels !== undefined) {
		target.style.setProperty('--cell-pixels', `${cellPixels}px`);
	}
	document.body.append(target);
	mountForTest(InventoryDrawing, {
		target,
		props: { boxes: slotsOfTheSet(cells, weaponSet).boxes, action: CARD_NEVER_OPENED }
	});
	flushSync();
	return target;
}

/** The box of a slot, by its id and its place among the boxes of that slot. */
function boxOf(drawing: HTMLElement, slot: string, index = 0): HTMLElement {
	const box = drawing.querySelectorAll<HTMLElement>(`[data-slot="${slot}"]`)[index];
	if (box === undefined) {
		throw new Error(`no box of ${slot}`);
	}
	return box;
}

/** Where a box is in the drawing and its size, in pixels. */
function placeOf(drawing: HTMLElement, box: HTMLElement): number[] {
	const origin = drawing.firstElementChild?.getBoundingClientRect();
	const { left, top, width, height } = box.getBoundingClientRect();
	return [left - (origin?.left ?? 0), top - (origin?.top ?? 0), width, height];
}

describe('the drawing of the inventory', () => {
	it('places the boxes as the game does, at the size of a cell its place sets, else 32 pixels', async () => {
		const drawing = await drawingOf([]);
		expect(drawing.firstElementChild?.getBoundingClientRect().width).toBe(288);
		expect([
			placeOf(drawing, boxOf(drawing, 'Weapon1')),
			placeOf(drawing, boxOf(drawing, 'BodyArmour1')),
			placeOf(drawing, boxOf(drawing, 'Charm1', 2))
		]).toEqual([
			[0, 0, 64, 128],
			[112, 72, 64, 96],
			[165, 240, 32, 32]
		]);

		// The Inventory tab, and a wide window; a third charm at 124 of the 24 units of a cell,
		// rounded to a whole pixel.
		const large = await drawingOf([], 1, 44);
		expect(large.firstElementChild?.getBoundingClientRect().width).toBe(396);
		expect([
			placeOf(large, boxOf(large, 'Weapon1')),
			placeOf(large, boxOf(large, 'Charm1', 2))
		]).toEqual([
			[0, 0, 88, 176],
			[227, 330, 44, 44]
		]);
		const wide = await drawingOf([], 1, 56);
		expect(wide.firstElementChild?.getBoundingClientRect().width).toBe(504);
		expect(placeOf(wide, boxOf(wide, 'Charm1', 2))).toEqual([289, 420, 56, 56]);
	});

	it('puts each cell in its box, the weapons of the weapon set drawn', async () => {
		const cells = [
			cellHolding('Weapon2', { kind: 'unique', name: 'Widowhail' }),
			cellHolding('Flask1', { kind: 'named', name: 'Any mana flask' }, 1),
			cellHolding('Helm1', { kind: 'unique', name: 'Crown of 0.6' })
		];
		const drawing = await drawingOf(cells, 2);

		expect(boxOf(drawing, 'Weapon2').querySelector('img')?.alt).toBe('Widowhail');
		// The mana flask, cell 1, in the right box of the flasks; a small box, its mark alone.
		expect([
			boxOf(drawing, 'Flask1', 0).querySelector('.free-note'),
			boxOf(drawing, 'Flask1', 1).querySelector('.free-note') !== null
		]).toEqual([null, true]);
		expect(boxOf(drawing, 'Helm1').textContent.trim()).toMatch(/^Crown of 0.6\s*\?$/);
		expect(drawing.querySelector('[data-slot="Weapon1"]')).toBeNull();
	});

	it('names an empty slot where it fits, and in its tooltip', async () => {
		const drawing = await drawingOf([]);
		expect([
			boxOf(drawing, 'Gloves1').textContent.trim(),
			boxOf(drawing, 'Gloves1').title,
			boxOf(drawing, 'Ring1').textContent.trim(),
			boxOf(drawing, 'Ring1').title
		]).toEqual(['Gloves', 'Gloves: nothing', '', 'Ring: nothing']);
	});
});
