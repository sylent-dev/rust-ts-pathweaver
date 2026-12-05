import { describe, expect, it } from 'vitest';
import type { ShownCell, ShownUpcomingHint } from '#lib/core.ts';
import type { HintChoice } from '#lib/page/chosen-hint.svelte.ts';
import { cellHolding } from './shown-cells.test-helper.ts';
import { hintShown } from './shown-hint.ts';

const BOW = cellHolding('Weapon1', { kind: 'unique', name: 'Widowhail' });
const BELT = cellHolding('Belt1', { kind: 'named', name: 'Any Belt' });
const HELMET = cellHolding('Helm1', { kind: 'named', name: 'Ancestral Tiara' });
const UPCOMING: ShownUpcomingHint[] = [
	{ level: 65, cell: HELMET.cell, hint: HELMET.shown },
	{ level: 70, cell: BELT.cell, hint: BELT.shown }
];

/** A cell whose hint comes at the level. */
function newAtTheLevel(cell: ShownCell): ShownCell {
	return { ...cell, shown: { ...cell.shown, isNew: true } };
}

/** The hint the box shows, as where it is, its slot and, upcoming, its level. */
function shownOf(
	drawnCells: ShownCell[],
	upcomingHints: ShownUpcomingHint[],
	choice?: HintChoice
): string | undefined {
	const shown = hintShown(drawnCells, upcomingHints, choice);
	return (
		shown &&
		[shown.kind, shown.cell.slot, shown.kind === 'upcoming' ? shown.level : ''].join(' ').trim()
	);
}

describe('the hint shown in the box of the Inventory tab', () => {
	it('is at first the first new at the level, else the first drawn', () => {
		expect([
			shownOf([BOW, newAtTheLevel(BELT), newAtTheLevel(HELMET)], UPCOMING),
			shownOf([BOW, BELT], UPCOMING)
		]).toEqual(['drawn Belt1', 'drawn Weapon1']);
	});

	it('is at first the first upcoming without a slot drawn, none without either', () => {
		expect([shownOf([], UPCOMING), shownOf([], [])]).toEqual(['upcoming Helm1 65', undefined]);
	});

	it('is the slot chosen, the hint upcoming chosen, whichever is new', () => {
		const drawn = [newAtTheLevel(BOW), BELT];
		expect([
			shownOf(drawn, UPCOMING, { kind: 'slot', cell: BELT.cell }),
			shownOf(drawn, UPCOMING, { kind: 'upcoming', cell: BELT.cell, level: 70 })
		]).toEqual(['drawn Belt1', 'upcoming Belt1 70']);
	});

	it('is the hint its slot draws once the level of a hint upcoming chosen has come', () => {
		expect(shownOf([BOW, HELMET], [], { kind: 'upcoming', cell: HELMET.cell, level: 65 })).toBe(
			'drawn Helm1'
		);
	});

	it('is the hint shown at first when the level or the weapon set doesn’t show the one chosen', () => {
		expect([
			shownOf([newAtTheLevel(BELT)], [], { kind: 'slot', cell: BOW.cell }),
			shownOf([newAtTheLevel(BELT)], [], { kind: 'upcoming', cell: BOW.cell, level: 80 })
		]).toEqual(['drawn Belt1', 'drawn Belt1']);
	});
});
