// The cells of the inventory and the weapon sets of the character, as the drawing, the box of the
// Inventory tab and the state of the page name them: a cell of the core told from the others, and
// the sets a weapon or an offhand belongs to.

import type { InventoryCell } from '#lib/core.ts';

/** A weapon set of the character: its weapon and offhand change with it, nothing else does. */
export type WeaponSet = 1 | 2;

/** The weapon sets, in the order of their switch. */
export const WEAPON_SETS: readonly WeaponSet[] = [1, 2];

/** The key of a cell among the others, for a list: its slot and its place in it. */
export function cellKey({ slot, column, row }: InventoryCell): string {
	return `${slot} ${column} ${row}`;
}

/** Whether two cells are the same, a slot and its place in it. */
export function isSameCell(cell: InventoryCell, other: InventoryCell): boolean {
	return cell.slot === other.slot && cell.column === other.column && cell.row === other.row;
}
