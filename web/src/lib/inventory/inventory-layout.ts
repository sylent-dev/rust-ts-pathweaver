// The slots of the inventory as the game lays them out (specs.md, Window layout: the drawing;
// js/side-inventory.js of the mock-up, 2j3), for one weapon set at a time: where each box is drawn
// and the cell of the core it draws. The column, its drawer and the Inventory tab draw the same
// layout at their own size of a cell.

import type { InventoryCell } from '#lib/core.ts';

/** A weapon set of the character: its weapon and offhand change with it, nothing else does. */
export type WeaponSet = 1 | 2;

/** The weapon sets, in the order of their switch. */
export const WEAPON_SETS: readonly WeaponSet[] = [1, 2];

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

/**
 * The slots that follow the weapon set, by the start of their id: `Weapon` is `Weapon1` with set
 * I, `Weapon2` with set II; the other slots are the same with both.
 */
const SLOTS_OF_A_WEAPON_SET = ['Weapon', 'Offhand'];

/** A box of the layout, its slot written without its weapon set. */
interface BoxOfTheLayout extends Omit<SlotBox, 'cell'> {
	readonly slot: string;
	readonly column: number;
}

/** A box of a slot of one cell, or of a cell of a slot of several. */
function box(
	slot: string,
	[leftUnits, topUnits, widthUnits, heightUnits]: [number, number, number, number],
	column = 0
): BoxOfTheLayout {
	return { slot, leftUnits, topUnits, widthUnits, heightUnits, column };
}

/**
 * The boxes of the game, measured by eye on its inventory for the mock-up (2j3): the staff, one
 * cell by four, in a weapon slot of two by four; `Flask1` holds the two flasks, the life flask in
 * its cell 0 and the mana flask in its cell 1, as Mobalytics and Maxroll write them; `Charm1` the
 * three charms (specs.md, Inventory).
 */
const LAYOUT: readonly BoxOfTheLayout[] = [
	box('Weapon', [0, 0, 48, 96]),
	box('Helm1', [84, 0, 48, 48]),
	box('Offhand', [168, 0, 48, 96]),
	box('Amulet1', [138, 24, 24, 24]),
	box('Ring1', [54, 66, 24, 24]),
	box('BodyArmour1', [84, 54, 48, 72]),
	box('Ring2', [138, 66, 24, 24]),
	box('Gloves1', [12, 108, 48, 48]),
	box('Belt1', [84, 132, 48, 24]),
	box('Boots1', [156, 108, 48, 48]),
	box('Flask1', [32, 168, 24, 48]),
	box('Charm1', [68, 180, 24, 24]),
	box('Charm1', [96, 180, 24, 24], 1),
	box('Charm1', [124, 180, 24, 24], 2),
	box('Flask1', [160, 168, 24, 48], 1)
];

/** The id of a slot of the layout with a weapon set: `Weapon` and set II give `Weapon2`. */
function slotWith(slot: string, weaponSet: WeaponSet): string {
	return SLOTS_OF_A_WEAPON_SET.includes(slot) ? `${slot}${weaponSet}` : slot;
}

/** The boxes of the drawing with a weapon set, from the top of the drawing down. */
export function slotBoxes(weaponSet: WeaponSet): SlotBox[] {
	return LAYOUT.map(({ slot, column, ...place }) => ({
		cell: { slot: slotWith(slot, weaponSet), column, row: 0 },
		...place
	}));
}

/** The key of a cell among the others, for a list: its slot and its place in it. */
export function cellKey({ slot, column, row }: InventoryCell): string {
	return `${slot} ${column} ${row}`;
}

/** Whether two cells are the same, a slot and its place in it. */
export function isSameCell(cell: InventoryCell, other: InventoryCell): boolean {
	return cell.slot === other.slot && cell.column === other.column && cell.row === other.row;
}

/**
 * Whether the drawing has a box for a cell with a weapon set; else it is listed under the drawing
 * (an unknown id, a charm of `Trinket1` the game data don't know).
 */
export function isDrawn(cell: InventoryCell, weaponSet: WeaponSet): boolean {
	return slotBoxes(weaponSet).some((box) => isSameCell(box.cell, cell));
}

/** Whether a box has room for words, two cells wide; else for a mark alone. */
export function hasRoomForWords(box: SlotBox): boolean {
	return box.widthUnits >= 2 * UNITS_PER_CELL;
}

/** The weapon set of a weapon or an offhand, none for a slot the same with both sets. */
export function weaponSetOf(slot: string): WeaponSet | undefined {
	return WEAPON_SETS.find((weaponSet) =>
		SLOTS_OF_A_WEAPON_SET.some((base) => slot === `${base}${weaponSet}`)
	);
}

/**
 * Whether a slot is shown with a weapon set: every slot but the weapon and the offhand of the
 * other set. A slot the drawing has no place for (an unknown id) is shown with both.
 */
export function isShownWithWeaponSet(slot: string, weaponSet: WeaponSet): boolean {
	const weaponSetOfTheSlot = weaponSetOf(slot);
	return weaponSetOfTheSlot === undefined || weaponSetOfTheSlot === weaponSet;
}
