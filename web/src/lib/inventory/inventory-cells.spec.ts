import { describe, expect, it } from 'vitest';
import { cellKey, isSameCell } from './inventory-cells.ts';

describe('the cells of the inventory', () => {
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
});
