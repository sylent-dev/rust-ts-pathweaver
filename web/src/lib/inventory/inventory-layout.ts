// The slots of the inventory as the game lays them out (specs.md, Window layout: the drawing;
// js/side-inventory.js of the mock-up, 2j3), for one weapon set at a time: where each box is drawn
// and the cell of the core it draws, the weapon set of a slot, and the hinted cells of a set split
// between the drawing and the list under it. The column, its drawer and the Inventory tab draw the
// same layout at their own size of a cell.

import type { InventoryCell, ShownCell } from '#lib/core.ts';
import type { WeaponSet } from '#lib/page/weapon-set.svelte.ts';
import { isSameCell } from './inventory-cells.ts';

/**
 * The units the layout is written in, 24 to a cell of the game, so that the boxes fall where the
 * mock-up drew them, a few between two cells.
 */
export const UNITS_PER_CELL = 24;

/** The side of the drawing, in units: nine cells, square. */
export const DRAWING_SIDE_UNITS = 216;

/** A box of the drawing, in units from its top left corner. */
export interface SlotBox {
	/** The cell of the core it draws: a slot, and the cell of a slot of several. */
	readonly cell: InventoryCell;
	readonly leftUnits: number;
	readonly topUnits: number;
	readonly widthUnits: number;
	readonly heightUnits: number;
}

/** A box of the layout: the slot it draws, the cell in a slot of several, its weapon set. */
interface BoxOfTheLayout extends Omit<SlotBox, 'cell'> {
	readonly slot: string;
	readonly column: number;
	/** The set of a weapon or an offhand, drawn with it alone; none for a slot drawn with both. */
	readonly weaponSet: WeaponSet | undefined;
}

/**
 * A box of a slot of one cell, or of a cell of a slot of several, and of a weapon set for a
 * weapon or an offhand.
 */
function box(
	slot: string,
	[leftUnits, topUnits, widthUnits, heightUnits]: [number, number, number, number],
	{ column = 0, weaponSet }: { column?: number; weaponSet?: WeaponSet } = {}
): BoxOfTheLayout {
	return { slot, leftUnits, topUnits, widthUnits, heightUnits, column, weaponSet };
}

/**
 * The boxes of the game, measured by eye on its inventory for the mock-up (2j3): the staff, one
 * cell by four, in a weapon slot of two by four; the weapon and the offhand of each set at the
 * same place; `Flask1` holds the two flasks, the life flask in its cell 0 and the mana flask in
 * its cell 1, as Mobalytics and Maxroll write them; `Charm1` the three charms (specs.md,
 * Inventory).
 */
const LAYOUT: readonly BoxOfTheLayout[] = [
	box('Weapon1', [0, 0, 48, 96], { weaponSet: 1 }),
	box('Weapon2', [0, 0, 48, 96], { weaponSet: 2 }),
	box('Helm1', [84, 0, 48, 48]),
	box('Offhand1', [168, 0, 48, 96], { weaponSet: 1 }),
	box('Offhand2', [168, 0, 48, 96], { weaponSet: 2 }),
	box('Amulet1', [138, 24, 24, 24]),
	box('Ring1', [54, 66, 24, 24]),
	box('BodyArmour1', [84, 54, 48, 72]),
	box('Ring2', [138, 66, 24, 24]),
	box('Gloves1', [12, 108, 48, 48]),
	box('Belt1', [84, 132, 48, 24]),
	box('Boots1', [156, 108, 48, 48]),
	box('Flask1', [32, 168, 24, 48]),
	box('Charm1', [68, 180, 24, 24]),
	box('Charm1', [96, 180, 24, 24], { column: 1 }),
	box('Charm1', [124, 180, 24, 24], { column: 2 }),
	box('Flask1', [160, 168, 24, 48], { column: 1 })
];

/** The boxes of the drawing with a weapon set, from the top of the drawing down. */
export function slotBoxes(weaponSet: WeaponSet): SlotBox[] {
	return LAYOUT.filter((box) => box.weaponSet === undefined || box.weaponSet === weaponSet).map(
		({ slot, column, leftUnits, topUnits, widthUnits, heightUnits }) => ({
			cell: { slot, column, row: 0 },
			leftUnits,
			topUnits,
			widthUnits,
			heightUnits
		})
	);
}

/** Whether a box has room for words, two cells wide; else for a mark alone. */
export function hasRoomForWords(box: SlotBox): boolean {
	return box.widthUnits >= 2 * UNITS_PER_CELL;
}

/**
 * The weapon set of a weapon or an offhand, as the drawing writes it; none for a slot drawn with
 * both sets, or that it has no place for.
 */
export function weaponSetOf(slot: string): WeaponSet | undefined {
	return LAYOUT.find((box) => box.slot === slot)?.weaponSet;
}

/**
 * Whether a slot is shown with a weapon set: every slot but the weapon and the offhand of the
 * other set. A slot the drawing has no place for (an unknown id) is shown with both.
 */
function isShownWithWeaponSet(slot: string, weaponSet: WeaponSet): boolean {
	const weaponSetOfTheSlot = weaponSetOf(slot);
	return weaponSetOfTheSlot === undefined || weaponSetOfTheSlot === weaponSet;
}

/** A box of the drawing, and the hinted cell it draws; none for an empty slot. */
export interface DrawnSlot {
	readonly box: SlotBox;
	readonly hintedCell: ShownCell | undefined;
}

/** The hinted cells shown with a weapon set, split between the drawing and the list under it. */
export interface SlotsOfTheSet {
	/** Each hinted cell shown with the set, in the order of the core: the bar, the box of the tab. */
	readonly cells: readonly ShownCell[];
	/** Each box of the drawing, from its top down, with the hinted cell it draws. */
	readonly boxes: readonly DrawnSlot[];
	/**
	 * The hinted cells the drawing has no box for, listed under it, in the order of the core: an
	 * unknown id, a charm of `Trinket1` the game data don't know.
	 */
	readonly unplaced: readonly ShownCell[];
}

/**
 * The hinted cells of the level shown with a weapon set, split between the boxes of the drawing
 * and the list under it; a weapon or an offhand of the other set in neither.
 */
export function slotsOfTheSet(cells: readonly ShownCell[], weaponSet: WeaponSet): SlotsOfTheSet {
	const shown = cells.filter(({ cell }) => isShownWithWeaponSet(cell.slot, weaponSet));
	const boxes = slotBoxes(weaponSet);
	return {
		cells: shown,
		boxes: boxes.map((box) => ({
			box,
			hintedCell: shown.find(({ cell }) => isSameCell(cell, box.cell))
		})),
		unplaced: shown.filter(({ cell }) => !boxes.some((box) => isSameCell(box.cell, cell)))
	};
}
