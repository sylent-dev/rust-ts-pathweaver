// The cells of the inventory, as the drawing and the box of the Inventory tab name them: a cell of
// the core told from the others.

import type { InventoryCell } from '#lib/core.ts';

/** The key of a cell among the others, for a list: its slot and its place in it. */
export function cellKey({ slot, column, row }: InventoryCell): string {
	return `${slot} ${column} ${row}`;
}

/** Whether two cells are the same, a slot and its place in it. */
export function isSameCell(cell: InventoryCell, other: InventoryCell): boolean {
	return cell.slot === other.slot && cell.column === other.column && cell.row === other.row;
}
