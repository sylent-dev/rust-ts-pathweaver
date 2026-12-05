import { describe, expect, it } from 'vitest';
import { type JsonObject, objectAt, ShapeError } from './json-shape.ts';
import { readClasses } from './tree-classes.ts';
import { readPassiveNodes } from './tree-nodes.ts';

/** A node of `data.json` a build can name. */
function node(id: string, fields: Record<string, unknown> = {}) {
	return { id, name: id, x: 0, y: 0, ...fields };
}

/** An entry of `skillOverrides`, a passive in place of another. */
const ATTACK_DAMAGE = { id: 'attack_damage1', name: 'Attack Damage', stats: [] };

/** The node of {@link treeOfTheRanger} the tests replace, and {@link ATTACK_DAMAGE} in its place. */
const ATTACK_DAMAGE_FOR_PROJECTILES = {
	replaced: { id: 'projectiles15', entry: node('projectiles15'), place: 'tree.nodes.2' },
	replacement: { id: 'attack_damage1', entry: ATTACK_DAMAGE, place: 'tree.skillOverrides.71' }
};

/** The classes of a `data.json` read with its nodes, as the converter of the tree reads them. */
function readClassesOf(tree: JsonObject) {
	const nodes = objectAt(tree.nodes, 'tree.nodes');
	return readClasses(tree, { nodes, passiveNodes: readPassiveNodes(nodes).passiveNodes });
}

/**
 * A `data.json` of two classes on one start, the second with the Deadeye and the Pathfinder, a
 * passive each, around a slot without a name; `skillOverrides` holds {@link ATTACK_DAMAGE} at 71
 * when a pair of the tree given names it.
 */
function treeOfTheRanger(
	parts: {
		classFields?: Record<string, unknown>;
		deadeyeFields?: Record<string, unknown>;
		/** The ascendancies after the three of the Ranger. */
		moreAscendancies?: unknown[];
		moreNodes?: Record<string, unknown>;
		skillOverrides?: Record<string, unknown>;
	} = {}
): JsonObject {
	return {
		classes: [
			{ name: 'Duelist', ascendancies: [] },
			{
				name: 'Ranger',
				ascendancies: [
					{ id: 'Ranger1', name: 'Deadeye', ...parts.deadeyeFields },
					{ id: 'Ranger2', name: null },
					{ id: 'Ranger3', name: 'Pathfinder' },
					...(parts.moreAscendancies ?? [])
				],
				...parts.classFields
			}
		],
		nodes: {
			1: node('ranger596', { classStartIndex: [0, 1] }),
			2: node('projectiles15'),
			3: node('mastery_bow1', { isMastery: true }),
			4: node('AscendancyRanger1Small1', { ascendancyId: 'Ranger1' }),
			5: node('AscendancyRanger3Small1', { ascendancyId: 'Ranger3' }),
			6: node('projectiles16'),
			...parts.moreNodes
		},
		skillOverrides: parts.skillOverrides ?? {}
	};
}

