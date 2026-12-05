import { describe, expect, it } from 'vitest';
import {
	cellKey,
	DRAWING_SIDE_UNITS,
	hasRoomForWords,
	isSameCell,
	isShownWithWeaponSet,
	slotBoxes,
	UNITS_PER_CELL,
	weaponSetOf,
	type WeaponSet
} from './inventory-layout.ts';

/** The cells of the boxes of a weapon set, as `slot` or `slot:column`. */
function drawnCells(weaponSet: WeaponSet): string[] {
	return slotBoxes(weaponSet).map(({ cell }) =>
		cell.column === 0 ? cell.slot : `${cell.slot}:${cell.column}`
	);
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

	it('shows every slot with a weapon set but the weapon and the offhand of the other', () => {
		const slots = ['Weapon1', 'Offhand1', 'Weapon2', 'Offhand2', 'Helm1', 'Trinket1', 'Weapon3'];
		expect(slots.filter((slot) => isShownWithWeaponSet(slot, 1))).toEqual([
			'Weapon1',
			'Offhand1',
			'Helm1',
			'Trinket1',
			'Weapon3'
		]);
		expect(slots.filter((slot) => isShownWithWeaponSet(slot, 2))).toEqual([
			'Weapon2',
			'Offhand2',
			'Helm1',
			'Trinket1',
			'Weapon3'
		]);
	});

	it('gives a weapon and an offhand their weapon set, none to the other slots', () => {
		const slots = ['Weapon1', 'Offhand1', 'Weapon2', 'Offhand2', 'Helm1', 'Ring2', 'Weapon3'];
		expect(slots.map(weaponSetOf)).toEqual([1, 1, 2, 2, undefined, undefined, undefined]);
	});

	it('keys a cell by its slot, its column and its row', () => {
		expect(
			[
				{ slot: 'Charm1', column: 1, row: 0 },
				{ slot: 'Charm1', column: 0, row: 1 },
				{ slot: 'Charm1', column: 1, row: 0 }
			].map(cellKey)
		).toEqual(['Charm1 1 0', 'Charm1 0 1', 'Charm1 1 0']);
	});

	it('tells a cell by its slot, its column and its row', () => {
		const cell = { slot: 'Charm1', column: 1, row: 0 };
		expect([
			isSameCell(cell, { slot: 'Charm1', column: 1, row: 0 }),
			isSameCell(cell, { slot: 'Charm1', column: 0, row: 0 }),
			isSameCell(cell, { slot: 'Charm1', column: 1, row: 1 }),
			isSameCell(cell, { slot: 'Flask1', column: 1, row: 0 })
		]).toEqual([true, false, false, false]);
	});

	it('has room for words in the boxes two cells wide', () => {
		expect(
			slotBoxes(1)
				.filter((box) => !hasRoomForWords(box))
				.map(({ cell }) => cell.slot)
		).toEqual(['Amulet1', 'Ring1', 'Ring2', 'Flask1', 'Charm1', 'Charm1', 'Charm1', 'Flask1']);
	});
});
