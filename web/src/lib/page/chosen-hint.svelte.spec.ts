import { describe, expect, it } from 'vitest';
import { ChosenHint, isSameChoice } from './chosen-hint.svelte.ts';

const RING = { slot: 'Ring1', column: 0, row: 0 };
const MANA_FLASK = { slot: 'Flask1', column: 1, row: 0 };

describe('the hint chosen in the Inventory tab', () => {
	it('is the same choice on the same cell, and for a hint upcoming at the same level', () => {
		expect([
			isSameChoice({ kind: 'slot', cell: RING }, { kind: 'slot', cell: { ...RING } }),
			isSameChoice({ kind: 'slot', cell: RING }, { kind: 'slot', cell: MANA_FLASK }),
			isSameChoice({ kind: 'slot', cell: RING }, { kind: 'upcoming', cell: RING, level: 65 }),
			isSameChoice(
				{ kind: 'upcoming', cell: RING, level: 65 },
				{ kind: 'upcoming', cell: RING, level: 65 }
			),
			isSameChoice(
				{ kind: 'upcoming', cell: RING, level: 65 },
				{ kind: 'upcoming', cell: RING, level: 70 }
			),
			isSameChoice({ kind: 'slot', cell: RING }, undefined)
		]).toEqual([true, false, false, true, false, false]);
	});

	it('is just chosen when another is chosen, until its edge has flashed', () => {
		const chosen = new ChosenHint();
		expect([chosen.current, chosen.isJustChosen]).toEqual([undefined, false]);
		chosen.choose({ kind: 'slot', cell: RING });
		expect([chosen.current, chosen.isJustChosen]).toEqual([{ kind: 'slot', cell: RING }, true]);
		chosen.settle();
		chosen.choose({ kind: 'slot', cell: RING });
		expect(chosen.isJustChosen).toBe(false);
		chosen.choose({ kind: 'slot', cell: MANA_FLASK });
		expect(chosen.isJustChosen).toBe(true);
		chosen.forget();
		expect([chosen.current, chosen.isJustChosen]).toEqual([undefined, false]);
	});
});
