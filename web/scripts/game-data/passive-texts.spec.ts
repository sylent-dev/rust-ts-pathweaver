import { describe, expect, it } from 'vitest';
import { ShapeError } from './json-shape.ts';
import { convertPassiveTexts } from './passive-texts.ts';

/** The texts of the nodes of {@link treeExport} a build can name. */
const TEXTS_OF_THE_NODES = {
	ranger596: { name: 'RANGER', stats: [] },
	projectiles15: {
		name: 'Projectile Damage',
		stats: ['10% increased [Projectile] Damage', '5% increased [Attack] Speed']
	},
	AscendancyRanger1Small1: { name: 'Mark Effect', stats: ['4% increased Effect of your [Mark]s'] },
	AscendancyHuntress1Small1: { name: 'Accuracy', stats: ['12% increased [Accuracy] Rating'] }
};

/**
 * A `data.json` of a start, a passive, a mastery, a place without an id and a passive of each
 * ascendancy: the nodes of the Ranger and of the Huntress, who have, as the Amazon, the passives
 * of `overridePairs` in place of others, among the entries of `skillOverrides` given.
 */
function treeExport(
	overridePairs: {
		Ranger?: Record<string, number>;
		Huntress?: Record<string, number>;
		Amazon?: Record<string, number>;
	} = {},
	skillOverrides: Record<string, unknown> = {}
) {
	return {
		classes: [
			{
				name: 'Ranger',
				ascendancies: [{ id: 'Ranger1', name: 'Deadeye' }],
				overridePairs: overridePairs.Ranger
			},
			{
				name: 'Huntress',
				ascendancies: [{ id: 'Huntress1', name: 'Amazon', overridePairs: overridePairs.Amazon }],
				overridePairs: overridePairs.Huntress
			}
		],
		nodes: {
			root: {},
			1: { id: 'ranger596', classStartIndex: [0, 1], ...TEXTS_OF_THE_NODES.ranger596 },
			2: { id: 'projectiles15', ...TEXTS_OF_THE_NODES.projectiles15 },
			3: { id: 'mastery_bow1', name: 'Bow Mastery', stats: [], isMastery: true },
			4: { id: null, name: '', stats: [] },
			5: {
				id: 'AscendancyRanger1Small1',
				ascendancyId: 'Ranger1',
				...TEXTS_OF_THE_NODES.AscendancyRanger1Small1
			},
			6: {
				id: 'AscendancyHuntress1Small1',
				ascendancyId: 'Huntress1',
				...TEXTS_OF_THE_NODES.AscendancyHuntress1Small1
			}
		},
		skillOverrides
	};
}

describe('convertPassiveTexts', () => {
	it('names each node a build can name with its stats, their markup kept', () => {
		const strength = { id: 'generic_attribute_strength', name: 'Strength', stats: ['+5 to it'] };
		expect(convertPassiveTexts(treeExport({}, { 1: strength }))).toEqual(TEXTS_OF_THE_NODES);
	});

	it('names the passives the classes and the ascendancies have in place of others, one that two share once', () => {
		const texts = convertPassiveTexts(
			treeExport(
				{ Ranger: { 2: 71 }, Huntress: { 2: 71 }, Amazon: { 6: 72 } },
				{
					71: {
						id: 'attack_damage1',
						name: 'Attack Damage',
						stats: ['8% increased [Attack] Damage']
					},
					72: {
						id: 'AscendancyAltHuntress1Small1',
						name: 'Critical Chance',
						stats: ['10% increased [Critical|Critical Hit] Chance']
					}
				}
			)
		);
		expect(texts).toEqual({
			...TEXTS_OF_THE_NODES,
			attack_damage1: { name: 'Attack Damage', stats: ['8% increased [Attack] Damage'] },
			AscendancyAltHuntress1Small1: {
				name: 'Critical Chance',
				stats: ['10% increased [Critical|Critical Hit] Chance']
			}
		});
	});

	it('stops at a passive without its stats', () => {
		const tree = treeExport();
		expect(() =>
			convertPassiveTexts({
				...tree,
				nodes: { ...tree.nodes, 7: { id: 'projectiles16', name: 'Projectile Damage' } }
			})
		).toThrow(new ShapeError('tree.nodes.7.stats', 'an array'));
	});
});
