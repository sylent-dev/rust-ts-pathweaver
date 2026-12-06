// The words of the card of a passive: its name and its stats without the links of the game, its
// kind, its state at the level and its weapon set, the notes of the author.

import { describe, expect, it } from 'vitest';
import type { ShownPassiveOnItsCard } from '#lib/core.ts';
import { plainText } from '#lib/markup/plain-text.test-helper.ts';
import { passiveCardWords, type PassiveCardContent } from './passive-on-hover.ts';

/** A small passive of every build, taken since 16 in both sets, without a note. */
const takenSince16: PassiveCardContent = {
	drawnPlace: 0,
	passive: { kind: 'small', offer: 'everyBuild', textsId: 'cold_penetration8' },
	onItsCard: { kind: 'takenSince', level: 16, authorNotes: { notes: [], more: 0 } },
	weaponSets: 'bothSets'
};

const coldPenetration = {
	name: 'Cold Penetration',
	stats: ['Damage [Penetration|Penetrates] 6% [Resistances|Cold Resistance]']
};

describe('the words of the card of a passive', () => {
	it('names it and says its stats without the links of the game, its kind as its subtitle', () => {
		expect(passiveCardWords(takenSince16, coldPenetration)).toEqual({
			title: 'Cold Penetration',
			subtitle: 'Passive',
			stats: ['Damage Penetrates 6% Cold Resistance'],
			state: 'Taken at level 16',
			notes: [],
			moreNotes: 0
		});
		expect(
			passiveCardWords(
				{ ...takenSince16, passive: { ...takenSince16.passive, kind: 'jewelSocket' } },
				{ name: '[Jewel] Socket', stats: [] }
			)
		).toMatchObject({ title: 'Jewel Socket', subtitle: 'Jewel socket', stats: [] });
	});

	it('says « Ascendancy » before the kind of a passive of the ascendancy, its start a start', () => {
		const ofTheAscendancy = (kind: 'notable' | 'ascendancyStart') =>
			passiveCardWords(
				{ ...takenSince16, passive: { kind, offer: 'itsAscendancy', textsId: 'x' } },
				coldPenetration
			).subtitle;
		const ofTheOracleAlone = passiveCardWords(
			{ ...takenSince16, passive: { kind: 'notable', offer: 'oneAscendancyAlone', textsId: 'x' } },
			coldPenetration
		).subtitle;
		expect([
			ofTheAscendancy('notable'),
			ofTheAscendancy('ascendancyStart'),
			ofTheOracleAlone
		]).toEqual(['Ascendancy · Notable', 'Ascendancy · Start', 'Notable']);
	});

	it('says its state at the level, the word « level » written out, and the weapon set it is of alone', () => {
		const stateOf = (
			onItsCard: ShownPassiveOnItsCard,
			weaponSets: PassiveCardContent['weaponSets']
		) => passiveCardWords({ ...takenSince16, onItsCard, weaponSets }, coldPenetration).state;
		const none = { notes: [], more: 0 };
		expect([
			stateOf({ kind: 'takenSince', level: 70, authorNotes: none }, 'firstSetAlone'),
			stateOf({ kind: 'takenLater', level: 72, authorNotes: none }, 'secondSetAlone'),
			stateOf({ kind: 'takenLater', level: 38, authorNotes: none }, 'bothSets'),
			stateOf({ kind: 'notTaken' }, undefined)
		]).toEqual([
			'Taken at level 70 · set I',
			'Taken later, at level 72 · set II',
			'Taken later, at level 38',
			'Not taken'
		]);
	});

	it('gives the notes of the author the core sent, and how many more there are', () => {
		const noted = passiveCardWords(
			{
				...takenSince16,
				onItsCard: {
					kind: 'takenLater',
					level: 38,
					authorNotes: { notes: [plainText('From here.')], more: 2 }
				}
			},
			coldPenetration
		);
		expect([noted.notes, noted.moreNotes]).toEqual([[plainText('From here.')], 2]);
	});

	it('is named by the id of its texts when the game data don’t have them', () => {
		expect(passiveCardWords(takenSince16, undefined)).toMatchObject({
			title: 'cold_penetration8',
			stats: []
		});
	});
});
