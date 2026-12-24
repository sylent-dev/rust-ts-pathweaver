import { describe, expect, it } from 'vitest';
import type { PassiveTree } from '#lib/game-data/format.ts';
import { ShapeError } from './json-shape.ts';
import type { PobTurnWays } from './link-turns.ts';
import { convertPassiveTree, passiveTreeJson } from './passive-tree.ts';
import { readTreeExport } from './tree-export.ts';
import {
	DAMAGE_ART,
	DEADEYE_START,
	type EdgeOfATest,
	exportNode,
	treeExportOfTheRanger,
	withEdges
} from './tree-export.test-helper.ts';

/** The index of the icon of {@link DAMAGE_ART} in the sheets at each size, by its key. */
const ICON_INDEX_BY_KEY = new Map([
	[`normalActive:${DAMAGE_ART}`, 0],
	[`notableActive:${DAMAGE_ART}`, 1],
	[`keystoneActive:${DAMAGE_ART}`, 2]
]);

/**
 * The tree of a `data.json` read by the converter, its icons at the indexes of
 * {@link ICON_INDEX_BY_KEY}, its links turned by Path of Building the ways given, none unless the
 * test says more.
 */
function convert(treeExport: unknown, pobTurnWays: PobTurnWays = new Map()) {
	return convertPassiveTree(readTreeExport(treeExport), ICON_INDEX_BY_KEY, pobTurnWays);
}

/** A `data.json` of the nodes and the edges given, without a class. */
function treeExport(nodes: Record<string, unknown>, edges: EdgeOfATest[] = []) {
	return { classes: [], nodes: withEdges(nodes, edges) };
}

/** A `data.json` of the Ranger with more nodes, those of the case of a test. */
function treeExportOfTheRangerWith(moreNodes: Record<string, unknown>) {
	return treeExportOfTheRanger({ moreNodes });
}

