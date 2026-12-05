import { describe, expect, it } from 'vitest';
import type { PassiveTree } from '#lib/game-data/format.ts';
import { ShapeError } from './json-shape.ts';
import { convertPassiveTree, passiveTreeJson } from './passive-tree.ts';

/** The art the nodes of the tests name as their icon. */
const DAMAGE_ART = 'Art/2DArt/SkillIcons/passives/damage.png';

/** The place of the icon of {@link DAMAGE_ART} in the sheets at each size, by its key. */
const ICON_INDEX_BY_KEY = new Map([
	[`normalActive:${DAMAGE_ART}`, 0],
	[`notableActive:${DAMAGE_ART}`, 1],
	[`keystoneActive:${DAMAGE_ART}`, 2]
]);

/** A node of `data.json` a build can name, at the centre of the tree unless its fields say more. */
function node(id: string, fields: Record<string, unknown> = {}) {
	return { id, name: id, icon: DAMAGE_ART, x: 0, y: 0, ...fields };
}

/** The tree of a `data.json`, its icons at the places of {@link ICON_INDEX_BY_KEY}. */
function convert(treeExport: unknown) {
	return convertPassiveTree(treeExport, ICON_INDEX_BY_KEY);
}

/** The classes of a `data.json`: the Ranger, with the Deadeye and a slot without a name. */
const CLASSES = [
	{ name: 'Marauder', ascendancies: [] },
	{
		name: 'Ranger',
		ascendancies: [
			{ id: 'Ranger1', name: 'Deadeye' },
			{ id: 'Ranger2', name: null }
		]
	}
];

/** A `data.json` of the nodes and the edges given, without a class. */
function treeExport(nodes: Record<string, unknown>, edges: unknown[] = []) {
	return { classes: [], nodes, edges };
}

/** A `data.json` whose node 1 starts the Ranger of {@link CLASSES}. */
function treeExportOfTheRanger(nodes: Record<string, unknown>, edges: unknown[] = []) {
	return {
		classes: CLASSES,
		nodes: { 1: node('ranger596', { classStartIndex: [1] }), ...nodes },
		edges
	};
}

