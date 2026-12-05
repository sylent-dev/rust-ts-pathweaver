import { describe, expect, it } from 'vitest';
import type { ShownCell, ShownUpcomingHint } from '#lib/core.ts';
import { cellHolding } from './shown-cells.test-helper.ts';
import { hintShownAtFirst } from './shown-hint.ts';

const BOW = cellHolding('Weapon1', { kind: 'unique', name: 'Widowhail' });
const BELT = cellHolding('Belt1', { kind: 'named', name: 'Any Belt' });
const HELMET = cellHolding('Helm1', { kind: 'named', name: 'Ancestral Tiara' });

/** A cell whose hint comes at the level. */
function newAtTheLevel(cell: ShownCell): ShownCell {
	return { ...cell, shown: { ...cell.shown, isNew: true } };
}

/** What the box shows at first, by the name of its slot. */
const slotShownAtFirst = (drawnCells: ShownCell[], upcomingHints: ShownUpcomingHint[]) =>
	hintShownAtFirst(drawnCells, upcomingHints)?.cell.slot;

describe('the hint shown at first in the box of the Inventory tab', () => {
	it('is the first new at the level, else the first drawn', () => {
		expect([
			slotShownAtFirst([BOW, newAtTheLevel(BELT), newAtTheLevel(HELMET)], []),
			slotShownAtFirst([BOW, BELT], [])
		]).toEqual(['Belt1', 'Weapon1']);
	});

	it('is the first upcoming without a slot drawn, none without either', () => {
		const upcoming = [
			{ level: 65, cell: HELMET.cell, hint: HELMET.shown },
			{ level: 70, cell: BELT.cell, hint: BELT.shown }
		];
		expect([slotShownAtFirst([], upcoming), slotShownAtFirst([], [])]).toEqual([
			'Helm1',
			undefined
		]);
		// A slot drawn before the hints upcoming, even one that isn't new.
		expect(slotShownAtFirst([BOW], upcoming)).toBe('Weapon1');
	});
});
