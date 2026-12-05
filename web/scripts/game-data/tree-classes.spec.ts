import { describe, expect, it } from 'vitest';
import { type JsonObject, objectAt, ShapeError } from './json-shape.ts';
import { readClasses } from './tree-classes.ts';
import { readPassiveNodes } from './tree-nodes.ts';

/** A node of `data.json` a build can name. */
function node(id: string, fields: Record<string, unknown> = {}) {
	return { id, name: id, x: 0, y: 0, ...fields };
}

/** The classes of a `data.json` read with its nodes, as the converter of the tree reads them. */
function readClassesOf(tree: JsonObject) {
	const nodes = objectAt(tree.nodes, 'tree.nodes');
	return readClasses(tree, { nodes, passiveNodes: readPassiveNodes(nodes).passiveNodes });
}

/** A `data.json` of two classes on one start, the second with the Deadeye and the Pathfinder. */
function treeOfTheRanger(fields: Record<string, unknown> = {}): JsonObject {
	return {
		classes: [
			{ name: 'Duelist', ascendancies: [] },
			{
				name: 'Ranger',
				ascendancies: [
					{ id: 'Ranger1', name: 'Deadeye' },
					{ id: 'Ranger2', name: null },
					{ id: 'Ranger3', name: 'Pathfinder' }
				],
				...fields
			}
		],
		nodes: {
			1: node('ranger596', { classStartIndex: [0, 1] }),
			2: node('projectiles15'),
			3: node('mastery_bow1', { isMastery: true })
		},
		skillOverrides: { 71: { id: 'attack_damage1', name: 'Attack Damage', stats: [] } }
	};
}

describe('readClasses', () => {
	it('gives each class with an ascendancy that has a name its start and those ascendancies', () => {
		expect(readClassesOf(treeOfTheRanger())).toEqual({
			classes: [
				{
					name: 'Ranger',
					startId: 'ranger596',
					ascendancyIds: ['Ranger1', 'Ranger3'],
					replacements: []
				}
			],
			replacementOfNoNodeCount: 0
		});
	});

	it("reads the passives a class has in place of others, and counts those of a node the export doesn't have", () => {
		const read = readClassesOf(treeOfTheRanger({ overridePairs: { 2: 71, 999: 71 } }));
		expect(read.classes[0]?.replacements).toEqual([
			{
				replaced: {
					id: 'projectiles15',
					entry: node('projectiles15'),
					place: 'tree.nodes.2'
				},
				replacement: {
					id: 'attack_damage1',
					entry: { id: 'attack_damage1', name: 'Attack Damage', stats: [] },
					place: 'tree.skillOverrides.71'
				}
			}
		]);
		expect(read.replacementOfNoNodeCount).toBe(1);
	});

	it('reads a class without a passive in place of another, written as an empty array or as nothing', () => {
		for (const overridePairs of [[], null]) {
			expect(readClassesOf(treeOfTheRanger({ overridePairs })).classes[0]?.replacements).toEqual(
				[]
			);
		}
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
			'passives in place of others written as a list',
			treeOfTheRanger({ overridePairs: [[2, 71]] }),
			new ShapeError('tree.classes[1].overridePairs', 'an object, or an empty array')
		],
		[
			'a passive in place of a node no build can name',
			treeOfTheRanger({ overridePairs: { 3: 71 } }),
			new ShapeError('tree.classes[1].overridePairs.3', 'the key of a node a build can name')
		],
		[
			"a passive in place of another that the export doesn't have",
			treeOfTheRanger({ overridePairs: { 2: 72 } }),
			new ShapeError(
				'tree.classes[1].overridePairs.2',
				'the key of an entry of tree.skillOverrides'
			)
		],
		[
			'a passive in place of another with the id of a node',
			{
				...treeOfTheRanger({ overridePairs: { 2: 71 } }),
				skillOverrides: { 71: { id: 'ranger596', name: 'Ranger' } }
			},
			new ShapeError('tree.skillOverrides.71.id', 'an id no node has')
		]
	])('stops at %s', (_case, tree, error) => {
		expect(() => readClassesOf(tree)).toThrow(error);
	});
});