describe('convertPassiveTree', () => {
	it('writes each node a build can name as a passive, by its id, at its position to the hundredth', () => {
		const converted = convert(
			treeExport({
				root: { group: 0, out: ['7'] },
				7: exportNode('projectiles15', { x: -1798.3200000001, y: 12.346 }),
				8: exportNode('mastery_bow1', { isMastery: true }),
				9: exportNode('QuestFlagRewardPassiveTattoo2', { icon: '', isFree: true }),
				10: { id: null, name: '', ascendancyId: 'Templar1', x: 5, y: 5 }
			})
		);
		expect(converted).toEqual({
			tree: {
				passives: { projectiles15: { x: -1798.32, y: 12.35, kind: 'small', iconIndex: 0 } },
				links: [],
				classes: {}
			},
			nodesLeftOut: { masteryCount: 1, questRewardCount: 1, withoutIdCount: 2 },
			exportEdgeCount: 1,
			connectionCount: 0,
			edgeToItselfCount: 0,
			shortWayConfirmedByPobCount: 0,
			replacementOfNoNodeCount: 0
		});
	});

	it('gives a passive the kind of its flags, a keystone or a jewel socket before a notable', () => {
		const { tree } = convert(
			treeExportOfTheRangerWith({
				2: exportNode('small1'),
				3: exportNode('attribute1', { isGenericAttribute: true }),
				4: exportNode('notable1', { isNotable: true }),
				5: exportNode('keystone1', { isNotable: true, isKeystone: true }),
				6: exportNode('socket1', { isNotable: true, isJewelSocket: true })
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
			AscendancyRanger1Start: 'ascendancyStart'
		});
	});

	it('finds the icon of a passive at the size of its kind, and none for a kind drawn by its frame alone', () => {
		const { tree } = convert(
			treeExportOfTheRangerWith({
				2: exportNode('small1'),
				3: exportNode('attribute1', { isGenericAttribute: true }),
				4: exportNode('notable1', { isNotable: true }),
				5: exportNode('keystone1', { isKeystone: true }),
				6: exportNode('socket1', { isJewelSocket: true, icon: '' })
			})
		);
		const iconIndexById = Object.fromEntries(
			Object.entries(tree.passives).map(([id, passive]) => [id, passive.iconIndex])
		);
		expect(iconIndexById).toEqual({
			ranger596: undefined,
			small1: 0,
			attribute1: 0,
			notable1: 1,
			keystone1: 2,
			socket1: undefined,
			AscendancyRanger1Start: undefined
		});
	});

	it('names the ascendancy of a passive, and writes its class with its start', () => {
		const { tree } = convert(
			treeExportOfTheRangerWith({
				2: exportNode('AscendancyRanger1Notable1', {
					isNotable: true,
					ascendancyId: 'Ranger1',
					y: 100
				})
			})
		);
		expect(tree.passives.AscendancyRanger1Notable1).toEqual({
			x: 0,
			y: 100,
			kind: 'notable',
			iconIndex: 1,
			ascendancy: 'Ranger1'
		});
		expect(tree.classes).toEqual({
			Ranger: { start: 'ranger596', ascendancies: { Ranger1: {} } }
		});
	});

	it("marks a passive whose links the game doesn't draw, and no other", () => {
		const { tree } = convert(
			treeExport({
				7: exportNode('masterwork1', { hideConnection: true }),
				8: exportNode('masterwork2', { hideConnection: false }),
				9: exportNode('masterwork3')
			})
		);
		expect(tree.passives).toEqual({
			masterwork1: { x: 0, y: 0, kind: 'small', iconIndex: 0, hidesItsLinks: true },
			masterwork2: { x: 0, y: 0, kind: 'small', iconIndex: 0 },
			masterwork3: { x: 0, y: 0, kind: 'small', iconIndex: 0 }
		});
	});

	it('marks a passive that costs no point, free or an option of a choice, and no other', () => {
		const { tree } = convert(
			treeExport({
				7: exportNode('masterwork', { isNotable: true, isFree: true }),
				8: exportNode('far_shot', { isMultipleChoiceOption: true }),
				9: exportNode('proximity', { isNotable: true, isMultipleChoice: true }),
				10: exportNode('point_blank', { isMultipleChoiceOption: false, isFree: false })
			})
		);
		expect(tree.passives).toEqual({
			masterwork: { x: 0, y: 0, kind: 'notable', iconIndex: 1, costsNoPoint: true },
			far_shot: { x: 0, y: 0, kind: 'small', iconIndex: 0, costsNoPoint: true },
			// The notable the choice is made on costs its point.
			proximity: { x: 0, y: 0, kind: 'notable', iconIndex: 1 },
			point_blank: { x: 0, y: 0, kind: 'small', iconIndex: 0 }
		});
	});

	it('links two passives by their ids, sorted by their characters, with the centre of a curved link', () => {
		const converted = convert(
			treeExport(
				{
					root: {},
					1: exportNode('a9'),
					2: exportNode('B'),
					3: exportNode('_c'),
					4: exportNode('a10'),
					5: exportNode('mastery', { isMastery: true })
				},
				[
					{ from: 'root', to: 1 },
					{ from: 1, to: 3 },
					{ from: 1, to: 2, connection: { orbit: 3, orbitX: 10.126, orbitY: -4 } },
					{ from: 4, to: 2, connection: { orbit: 0 } },
					{ from: 2, to: 3 },
					{ from: 5, to: 3 }
				]
			)
		);
		// A capital before the underscore, before the small letters, and `a10` before `a9`: the
		// order of a language would write `_c` first and `B` last.
		expect(converted.tree.links).toEqual([
			{ from: 'B', to: '_c' },
			{ from: 'a10', to: 'B' },
			{ from: 'a9', to: 'B', curveCentre: { x: 10.13, y: -4 } },
			{ from: 'a9', to: '_c' }
		]);
		// Every edge of the export counted, those to the root and to a mastery too.
		expect([converted.exportEdgeCount, converted.connectionCount]).toEqual([6, 2]);
	});

	it('writes the way of a link along half a circle, and counts the others Path of Building turns the same way', () => {
		const converted = convert(
			treeExport(
				{
					1: exportNode('right', { x: 10, y: 0 }),
					2: exportNode('left', { x: -10, y: 0 }),
					3: exportNode('below', { x: 0, y: 10 }),
					4: exportNode('above', { x: 0, y: -10 })
				},
				[
					{ from: 1, to: 2, connection: { orbitX: 0, orbitY: 0 } },
					{ from: 1, to: 3, connection: { orbitX: 0, orbitY: 0 } },
					{ from: 1, to: 4, connection: { orbitX: 0, orbitY: 0 } },
					{ from: 3, to: 4 }
				]
			),
			new Map([
				['1>2', 'anticlockwise'],
				['1>3', 'clockwise'],
				['3>4', 'clockwise']
			])
		);
		expect(converted.tree.links).toEqual([
			{ from: 'below', to: 'above' },
			{ from: 'right', to: 'above', curveCentre: { x: 0, y: 0 } },
			{ from: 'right', to: 'below', curveCentre: { x: 0, y: 0 } },
			{ from: 'right', to: 'left', curveCentre: { x: 0, y: 0 }, halfTurn: 'anticlockwise' }
		]);
		expect(converted.shortWayConfirmedByPobCount).toBe(1);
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
			nodes: withEdges({
				1: exportNode('ranger596', { classStartIndex: [1] }),
				2: exportNode('projectiles15'),
				3: exportNode('projectiles16', { isNotable: true }),
				9: DEADEYE_START
			}),
			skillOverrides: {
				71: exportNode('attack_damage1', { isNotable: true }),
				72: exportNode('attack_damage2')
			}
		});
		expect(converted.tree.classes).toEqual({
			Ranger: {
				start: 'ranger596',
				ascendancies: { Ranger1: {} },
				replacements: {
					projectiles15: { id: 'attack_damage1', kind: 'notable', iconIndex: 1 },
					projectiles16: { id: 'attack_damage2', kind: 'small', iconIndex: 0 }
				}
			}
		});
		expect(converted.replacementOfNoNodeCount).toBe(1);
	});

	it('writes an ascendancy without a passive of its own with the ascendancy whose passives it has', () => {
		const { tree } = convert({
			classes: [
				{
					name: 'Ranger',
					ascendancies: [
						{ id: 'Ranger1', name: 'Deadeye', overridePairs: [] },
						{ id: 'Ranger1b', name: 'Other Deadeye', overridePairs: { 2: 71 } }
					]
				}
			],
			nodes: withEdges({
				1: exportNode('ranger596', { classStartIndex: [0] }),
				2: exportNode('AscendancyRanger1Notable1', {
					isNotable: true,
					ascendancyId: 'Ranger1',
					y: 100
				}),
				9: DEADEYE_START
			}),
			skillOverrides: { 71: exportNode('AscendancyAltRanger1Notable1', { isNotable: true }) }
		});
		expect(tree.classes).toEqual({
			Ranger: {
				start: 'ranger596',
				ascendancies: {
					Ranger1: {},
					Ranger1b: {
						passivesOf: 'Ranger1',
						replacements: {
							AscendancyRanger1Notable1: {
								id: 'AscendancyAltRanger1Notable1',
								kind: 'notable',
								iconIndex: 1
							}
						}
					}
				}
			}
		});
		expect(Object.values(tree.passives).map((passive) => passive.ascendancy)).toEqual([
			undefined,
			'Ranger1',
			'Ranger1'
		]);
	});

	it.each([
		[
			'replaced',
			{ 2: exportNode('attribute1', { isGenericAttribute: true }) },
			{ 71: exportNode('attack_damage1') },
			new ShapeError('the kind of tree.nodes.2, attribute', 'a small passive or a notable')
		],
		[
			'that replaces',
			{ 2: exportNode('projectiles15') },
			{ 71: exportNode('resolute1', { isKeystone: true }) },
			new ShapeError('the kind of tree.skillOverrides.71, keystone', 'a small passive or a notable')
		]
	])(
		'stops at a passive %s of a kind with a rule of its own',
		(_side, nodes, skillOverrides, error) => {
			const tree = treeExportOfTheRanger({
				classFields: { overridePairs: { 2: 71 } },
				moreNodes: nodes,
				skillOverrides
			});
			expect(() => convert(tree)).toThrow(error);
		}
	);

	it('leaves out an edge from a node to itself, and counts it', () => {
		const converted = convert(
			treeExport({ 1: exportNode('crossbow9'), 2: exportNode('crossbow10') }, [
				{ from: 1, to: 1 },
				{ from: 1, to: 2 }
			])
		);
		expect(converted.tree.links).toEqual([{ from: 'crossbow9', to: 'crossbow10' }]);
		expect(converted.edgeToItselfCount).toBe(1);
	});

	it('names the passives of a condition by their ids, with its ascendancy when it has one', () => {
		const { tree } = convert(
			treeExportOfTheRangerWith({
				2: exportNode('AscendancyRanger1Notable2', { ascendancyId: 'Ranger1', y: 100 }),
				3: exportNode('behind_an_ascendancy', {
					unlockConstraint: { nodes: [2], ascendancy: 'Ranger1' }
				}),
				4: exportNode('behind_two_passives', { unlockConstraint: { nodes: [2, 3] } })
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

	it('names the passive of variants in place of one of its effects in a condition', () => {
		const { tree } = convert(
			treeExportOfTheRangerWith({
				2: exportNode('AscendancyRanger1LessonsInWar', {
					ascendancyId: 'Ranger1',
					isMultipleChoiceVariant: true,
					variantEffects: [{ effect: 19007 }, { effect: 19993 }],
					y: 100
				}),
				3: exportNode('AscendancyRanger1HeatMirage', {
					ascendancyId: 'Ranger1',
					y: 200,
					unlockConstraint: { nodes: [19993] }
				})
			})
		);
		expect(tree.passives.AscendancyRanger1HeatMirage?.unlockedBy).toEqual({
			passives: ['AscendancyRanger1LessonsInWar']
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
			treeExport({ 7: exportNode('projectiles15'), 8: exportNode('projectiles15') }),
			new ShapeError('tree.nodes.8.id', 'an id of its own, not that of node 7')
		],
		[
			'a node without a coordinate',
			treeExport({ 7: { id: 'projectiles15', name: 'Projectile Damage', icon: DAMAGE_ART, x: 4 } }),
			new ShapeError('tree.nodes.7.y', 'a number')
		],
		[
			"a passive whose icon the sheets don't hold",
			treeExport({ 7: exportNode('projectiles15', { icon: 'Art/missing.png' }) }),
			new ShapeError('tree.nodes.7.icon', 'an icon of the sheets, normalActive:Art/missing.png')
		],
		[
			'a passive of an ascendancy without a name',
			treeExportOfTheRangerWith({
				2: exportNode('AscendancyRanger2Small1', { ascendancyId: 'Ranger2' })
			}),
			new ShapeError('tree.nodes.2.ascendancyId', 'the id of an ascendancy with a name')
		],
		[
			'a condition on an ascendancy without a name',
			treeExportOfTheRangerWith({
				2: exportNode('a'),
				3: exportNode('b', { unlockConstraint: { nodes: [2], ascendancy: 'Ranger2' } })
			}),
			new ShapeError(
				'tree.nodes.3.unlockConstraint.ascendancy',
				'the id of an ascendancy with a name'
			)
		],
		[
			'a second edge between two nodes, the other way',
			treeExport({ 7: exportNode('b'), 8: exportNode('a') }, [
				{ from: 7, to: 8 },
				{ from: 8, to: 7 }
			]),
			new ShapeError('tree.nodes.8.out[0]', 'the only edge between a and b')
		],
		[
			"an edge to a key the export doesn't have",
			treeExport({ 7: exportNode('projectiles15') }, [{ from: 7, to: 8 }]),
			new ShapeError('tree.nodes.7.out[0]', 'the key of a node')
		],
		[
			'a curve with half its centre',
			treeExport({ 7: exportNode('a'), 8: exportNode('b') }, [
				{ from: 7, to: 8, connection: { orbitX: 3 } }
			]),
			new ShapeError('tree.nodes.7.connections[0].orbitY', 'a number')
		],
		[
			'two passives of one ascendancy drawn over each other',
			treeExportOfTheRangerWith({
				2: exportNode('AscendancyRanger1Notable1', { ascendancyId: 'Ranger1', x: 300 }),
				3: exportNode('AscendancyRanger1Notable2', { ascendancyId: 'Ranger1', x: 300.5 })
			}),
			new ShapeError(
				'the passives AscendancyRanger1Notable1 and AscendancyRanger1Notable2 of Ranger1',
				'passives 80 units apart at least, not 0.5'
			)
		],
		[
			'a curve with an orbit and without its centre',
			treeExport({ 7: exportNode('a'), 8: exportNode('b') }, [
				{ from: 7, to: 8, connection: { orbit: 3 } }
			]),
			new ShapeError(
				'tree.nodes.7.connections[0].orbitX',
				'a number, for a connection with an orbit'
			)
		],
		[
			'an effect of a passive of variants at the key of a node',
			treeExport({
				7: exportNode('a', { variantEffects: [{ effect: 8 }] }),
				8: exportNode('b')
			}),
			new ShapeError('tree.nodes.7.variantEffects[0].effect', 'the key of no node, not 8')
		],
		[
			'an effect two passives of variants name',
			treeExport({
				7: exportNode('a', { variantEffects: [{ effect: 19007 }] }),
				8: exportNode('b', { variantEffects: [{ effect: 19993 }, { effect: 19007 }] })
			}),
			new ShapeError(
				'tree.nodes.8.variantEffects[1].effect',
				'an effect of no other passive, not 19007'
			)
		],
		[
			'a condition on a key neither a node nor an effect of a variant',
			treeExport({
				7: exportNode('a', { variantEffects: [{ effect: 19007 }] }),
				8: exportNode('b', { unlockConstraint: { nodes: [19993] } })
			}),
			new ShapeError('tree.nodes.8.unlockConstraint.nodes[0]', 'the key of a node a build can name')
		],
		[
			'a condition on a node left out',
			treeExport({
				7: exportNode('projectiles15', { unlockConstraint: { nodes: [8] } }),
				8: exportNode('mastery_bow1', { isMastery: true })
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
				b: { x: 1.5, y: -2, kind: 'notable', iconIndex: 7, ascendancy: 'Ranger1' },
				a: { x: 0, y: 0, kind: 'small' }
			},
			links: [
				{ from: 'a', to: 'b' },
				{ from: 'b', to: 'a', curveCentre: { x: 3, y: 4 } },
				{ from: 'a', to: 'c', curveCentre: { x: 0, y: 5 }, halfTurn: 'clockwise' }
			],
			classes: { Ranger: { start: 'ranger596', ascendancies: { Ranger1: {} } } }
		};
		expect(passiveTreeJson(tree)).toBe(
			[
				'{',
				'"passives":{',
				'"a":{"x":0,"y":0,"kind":"small"},',
				'"b":{"x":1.5,"y":-2,"kind":"notable","iconIndex":7,"ascendancy":"Ranger1"}',
				'},',
				'"links":[',
				'{"from":"a","to":"b"},',
				'{"from":"b","to":"a","curveCentre":{"x":3,"y":4}},',
				'{"from":"a","to":"c","curveCentre":{"x":0,"y":5},"halfTurn":"clockwise"}',
				'],',
				'"classes":{',
				'"Ranger":{"start":"ranger596","ascendancies":{"Ranger1":{}}}',
				'}',
				'}',
				''
			].join('\n')
		);
	});
});