describe('readClasses', () => {
	it('gives each class with an ascendancy that has a name its start and those ascendancies', () => {
		expect(readClassesOf(treeOfTheRanger())).toEqual({
			classes: [
				{
					name: 'Ranger',
					startId: 'ranger596',
					ascendancies: [
						{ id: 'Ranger1', passivesOf: undefined, replacements: [] },
						{ id: 'Ranger3', passivesOf: undefined, replacements: [] }
					],
					replacements: []
				}
			],
			replacementOfNoNodeCount: 0
		});
	});

	it("reads the passives a class has in place of others, and counts those of a node the export doesn't have", () => {
		const read = readClassesOf(
			treeOfTheRanger({
				classFields: { overridePairs: { 2: 71, 999: 71 } },
				skillOverrides: { 71: ATTACK_DAMAGE }
			})
		);
		expect(read.classes[0]?.replacements).toEqual([ATTACK_DAMAGE_FOR_PROJECTILES]);
		expect(read.replacementOfNoNodeCount).toBe(1);
	});

	it('reads a class without a passive in place of another, written as an empty array or as nothing', () => {
		for (const overridePairs of [[], null]) {
			const read = readClassesOf(treeOfTheRanger({ classFields: { overridePairs } }));
			expect(read.classes[0]?.replacements).toEqual([]);
		}
	});

	it('reads the passives an ascendancy with passives of its own has in place of others', () => {
		const read = readClassesOf(
			treeOfTheRanger({
				deadeyeFields: { overridePairs: { 2: 71, 999: 71 } },
				skillOverrides: { 71: ATTACK_DAMAGE }
			})
		);
		expect(read.classes[0]?.ascendancies).toEqual([
			{ id: 'Ranger1', passivesOf: undefined, replacements: [ATTACK_DAMAGE_FOR_PROJECTILES] },
			{ id: 'Ranger3', passivesOf: undefined, replacements: [] }
		]);
		expect(read.classes[0]?.replacements).toEqual([]);
		expect(read.replacementOfNoNodeCount).toBe(1);
	});

	it('gives an ascendancy without a node of its own the passives of the ascendancy it replaces some of', () => {
		const alternateSmall = { id: 'AscendancyAltRanger1Small1', name: 'Mark Duration', stats: [] };
		const read = readClassesOf(
			treeOfTheRanger({
				moreAscendancies: [
					{ id: 'Ranger3b', name: 'Other Pathfinder', overridePairs: { 2: 71, 5: 72 } }
				],
				skillOverrides: { 71: ATTACK_DAMAGE, 72: alternateSmall }
			})
		);
		expect(read.classes[0]?.ascendancies[2]).toEqual({
			id: 'Ranger3b',
			passivesOf: 'Ranger3',
			replacements: [
				ATTACK_DAMAGE_FOR_PROJECTILES,
				{
					replaced: {
						id: 'AscendancyRanger3Small1',
						entry: node('AscendancyRanger3Small1', { ascendancyId: 'Ranger3' }),
						place: 'tree.nodes.5'
					},
					replacement: {
						id: 'AscendancyAltRanger1Small1',
						entry: alternateSmall,
						place: 'tree.skillOverrides.72'
					}
				}
			]
		});
	});

	it('leaves aside the entries of the attribute a player chooses, which no pair names', () => {
		const tree = treeOfTheRanger({
			skillOverrides: {
				1: { id: 'generic_attribute_strength', name: 'Strength', stats: [] },
				5: { id: 'pathfinder_alternate_generic_attribute_damage', name: 'Damage', stats: [] }
			}
		});
		expect(readClassesOf(tree).classes[0]?.replacements).toEqual([]);
	});

	it.each([
		[
			"a start of a class the export doesn't list",
			{ ...treeOfTheRanger(), nodes: { 1: node('ranger596', { classStartIndex: [2] }) } },
			new ShapeError('tree.nodes.1.classStartIndex[0]', 'the index of a class')
		],
		[
			'a class of a build without a start',
			{ ...treeOfTheRanger(), nodes: { 1: node('ranger596', { classStartIndex: [0] }) } },
			new ShapeError('the class Ranger', 'a node that starts it')
		],
		[
			'a class two nodes start',
			treeOfTheRanger({ moreNodes: { 7: node('ranger597', { classStartIndex: [1] }) } }),
			new ShapeError(
				'tree.nodes.7.classStartIndex[0]',
				'a class no other node starts, as ranger596'
			)
		],
		[
			'passives in place of others written as a list',
			treeOfTheRanger({ classFields: { overridePairs: [[2, 71]] } }),
			new ShapeError('tree.classes[1].overridePairs', 'an object, or an empty array')
		],
		[
			'a passive in place of a node no build can name',
			treeOfTheRanger({
				classFields: { overridePairs: { 3: 71 } },
				skillOverrides: { 71: ATTACK_DAMAGE }
			}),
			new ShapeError('tree.classes[1].overridePairs.3', 'the key of a node a build can name')
		],
		[
			"a passive in place of another that the export doesn't have",
			treeOfTheRanger({ deadeyeFields: { overridePairs: { 2: 72 } } }),
			new ShapeError(
				'tree.classes[1].ascendancies[0].overridePairs.2',
				'the key of an entry of tree.skillOverrides'
			)
		],
		[
			'a passive in place of another with the id of a node',
			treeOfTheRanger({
				classFields: { overridePairs: { 2: 71 } },
				skillOverrides: { 71: { id: 'ranger596', name: 'Ranger' } }
			}),
			new ShapeError('tree.skillOverrides.71.id', 'an id no node has')
		],
		[
			'two passives in place of others with one id, of a class and of an ascendancy',
			treeOfTheRanger({
				classFields: { overridePairs: { 2: 71 } },
				deadeyeFields: { overridePairs: { 6: 72 } },
				skillOverrides: { 71: ATTACK_DAMAGE, 72: { ...ATTACK_DAMAGE, name: 'Attack Speed' } }
			}),
			new ShapeError(
				'tree.skillOverrides.71.id',
				'an id of its own, not that of tree.skillOverrides.72'
			)
		],
		[
			'a passive in place of another that no class and no ascendancy has',
			treeOfTheRanger({ skillOverrides: { 71: ATTACK_DAMAGE } }),
			new ShapeError(
				'tree.skillOverrides.71',
				'a passive a class or an ascendancy of a build has in place of another, attack_damage1'
			)
		],
		[
			'an ascendancy without a node and without a passive in place of another',
			treeOfTheRanger({ moreAscendancies: [{ id: 'Ranger3b', name: 'Other Pathfinder' }] }),
			new ShapeError(
				'the ascendancy Ranger3b',
				'nodes of its own, or passives in place of those of one other ascendancy'
			)
		],
		[
			'an ascendancy without a node that has passives in place of those of two others',
			treeOfTheRanger({
				moreAscendancies: [
					{ id: 'Ranger3b', name: 'Other Pathfinder', overridePairs: { 4: 71, 5: 71 } }
				],
				skillOverrides: { 71: ATTACK_DAMAGE }
			}),
			new ShapeError(
				'the ascendancy Ranger3b',
				'nodes of its own, or passives in place of those of one other ascendancy'
			)
		],
		[
			'an ascendancy with nodes that has a passive in place of one of another ascendancy',
			treeOfTheRanger({
				deadeyeFields: { overridePairs: { 5: 71 } },
				skillOverrides: { 71: ATTACK_DAMAGE }
			}),
			new ShapeError(
				'tree.classes[1].ascendancies[0].overridePairs',
				'passives of its own ascendancy, which has nodes, or of none'
			)
		]
	])('stops at %s', (_case, tree, error) => {
		expect(() => readClassesOf(tree)).toThrow(error);
	});
});