describe('convertPassiveTree', () => {
	it('writes each node a build can name as a passive, by its id, at its place to the hundredth', () => {
		const converted = convert(
			treeExport({
				root: { group: 0, out: ['7'] },
				7: node('projectiles15', { x: -1798.3200000001, y: 12.346 }),
				8: node('mastery_bow1', { isMastery: true }),
				9: { id: null, name: '', ascendancyId: 'Templar1', x: 5, y: 5 }
			})
		);
		expect(converted).toEqual({
			tree: {
				passives: { projectiles15: { x: -1798.32, y: 12.35, kind: 'small', icon: 0 } },
				links: [],
				classes: {}
			},
			nodesLeftOut: { masteryCount: 1, withoutIdCount: 2 },
			edgeToItselfCount: 0,
			replacementOfNoNodeCount: 0
		});
	});

	it('gives a passive the kind of its flags, a keystone or a jewel socket before a notable', () => {
		const { tree } = convert(
			treeExportOfTheRanger({
				2: node('small1'),
				3: node('attribute1', { isGenericAttribute: true }),
				4: node('notable1', { isNotable: true }),
				5: node('keystone1', { isNotable: true, isKeystone: true }),
				6: node('socket1', { isNotable: true, isJewelSocket: true }),
				7: node('start1', { isAscendancyStart: true, ascendancyId: 'Ranger1' })
			})
		);
		const kindById = Object.fromEntries(
			Object.entries(tree.passives).map(([id, passive]) => [id, passive.kind])
		);
		expect(kindById).toEqual({
			ranger596: 'classStart',
			small1: 'small',
			attribute1: 'attribute',
			notable1: 'notable',
			keystone1: 'keystone',
			socket1: 'jewelSocket',
			start1: 'ascendancyStart'
		});
	});

	it('finds the icon of a passive at the size of its kind, and none for a kind drawn by its frame alone', () => {
		const { tree } = convert(
			treeExportOfTheRanger({
				2: node('small1'),
				3: node('attribute1', { isGenericAttribute: true }),
				4: node('notable1', { isNotable: true }),
				5: node('keystone1', { isKeystone: true }),
				6: node('socket1', { isJewelSocket: true, icon: '' }),
				7: node('start1', { isAscendancyStart: true, ascendancyId: 'Ranger1' })
			})
		);
		const iconById = Object.fromEntries(
			Object.entries(tree.passives).map(([id, passive]) => [id, passive.icon])
		);
		expect(iconById).toEqual({
			ranger596: undefined,
			small1: 0,
			attribute1: 0,
			notable1: 1,
			keystone1: 2,
			socket1: undefined,
			start1: undefined
		});
	});

	it('names the ascendancy of a passive, and writes its class with its start', () => {
		const { tree } = convert(
			treeExportOfTheRanger({
				2: node('AscendancyRanger1Notable1', { isNotable: true, ascendancyId: 'Ranger1' })
			})
		);
		expect(tree.passives.AscendancyRanger1Notable1).toEqual({
			x: 0,
			y: 0,
			kind: 'notable',
			icon: 1,
			ascendancy: 'Ranger1'
		});
		expect(tree.classes).toEqual({ Ranger: { start: 'ranger596', ascendancies: ['Ranger1'] } });
	});

	it('links two passives by their ids, sorted by them, with the centre of a curved link', () => {
		const { tree } = convert(
			treeExport(
				{
					root: {},
					1: node('b'),
					2: node('a'),
					3: node('c'),
					4: node('mastery', { isMastery: true })
				},
				[
					{ from: 'root', to: 1 },
					{ from: 1, to: 3 },
					{ from: 1, to: 2, orbit: 3, orbitX: 10.126, orbitY: -4 },
					{ from: 2, to: 3, orbit: 0 },
					{ from: 4, to: 3 }
				]
			)
		);
		expect(tree.links).toEqual([
			{ from: 'a', to: 'c' },
			{ from: 'b', to: 'a', curveCentre: { x: 10.13, y: -4 } },
			{ from: 'b', to: 'c' }
		]);
	});

	it('writes the passives a class has in place of others, with their kind, and counts those of no node', () => {
		const converted = convert({
			classes: [
				{ name: 'Marauder', overridePairs: { 2: 71 } },
				{
					name: 'Ranger',
					ascendancies: [{ id: 'Ranger1', name: 'Deadeye' }],
					overridePairs: { 2: 71, 3: 72, 999: 71 }
				}
			],
			nodes: {
				1: node('ranger596', { classStartIndex: [1] }),
				2: node('projectiles15'),
				3: node('projectiles16', { isNotable: true })
			},
			edges: [],
			skillOverrides: {
				71: node('attack_damage1', { isNotable: true }),
				72: node('attack_damage2')
			}
		});
		expect(converted.tree.classes).toEqual({
			Ranger: {
				start: 'ranger596',
				ascendancies: ['Ranger1'],
				replacements: {
					projectiles15: { id: 'attack_damage1', kind: 'notable', icon: 1 },
					projectiles16: { id: 'attack_damage2', kind: 'small', icon: 0 }
				}
			}
		});
		expect(converted.replacementOfNoNodeCount).toBe(1);
	});

	it('stops at a passive of a kind with a rule of its own that a class has another for', () => {
		const tree = {
			classes: [{ ...CLASSES[1], overridePairs: { 2: 71 } }],
			nodes: {
				1: node('ranger596', { classStartIndex: [0] }),
				2: node('attribute1', { isGenericAttribute: true })
			},
			edges: [],
			skillOverrides: { 71: node('attack_damage1') }
		};
		expect(() => convert(tree)).toThrow(
			new ShapeError('the kind of tree.nodes.2, attribute', 'a small passive or a notable')
		);
	});

	it('leaves out an edge from a node to itself, and counts it', () => {
		const converted = convert(
			treeExport({ 1: node('crossbow9'), 2: node('crossbow10') }, [
				{ from: 1, to: 1 },
				{ from: 1, to: 2 }
			])
		);
		expect(converted.tree.links).toEqual([{ from: 'crossbow9', to: 'crossbow10' }]);
		expect(converted.edgeToItselfCount).toBe(1);
	});

	it('names the passives of a condition by their ids, with its ascendancy when it has one', () => {
		const { tree } = convert(
			treeExportOfTheRanger({
				2: node('AscendancyRanger1Notable2', { ascendancyId: 'Ranger1' }),
				3: node('behind_an_ascendancy', {
					unlockConstraint: { nodes: [2], ascendancy: 'Ranger1' }
				}),
				4: node('behind_two_passives', { unlockConstraint: { nodes: [2, 3] } })
			})
		);
		expect(tree.passives.behind_an_ascendancy?.unlockedBy).toEqual({
			ascendancy: 'Ranger1',
			passives: ['AscendancyRanger1Notable2']
		});
		expect(tree.passives.behind_two_passives?.unlockedBy).toEqual({
			passives: ['AscendancyRanger1Notable2', 'behind_an_ascendancy']
		});
	});

	it.each([
		[
			'a node with a name and no id',
			treeExport({ 7: { name: 'Shimmering', x: 0, y: 0 } }),
			new ShapeError('tree.nodes.7.id', 'an id, for a node with a name')
		],
		[
			'two nodes of one id',
			treeExport({ 7: node('projectiles15'), 8: node('projectiles15') }),
			new ShapeError('tree.nodes.8.id', 'an id of its own, not that of node 7')
		],
		[
			'a node without a coordinate',
			treeExport({ 7: { id: 'projectiles15', name: 'Projectile Damage', icon: DAMAGE_ART, x: 4 } }),
			new ShapeError('tree.nodes.7.y', 'a number')
		],
		[
			"a passive whose icon the sheets don't hold",
			treeExport({ 7: node('projectiles15', { icon: 'Art/missing.png' }) }),
			new ShapeError('tree.nodes.7.icon', 'an icon of the sheets, normalActive:Art/missing.png')
		],
		[
			'a passive of an ascendancy without a name',
			treeExportOfTheRanger({ 2: node('AscendancyRanger2Small1', { ascendancyId: 'Ranger2' }) }),
			new ShapeError('tree.nodes.2.ascendancyId', 'the id of an ascendancy with a name')
		],
		[
			"an edge to a key the export doesn't have",
			treeExport({ 7: node('projectiles15') }, [{ from: 7, to: 8 }]),
			new ShapeError('tree.edges[0].to', 'the key of a node')
		],
		[
			'a curve with half its centre',
			treeExport({ 7: node('a'), 8: node('b') }, [{ from: 7, to: 8, orbitX: 3 }]),
			new ShapeError('tree.edges[0].orbitY', 'a number')
		],
		[
			'a condition on a node left out',
			treeExport({
				7: node('projectiles15', { unlockConstraint: { nodes: [8] } }),
				8: node('mastery_bow1', { isMastery: true })
			}),
			new ShapeError('tree.nodes.7.unlockConstraint.nodes[0]', 'the key of a node a build can name')
		]
	])('stops at %s', (_case, tree, error) => {
		expect(() => convert(tree)).toThrow(error);
	});
});

describe('passiveTreeJson', () => {
	it('writes one passive and one link per line, the passives sorted by id', () => {
		const tree: PassiveTree = {
			passives: {
				b: { x: 1.5, y: -2, kind: 'notable', icon: 7, ascendancy: 'Ranger1' },
				a: { x: 0, y: 0, kind: 'small' }
			},
			links: [
				{ from: 'a', to: 'b' },
				{ from: 'b', to: 'a', curveCentre: { x: 3, y: 4 } }
			],
			classes: { Ranger: { start: 'ranger596', ascendancies: ['Ranger1'] } }
		};
		expect(passiveTreeJson(tree)).toBe(
			[
				'{',
				'"passives":{',
				'"a":{"x":0,"y":0,"kind":"small"},',
				'"b":{"x":1.5,"y":-2,"kind":"notable","icon":7,"ascendancy":"Ranger1"}',
				'},',
				'"links":[',
				'{"from":"a","to":"b"},',
				'{"from":"b","to":"a","curveCentre":{"x":3,"y":4}}',
				'],',
				'"classes":{',
				'"Ranger":{"start":"ranger596","ascendancies":["Ranger1"]}',
				'}',
				'}',
				''
			].join('\n')
		);
	});
});
