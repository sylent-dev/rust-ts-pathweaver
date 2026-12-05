import { describe, expect, it } from 'vitest';
import type { ShownCell, ShownUpcomingHint, SlotHint } from '#lib/core.ts';
import type { HintChoice } from '#lib/page/chosen-hint.svelte.ts';
import { cellHolding } from './shown-cells.test-helper.ts';
import { hintOfTheBox } from './box-hint.ts';

const BOW = cellHolding('Weapon1', { kind: 'unique', name: 'Widowhail' });
const BELT = cellHolding('Belt1', { kind: 'named', name: 'Any Belt' });
const HELMET = cellHolding('Helm1', { kind: 'named', name: 'Ancestral Tiara' });
const UPCOMING: ShownUpcomingHint[] = [
	{ level: 65, cell: HELMET.cell, hint: HELMET.shown },
	{ level: 70, cell: BELT.cell, hint: BELT.shown }
];

/** A cell whose hint comes at the level. */
function newAtTheLevel(cell: ShownCell): ShownCell {
	return {
		...cell,
		shown: { ...cell.shown, held: { since: { kind: 'comesAtLevel' }, until: undefined } }
	};
}

/** A cell whose hint is held since a level before, not new at the level. */
function heldSince(cell: ShownCell, level: number): ShownCell {
	return {
		...cell,
		shown: { ...cell.shown, held: { since: { kind: 'level', level }, until: undefined } }
	};
}

/** The hint the box shows, as where it is, its slot and, upcoming, its level. */
function shownOf(
	cellsOfTheSet: ShownCell[],
	upcomingHints: ShownUpcomingHint[],
	choice?: HintChoice
): string | undefined {
	const shown = hintOfTheBox(cellsOfTheSet, upcomingHints, choice);
	return (
		shown &&
		[shown.kind, shown.cell.slot, shown.kind === 'upcoming' ? shown.level : ''].join(' ').trim()
	);
}

describe('the hint shown in the box of the Inventory tab', () => {
	it('is at first the first new at the level, else the first drawn', () => {
		expect([
			shownOf([BOW, newAtTheLevel(BELT), newAtTheLevel(HELMET)], UPCOMING),
			shownOf([heldSince(BOW, 30), newAtTheLevel(BELT)], UPCOMING),
			shownOf([BOW, BELT], UPCOMING)
		]).toEqual(['atLevel Belt1', 'atLevel Belt1', 'atLevel Weapon1']);
	});

	it('is at first the first upcoming without a slot drawn, none without either', () => {
		expect([shownOf([], UPCOMING), shownOf([], [])]).toEqual(['upcoming Helm1 65', undefined]);
	});

	it('is the slot chosen, the hint upcoming chosen, whichever is new', () => {
		const drawn = [newAtTheLevel(BOW), BELT];
		expect([
			shownOf(drawn, UPCOMING, { kind: 'slot', cell: BELT.cell }),
			shownOf(drawn, UPCOMING, { kind: 'upcoming', hint: BELT.shown.onSlot, level: 70 })
		]).toEqual(['atLevel Belt1', 'upcoming Belt1 70']);
	});

	it('says whether it is the one chosen, not the one shown at first', () => {
		const drawn = [newAtTheLevel(BOW), BELT];
		expect([
			hintOfTheBox(drawn, [], { kind: 'slot', cell: BELT.cell })?.isChosen,
			hintOfTheBox(drawn, [], undefined)?.isChosen,
			hintOfTheBox(drawn, [], { kind: 'slot', cell: HELMET.cell })?.isChosen
		]).toEqual([true, false, false]);
	});

	it('is the hint its slot draws once the level of a hint upcoming chosen has come', () => {
		expect(
			shownOf([BOW, HELMET], [], { kind: 'upcoming', hint: HELMET.shown.onSlot, level: 65 })
		).toBe('atLevel Helm1');
	});

	it('is the hint of a line of the changes where a slot draws it, else what its slot draws now', () => {
		const manaFlask = cellHolding('Flask1', { kind: 'named', name: 'Any mana flask' }, 1);
		// poe2-tools writes the mana flask in `Flask2`, drawn in the cell 1 of `Flask1`.
		const writtenInFlask2: ShownCell = {
			...manaFlask,
			shown: { ...manaFlask.shown, onSlot: { ...manaFlask.shown.onSlot, slot: 'Flask2' } }
		};
		const lifeFlask = cellHolding('Flask1', { kind: 'named', name: 'Any life flask' });
		const drawn = [newAtTheLevel(BOW), lifeFlask, writtenInFlask2, BELT];
		expect([
			shownOf(drawn, [], { kind: 'change', hint: writtenInFlask2.shown.onSlot }),
			shownOf(drawn, [], {
				kind: 'change',
				hint: { slot: 'Belt1', item: { kind: 'unique', name: 'Headhunter' } }
			}),
			shownOf(drawn, [], { kind: 'change', hint: { slot: 'Helm1', item: { kind: 'unnamed' } } })
		]).toEqual(['atLevel Flask1', 'atLevel Belt1', 'atLevel Weapon1']);
		expect(
			hintOfTheBox(drawn, [], { kind: 'change', hint: writtenInFlask2.shown.onSlot })?.cell.column
		).toBe(1);
	});

	it('is the hint its slot still draws for a line of a slot of two cells whose hint is gone', () => {
		// The mana flask gone from the cell 1 of `Flask1`: its line leads to the life flask of the
		// cell 0, which the slot still draws (the owner, 2026-12-05).
		const lifeFlask = cellHolding('Flask1', { kind: 'named', name: 'Any life flask' });
		const manaFlaskGone: SlotHint = {
			slot: 'Flask1',
			item: { kind: 'named', name: 'Any mana flask' }
		};
		const shown = hintOfTheBox([BOW, lifeFlask, BELT], [], { kind: 'change', hint: manaFlaskGone });
		expect([shown?.cell, shown?.hint.onSlot.item]).toEqual([
			lifeFlask.cell,
			{ kind: 'named', name: 'Any life flask' }
		]);
	});

	it('is the hint shown at first when the level or the weapon set doesn’t show the one chosen', () => {
		expect([
			shownOf([newAtTheLevel(BELT)], [], { kind: 'slot', cell: BOW.cell }),
			shownOf([newAtTheLevel(BELT)], [], { kind: 'upcoming', hint: BOW.shown.onSlot, level: 80 })
		]).toEqual(['atLevel Belt1', 'atLevel Belt1']);
	});
});
