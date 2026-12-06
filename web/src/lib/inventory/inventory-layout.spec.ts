import { describe, expect, it } from 'vitest';
import type { InventoryCell } from '#lib/core.ts';
import {
	DRAWING_SIDE_UNITS,
	hasRoomForWords,
	slotBoxes,
	slotsOfTheSet,
	UNITS_PER_CELL,
	weaponSetOf
} from './inventory-layout.ts';
import type { WeaponSet } from '#lib/page/weapon-set.svelte.ts';
import { cellHolding } from './shown-cells.test-helper.ts';

/** A cell as `slot`, or `slot:column` past its first column. */
function cellWords({ slot, column }: InventoryCell): string {
	return column === 0 ? slot : `${slot}:${column}`;
}

/** The cells of the boxes of a weapon set. */
function drawnCells(weaponSet: WeaponSet): string[] {
	return slotBoxes(weaponSet).map(({ cell }) => cellWords(cell));
}

/**
 * The cells of a weapon set split as `slotsOfTheSet` gives them, each holding a hint: those the
 * drawing draws, from its top down, those the list under it lists, and all of them as the core
 * gave them.
 */
function splitOfTheSet(
	cells: readonly InventoryCell[],
	weaponSet: WeaponSet
): { drawn: string[]; unplaced: string[]; cells: string[] } {
	const slots = slotsOfTheSet(
		cells.map(({ slot, column }) => cellHolding(slot, { kind: 'unnamed' }, column)),
		weaponSet
	);
	return {
		drawn: slots.boxes.flatMap(({ hintedCell }) =>
			hintedCell === undefined ? [] : [cellWords(hintedCell.cell)]
		),
		unplaced: slots.unplaced.map(({ cell }) => cellWords(cell)),
		cells: slots.cells.map(({ cell }) => cellWords(cell))
	};
}

describe('the layout of the inventory', () => {
	it('draws the slots of the game once each, the weapon and the offhand of the weapon set', () => {
		expect(drawnCells(1)).toEqual([
			'Weapon1',
			'Helm1',
			'Offhand1',
			'Amulet1',
			'Ring1',
			'BodyArmour1',
			'Ring2',
			'Gloves1',
			'Belt1',
			'Boots1',
			'Flask1',
			'Charm1',
			'Charm1:1',
			'Charm1:2',
			'Flask1:1'
		]);
		expect(drawnCells(2).filter((cell) => !drawnCells(1).includes(cell))).toEqual([
			'Weapon2',
			'Offhand2'
		]);
	});

	it('keeps every box inside the drawing of nine cells, without two boxes on each other', () => {
		const boxes = slotBoxes(1);
		const overlaps = (a: (typeof boxes)[number], b: (typeof boxes)[number]): boolean =>
			a.leftUnits < b.leftUnits + b.widthUnits &&
			b.leftUnits < a.leftUnits + a.widthUnits &&
			a.topUnits < b.topUnits + b.heightUnits &&
			b.topUnits < a.topUnits + a.heightUnits;
		expect(DRAWING_SIDE_UNITS).toBe(9 * UNITS_PER_CELL);
		expect(
			boxes.filter(
				(box) =>
					box.leftUnits < 0 ||
					box.topUnits < 0 ||
					box.leftUnits + box.widthUnits > DRAWING_SIDE_UNITS ||
					box.topUnits + box.heightUnits > DRAWING_SIDE_UNITS
			)
		).toEqual([]);
		expect(
			boxes.flatMap((box, index) =>
				boxes
					.slice(index + 1)
					.filter((other) => overlaps(box, other))
					.map(() => box.cell.slot)
			)
		).toEqual([]);
	});

	it('draws or lists each cell shown with a weapon set, never one of the other set', () => {
		// A weapon of the other set is neither drawn nor listed; a weapon of no set (`Weapon3`), a
		// charm of `Trinket1` and a fourth charm are listed; the mana flask is drawn.
		const cells = [
			{ slot: 'Weapon1', column: 0, row: 0 },
			{ slot: 'Weapon2', column: 0, row: 0 },
			{ slot: 'Offhand1', column: 0, row: 0 },
			{ slot: 'Offhand2', column: 0, row: 0 },
			{ slot: 'Weapon3', column: 0, row: 0 },
			{ slot: 'Trinket1', column: 2, row: 0 },
			{ slot: 'Charm1', column: 3, row: 0 },
			{ slot: 'Flask1', column: 1, row: 0 },
			{ slot: 'Helm1', column: 0, row: 0 }
		];
		expect(splitOfTheSet(cells, 1)).toEqual({
			drawn: ['Weapon1', 'Helm1', 'Offhand1', 'Flask1:1'],
			unplaced: ['Weapon3', 'Trinket1:2', 'Charm1:3'],
			cells: ['Weapon1', 'Offhand1', 'Weapon3', 'Trinket1:2', 'Charm1:3', 'Flask1:1', 'Helm1']
		});
		expect(splitOfTheSet(cells, 2)).toEqual({
			drawn: ['Weapon2', 'Helm1', 'Offhand2', 'Flask1:1'],
			unplaced: ['Weapon3', 'Trinket1:2', 'Charm1:3'],
			cells: ['Weapon2', 'Offhand2', 'Weapon3', 'Trinket1:2', 'Charm1:3', 'Flask1:1', 'Helm1']
		});
	});

	it('gives a weapon and an offhand their weapon set, none to the other slots', () => {
		const slots = ['Weapon1', 'Offhand1', 'Weapon2', 'Offhand2', 'Helm1', 'Ring2', 'Weapon3'];
		expect(slots.map(weaponSetOf)).toEqual([1, 1, 2, 2, undefined, undefined, undefined]);
	});

	it('has room for words in the boxes two cells wide', () => {
		expect(
			slotBoxes(1)
				.filter((box) => !hasRoomForWords(box))
				.map(({ cell }) => cell.slot)
		).toEqual(['Amulet1', 'Ring1', 'Ring2', 'Flask1', 'Charm1', 'Charm1', 'Charm1', 'Flask1']);
	});
});
