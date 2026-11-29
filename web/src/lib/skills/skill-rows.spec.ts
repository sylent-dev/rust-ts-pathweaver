import { describe, expect, it } from 'vitest';
import type { MarkupText, ShownSkill, ShownSupport, GemHeldLevels } from '#lib/core.ts';
import type { Gem, GemKind } from '#lib/game-data/format.ts';
import type { GameDataState } from '#lib/page/game-data.svelte.ts';
import { skillRows } from './skill-rows.ts';

/** Held from the start to the last level, as most gems of these tests. */
const FROM_THE_START: GemHeldLevels = { since: { kind: 'theStart' }, until: undefined };

/** A note of one text without a style, as the core reads it. */
const NOTE: MarkupText = {
	pieces: [
		{
			kind: 'text',
			text: 'Main skill',
			style: {
				isBold: false,
				isItalic: false,
				isUnderlined: false,
				size: undefined,
				colour: undefined
			}
		}
	],
	isCut: false
};

/** A gem of the game data of this kind, named after its id. */
function gemOf(id: string, kind: GemKind): Gem {
	return { name: `Name of ${id}`, kind, attributes: [], tags: [] };
}

/** Game data loaded that know these gems, each with an icon. */
function gameDataOf(...gems: [id: string, kind: GemKind][]): GameDataState {
	const known = new Map(gems.map(([id, kind]) => [id, gemOf(id, kind)]));
	return {
		kind: 'loaded',
		gameData: {
			version: '0.5.5',
			gem: (id) => known.get(id),
			ascendancy: () => undefined,
			portrait: () => undefined,
			gemIcon: (id) => (known.has(id) ? `/icons/${id}.webp` : undefined)
		}
	};
}

const support = (id: string, isNew = false): ShownSupport => ({
	id,
	held: FROM_THE_START,
	note: undefined,
	isNew
});
const skill = (
	id: string,
	supports: ShownSupport[],
	{ note, isNew = false }: { note?: MarkupText; isNew?: boolean } = {}
): ShownSkill => ({
	id,
	held: FROM_THE_START,
	note,
	isNew,
	supports
});

describe('the rows of the skills', () => {
	it("name each gem and give its icon from the game data, its id's end and none when they don't know it", () => {
		const gameData = gameDataOf(['Metadata/Items/Gems/SkillGemComet', 'skill']);
		const [row] = skillRows(
			{
				skills: [
					skill(
						'Metadata/Items/Gems/SkillGemComet',
						[support('Metadata/Items/Gems/SupportGemUnknown', true)],
						{ note: NOTE }
					)
				]
			},
			gameData
		);

		expect(row?.skill).toEqual({
			id: 'Metadata/Items/Gems/SkillGemComet',
			name: 'Name of Metadata/Items/Gems/SkillGemComet',
			gem: gemOf('Metadata/Items/Gems/SkillGemComet', 'skill'),
			icon: '/icons/Metadata/Items/Gems/SkillGemComet.webp',
			held: FROM_THE_START,
			isNew: false,
			note: NOTE
		});
		expect(row?.supports).toEqual([
			{
				id: 'Metadata/Items/Gems/SupportGemUnknown',
				name: 'SupportGemUnknown',
				gem: 'unknown',
				icon: undefined,
				held: FROM_THE_START,
				isNew: true,
				note: undefined
			}
		]);
	});

	it('put the skills a spirit gem triggers apart from its supports, each in the order of the file', () => {
		const gameData = gameDataOf(
			['CastOnCritical', 'spirit'],
			['Comet', 'skill'],
			['Spark', 'spirit'],
			['Brink', 'support'],
			['Rising', 'lineage']
		);
		const [row] = skillRows(
			{
				skills: [
					skill('CastOnCritical', [
						support('Comet'),
						support('Brink'),
						support('Unknown'),
						support('Spark'),
						support('Rising')
					])
				]
			},
			gameData
		);

		expect(row?.supports.map((gem) => gem.id)).toEqual(['Brink', 'Unknown', 'Rising']);
		expect(row?.triggered.map((gem) => gem.id)).toEqual(['Comet', 'Spark']);
	});

	it('name each gem by the end of its id, not looked up and without an icon, while the game data load or when they failed', () => {
		for (const gameData of [{ kind: 'loading' }, { kind: 'failed' }] as const) {
			const rows = skillRows(
				{ skills: [skill('Metadata/Items/Gems/SkillGemComet', [support('A/B')])] },
				gameData
			);

			expect(
				rows.map((row) => [
					[row.skill.name, row.skill.gem, row.skill.icon],
					row.supports.map((gem) => [gem.name, gem.gem, gem.icon])
				])
			).toEqual([
				[['SkillGemComet', 'not-looked-up', undefined], [['B', 'not-looked-up', undefined]]]
			]);
		}
	});
});
