import { describe, expect, it } from 'vitest';
import { ShapeError } from './json-shape.ts';
import { convertPassiveTexts } from './passive-texts.ts';
import { readTreeExport } from './tree-export.ts';
import { exportNode, treeExportOfTheRanger } from './tree-export.test-helper.ts';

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
	return treeExportOfTheRanger({
		classFields: { overridePairs: overridePairs.Ranger },
		moreClasses: [
			{
				name: 'Huntress',
				ascendancies: [{ id: 'Huntress1', name: 'Amazon', overridePairs: overridePairs.Amazon }],
				overridePairs: overridePairs.Huntress
			}
		],
		moreNodes: {
			root: {},
			1: exportNode('ranger596', { classStartIndex: [1, 2], ...TEXTS_OF_THE_NODES.ranger596 }),
			2: exportNode('projectiles15', TEXTS_OF_THE_NODES.projectiles15),
			3: exportNode('mastery_bow1', { name: 'Bow Mastery', isMastery: true }),
			4: { id: null, name: '', stats: [] },
			6: exportNode('AscendancyHuntress1Small1', {
				ascendancyId: 'Huntress1',
				...TEXTS_OF_THE_NODES.AscendancyHuntress1Small1
			}),
			// The passive of the Deadeye, in place of its start.
			9: exportNode('AscendancyRanger1Small1', {
				ascendancyId: 'Ranger1',
				...TEXTS_OF_THE_NODES.AscendancyRanger1Small1
			})
		},
		skillOverrides
	});
}

/** The texts of the passives of a `data.json`, read as the converter reads it. */
function textsOf(exportOfTheTest: unknown) {
	const { exportNodes, classes } = readTreeExport(exportOfTheTest);
	return convertPassiveTexts(exportNodes.passiveNodes, classes);
}

describe('convertPassiveTexts', () => {
	it('names each node a build can name with its stats, their markup kept', () => {
		const strength = { id: 'generic_attribute_strength', name: 'Strength', stats: ['+5 to it'] };
		expect(textsOf(treeExport({}, { 1: strength }))).toEqual(TEXTS_OF_THE_NODES);
	});

	it('names the passives the classes and the ascendancies have in place of others, one that two share once', () => {
		const texts = textsOf(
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
			textsOf({
				...tree,
				nodes: { ...tree.nodes, 7: { id: 'projectiles16', name: 'Projectile Damage' } }
			})
		).toThrow(new ShapeError('tree.nodes.7.stats', 'an array'));
	});
});
