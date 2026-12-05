import { afterEach, describe, expect, it } from 'vitest';
import {
	chooseHintOfChange,
	ChosenHint,
	chosenHint,
	isSameChoice,
	isSameHintOnSlot
} from './chosen-hint.svelte.ts';
import { openBuilds } from './open-builds.svelte.ts';
import { openedBuild } from './opened-build.test-helper.ts';
import { shownWeaponSet } from './weapon-set.svelte.ts';

const RING = { slot: 'Ring1', column: 0, row: 0 };
const MANA_FLASK = { slot: 'Flask1', column: 1, row: 0 };

afterEach(() => {
	chosenHint.forget();
	shownWeaponSet.show(1);
	for (const { contentKey } of openBuilds.all) {
		openBuilds.close(contentKey);
	}
});

const ROBE = { slot: 'BodyArmour1', item: { kind: 'named', name: 'Sacramental Robe' } } as const;
const IRON_RING = { slot: 'Ring1', item: { kind: 'named', name: 'Iron Ring' } } as const;

describe('the hint chosen in the Inventory tab', () => {
	it('is the same choice on the same cell, and for the same hint upcoming at the same level', () => {
		expect([
			isSameChoice({ kind: 'slot', cell: RING }, { kind: 'slot', cell: { ...RING } }),
			isSameChoice({ kind: 'slot', cell: RING }, { kind: 'slot', cell: MANA_FLASK }),
			isSameChoice({ kind: 'slot', cell: RING }, { kind: 'upcoming', hint: IRON_RING, level: 65 }),
			isSameChoice(
				{ kind: 'upcoming', hint: IRON_RING, level: 65 },
				{ kind: 'upcoming', hint: { ...IRON_RING }, level: 65 }
			),
			isSameChoice(
				{ kind: 'upcoming', hint: IRON_RING, level: 65 },
				{ kind: 'upcoming', hint: IRON_RING, level: 70 }
			),
			isSameChoice(
				{ kind: 'upcoming', hint: IRON_RING, level: 65 },
				{
					kind: 'upcoming',
					hint: { ...IRON_RING, item: { kind: 'unique', name: 'Ventor’s Gamble' } },
					level: 65
				}
			),
			isSameChoice({ kind: 'slot', cell: RING }, undefined)
		]).toEqual([true, false, false, true, false, false, false]);
	});

	it('is the same hint of a line of the changes on the same slot of the file, with the same item', () => {
		expect([
			isSameChoice({ kind: 'change', hint: ROBE }, { kind: 'change', hint: { ...ROBE } }),
			isSameChoice({ kind: 'change', hint: ROBE }, { kind: 'slot', cell: RING }),
			isSameHintOnSlot(ROBE, { ...ROBE, slot: 'BodyArmour2' }),
			isSameHintOnSlot(ROBE, { ...ROBE, item: { kind: 'unique', name: 'Sacramental Robe' } }),
			isSameHintOnSlot(ROBE, { ...ROBE, item: { kind: 'named', name: 'Vile Robe' } }),
			isSameHintOnSlot(
				{ slot: 'Belt1', item: { kind: 'unnamed' } },
				{ slot: 'Belt1', item: { kind: 'unnamed' } }
			),
			isSameHintOnSlot(
				{ slot: 'Belt1', item: { kind: 'unnamed' } },
				{ slot: 'Belt1', item: { kind: 'named', name: '' } }
			)
		]).toEqual([true, false, false, false, false, true, false]);
	});

	it('shows the weapon set of the weapon of a line of the changes, and keeps it for another slot', () => {
		chooseHintOfChange({ slot: 'Weapon2', item: { kind: 'unique', name: 'Widowhail' } });
		expect([chosenHint.current?.kind, shownWeaponSet.current]).toEqual(['change', 2]);
		chooseHintOfChange(ROBE);
		expect([chosenHint.current, shownWeaponSet.current]).toEqual([
			{ kind: 'change', hint: ROBE },
			2
		]);
	});

	it('is kept by each build, none in a build where none was chosen', () => {
		openBuilds.openAll([openedBuild('Ember'), openedBuild('Frost')]);
		openBuilds.show('Ember');
		chosenHint.choose({ kind: 'slot', cell: RING });
		openBuilds.show('Frost');
		const inFrost = chosenHint.current;
		chosenHint.choose({ kind: 'slot', cell: MANA_FLASK });
		openBuilds.show('Ember');
		expect([inFrost, chosenHint.current]).toEqual([undefined, { kind: 'slot', cell: RING }]);
	});

	it('is forgotten with the level when its build closes, kept in the others', () => {
		openBuilds.openAll([openedBuild('Ember'), openedBuild('Frost')]);
		openBuilds.show('Frost');
		chosenHint.choose({ kind: 'slot', cell: MANA_FLASK });
		openBuilds.show('Ember');
		chosenHint.choose({ kind: 'slot', cell: RING });
		openBuilds.close('Ember');
		const inFrost = chosenHint.current;
		openBuilds.openAll([openedBuild('Ember')]);
		openBuilds.show('Ember');
		expect([inFrost, chosenHint.current]).toEqual([{ kind: 'slot', cell: MANA_FLASK }, undefined]);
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
