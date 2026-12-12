// The passive tree of the game data, from the tree export of Grinding Gear Games
// (docs/game-data.md): `data.json` lists the nodes of the tree by a key of their own, a number,
// each with its edges to other keys (`tree-edges.ts`), and the classes with their ascendancies.
// The build files name a passive by its id (`projectiles15`), so the tree of the website is
// written by ids.

import type {
	PassiveCondition,
	PassiveTree,
	ReplaceableKind,
	Replacements,
	TreeAscendancy,
	TreeClass,
	TreeLink,
	TreePassive,
	TreePosition
} from '#lib/game-data/format.ts';
import {
	arrayAt,
	numberAt,
	objectAt,
	optionalBooleanAt,
	optionalStringAt,
	ShapeError
} from './json-shape.ts';
import { curveWayOf, type PobTurnWays } from './link-turns.ts';
import { iconIndexOf, iconIndexOfReplacement } from './passive-sheets.ts';
import { checkNoPassivesStacked, STACKED_PASSIVE_IDS } from './stacked-passives.ts';
import { tableJson } from './table-json.ts';
import type { ExportClass, Replacement } from './tree-classes.ts';
import { type ExportEdge, exportEdges } from './tree-edges.ts';
import type { CheckedTreeExport } from './tree-export.ts';
import {
	type ExportEntry,
	type ExportNodes,
	kindOf,
	nodeKeyAt,
	type NodesLeftOut,
	type PassiveNode
} from './tree-nodes.ts';

/** The passive tree of the export, and what it leaves out of it. */
export interface ConvertedPassiveTree {
	tree: PassiveTree;
	nodesLeftOut: NodesLeftOut;
	/** The edges of the export (`tree-edges.ts`). */
	exportEdgeCount: number;
	/** The edges of the export with a connection, curved or not. */
	connectionCount: number;
	/** The edges from a node to itself (`crossbow9` at 0.5.5), which link nothing. */
	edgeToItselfCount: number;
	/**
	 * The curved links that take the short way round their centre and that Path of Building
	 * turns the same way: what tells that its sign is read right (`link-turns.ts`).
	 */
	shortWayConfirmedByPobCount: number;
	/** The passives in place of a node the export doesn't have (`ClassesOfTheExport`). */
	replacementOfNoNodeCount: number;
}

/**
 * A coordinate of the export to the hundredth of a unit, as most are written: a few carry the
 * noise of their computation (`-1798.3200000001`).
 */
export function toHundredths(coordinate: number): number {
	return Math.round(coordinate * 100) / 100;
}

/** What writing the passive of a node needs beside the node. */
interface PassiveSources {
	/** The nodes a build can name, by their key, for those a condition names. */
	passiveNodes: ReadonlyMap<string, PassiveNode>;
	/** The passive of variants of each effect a condition may name in its place. */
	variantKeyByEffectKey: ReadonlyMap<string, string>;
	/** The ids of the ascendancies a build can have. */
	ascendancyIds: ReadonlySet<string>;
	/** The index of each icon of the sheets by its key (`convertPassiveSheets`). */
	iconIndexByKey: ReadonlyMap<string, number>;
}

/**
 * The id of an ascendancy a node names, for itself or in its condition, or `undefined` when it
 * names none. It is one a build can have, with a name: a passive of an ascendancy to come would
 * be drawn for no build, and a condition on one would hide its passives from every build, which
 * stops the script.
 */
function ascendancyIdAt(
	value: unknown,
	place: string,
	ascendancyIds: ReadonlySet<string>
): string | undefined {
	const ascendancyId = optionalStringAt(value, place);
	if (ascendancyId !== undefined && !ascendancyIds.has(ascendancyId)) {
		throw new ShapeError(place, 'the id of an ascendancy with a name');
	}
	return ascendancyId;
}

/**
 * The condition of a node (`unlockConstraint`: the keys of the nodes to take first, and the
 * ascendancy of the build when it must be one), by the ids of its passives. A key of an effect of
 * a passive of variants is written as that passive, which the tree reads as a plain passive: the
 * twelve passives of the Master at Arms behind an effect of « Lessons in War » at 1.0.0.
 */
function conditionAt(
	value: unknown,
	place: string,
	{ passiveNodes, variantKeyByEffectKey, ascendancyIds }: PassiveSources
): PassiveCondition {
	const constraint = objectAt(value, place);
	const condition: PassiveCondition = { passives: [] };
	const ascendancy = ascendancyIdAt(constraint.ascendancy, `${place}.ascendancy`, ascendancyIds);
	if (ascendancy !== undefined) {
		condition.ascendancy = ascendancy;
	}
	arrayAt(constraint.nodes, `${place}.nodes`).forEach((nodeKey, index) => {
		const keyPlace = `${place}.nodes[${index}]`;
		const requiredKey = nodeKeyAt(nodeKey, keyPlace);
		const requiredNode = passiveNodes.get(variantKeyByEffectKey.get(requiredKey) ?? requiredKey);
		if (requiredNode === undefined) {
			throw new ShapeError(keyPlace, 'the key of a node a build can name');
		}
		condition.passives.push(requiredNode.id);
	});
	return condition;
}

/** The position of a node in the export, to the hundredth. */
function positionOf({ entry, place }: PassiveNode): TreePosition {
	return {
		x: toHundredths(numberAt(entry.x, `${place}.x`)),
		y: toHundredths(numberAt(entry.y, `${place}.y`))
	};
}

/** The passive of a node, at the position of the export. */
function passiveOf(node: PassiveNode, sources: PassiveSources): TreePassive {
	const { entry, place } = node;
	const kind = kindOf(node);
	const passive: TreePassive = { ...positionOf(node), kind };
	const iconIndex = iconIndexOf(node, kind, sources.iconIndexByKey);
	if (iconIndex !== undefined) {
		passive.iconIndex = iconIndex;
	}
	const ascendancy = ascendancyIdAt(
		entry.ascendancyId,
		`${place}.ascendancyId`,
		sources.ascendancyIds
	);
	if (ascendancy !== undefined) {
		passive.ascendancy = ascendancy;
	}
	if (entry.unlockConstraint !== undefined) {
		passive.unlockedBy = conditionAt(entry.unlockConstraint, `${place}.unlockConstraint`, sources);
	}
	if (optionalBooleanAt(entry.hideConnection, `${place}.hideConnection`)) {
		passive.hidesItsLinks = true;
	}
	const isFree = optionalBooleanAt(entry.isFree, `${place}.isFree`);
	const isOptionOfAChoice = optionalBooleanAt(
		entry.isMultipleChoiceOption,
		`${place}.isMultipleChoiceOption`
	);
	if (isFree || isOptionOfAChoice) {
		passive.costsNoPoint = true;
	}
	return passive;
}

/**
 * The centre of the curve of an edge (`orbitX` and `orbitY` of its connection, written together),
 * or `undefined` for a straight edge, with or without a connection. A connection with an orbit
 * (`orbit`, 0 or missing for a straight edge) and without a centre stops the script: it would be
 * drawn straight.
 */
function curveCentreAt({ connection }: ExportEdge): TreePosition | undefined {
	if (connection === undefined) {
		return undefined;
	}
	const { entry, place } = connection;
	if (entry.orbitX === undefined && entry.orbitY === undefined) {
		if (entry.orbit !== undefined && numberAt(entry.orbit, `${place}.orbit`) !== 0) {
			throw new ShapeError(`${place}.orbitX`, 'a number, for a connection with an orbit');
		}
		return undefined;
	}
	return {
		x: toHundredths(numberAt(entry.orbitX, `${place}.orbitX`)),
		y: toHundredths(numberAt(entry.orbitY, `${place}.orbitY`))
	};
}

/**
 * The node at an end of an edge, or `undefined` for a node left out (the root, a mastery, a place
 * of an ascendancy to come); a key the export doesn't have stops the script.
 */
function passiveNodeAt(
	nodeKey: string,
	place: string,
	{ nodes, passiveNodes }: ExportNodes
): PassiveNode | undefined {
	if (!Object.hasOwn(nodes, nodeKey)) {
		throw new ShapeError(place, 'the key of a node');
	}
	return passiveNodes.get(nodeKey);
}

/** What a curved edge writes in its link, and whether Path of Building turns it the same way. */
interface EdgeCurve {
	/** Its centre and, along half a circle, its way (`link-turns.ts`). */
	linkFields: Pick<TreeLink, 'curveCentre' | 'halfTurn'>;
	/** Whether it takes the short way round its centre and Path of Building turns it that way. */
	isShortWayConfirmedByPob: boolean;
}

/** The curve of an edge between two nodes a build can name, or `undefined` for a straight edge. */
function curveOfEdge(
	edge: ExportEdge,
	ends: { from: PassiveNode; to: PassiveNode },
	pobTurnWays: PobTurnWays
): EdgeCurve | undefined {
	const curveCentre = curveCentreAt(edge);
	if (curveCentre === undefined) {
		return undefined;
	}
	const curveWay = curveWayOf(
		{
			fromKey: ends.from.key,
			toKey: ends.to.key,
			from: positionOf(ends.from),
			to: positionOf(ends.to),
			centre: curveCentre
		},
		pobTurnWays
	);
	return curveWay.kind === 'halfTurn'
		? { linkFields: { curveCentre, halfTurn: curveWay.halfTurn }, isShortWayConfirmedByPob: false }
		: { linkFields: { curveCentre }, isShortWayConfirmedByPob: curveWay.isConfirmedByPob };
}

/** The order of two ids, that of their characters, the same on every computer. */
function compareIds(id: string, otherId: string): number {
	if (id === otherId) {
		return 0;
	}
	return id < otherId ? -1 : 1;
}

/** The links of the tree, and the counts of the report of the script. */
interface ConvertedLinks {
	links: TreeLink[];
	edgeToItselfCount: number;
	shortWayConfirmedByPobCount: number;
}

/**
 * The links between two passives, sorted by their ids so that the diff of a new version shows
 * those that changed, a curved one with its centre, and with its way along half a circle
 * (`link-turns.ts`). An edge to a node left out is left out with it, and so is an edge from a
 * node to itself, counted. A second edge between two nodes, in either direction, stops the
 * script: the graph would count a neighbour twice.
 */
function linksBetween(
	edges: readonly ExportEdge[],
	exportNodes: ExportNodes,
	pobTurnWays: PobTurnWays
): ConvertedLinks {
	const links: TreeLink[] = [];
	const linkedPairs = new Set<string>();
	let edgeToItselfCount = 0;
	let shortWayConfirmedByPobCount = 0;
	for (const edge of edges) {
		const from = passiveNodeAt(edge.fromKey, edge.place, exportNodes);
		const to = passiveNodeAt(edge.toKey, edge.place, exportNodes);
		if (from === undefined || to === undefined) {
			continue;
		}
		if (from === to) {
			edgeToItselfCount += 1;
			continue;
		}
		const pair = [from.id, to.id].sort().join(' and ');
		if (linkedPairs.has(pair)) {
			throw new ShapeError(edge.place, `the only edge between ${pair}`);
		}
		linkedPairs.add(pair);
		const curve = curveOfEdge(edge, { from, to }, pobTurnWays);
		if (curve?.isShortWayConfirmedByPob) {
			shortWayConfirmedByPobCount += 1;
		}
		links.push({ from: from.id, to: to.id, ...curve?.linkFields });
	}
	links.sort(
		(link, otherLink) => compareIds(link.from, otherLink.from) || compareIds(link.to, otherLink.to)
	);
	return { links, edgeToItselfCount, shortWayConfirmedByPobCount };
}

/**
 * The kind of a passive replaced, or that replaces, a small passive or a notable: a kind with a
 * rule of its own (an attribute the player chooses, a jewel socket, a start) replaced or
 * replacing would need that rule decided, and stops the script.
 */
function replaceableKindOf(node: ExportEntry): ReplaceableKind {
	const kind = kindOf(node);
	if (kind !== 'small' && kind !== 'notable') {
		throw new ShapeError(`the kind of ${node.place}, ${kind}`, 'a small passive or a notable');
	}
	return kind;
}

/**
 * The replacements of a class or of an ascendancy as the tree writes them, by the id of the
 * passive replaced, or `undefined` when it has none.
 */
function replacementsOf(
	replacements: readonly Replacement[],
	iconIndexByKey: ReadonlyMap<string, number>
): Replacements | undefined {
	if (replacements.length === 0) {
		return undefined;
	}
	const byReplacedId: Replacements = {};
	for (const { replaced, replacement } of replacements) {
		// The kind of the passive replaced is written with that passive: here it is only checked.
		replaceableKindOf(replaced);
		const kind = replaceableKindOf(replacement);
		byReplacedId[replaced.id] = {
			id: replacement.id,
			kind,
			iconIndex: iconIndexOfReplacement(replacement, kind, iconIndexByKey)
		};
	}
	return byReplacedId;
}

/** A class as the tree writes it, with its ascendancies by their id. */
function treeClassOf(
	exportClass: ExportClass,
	iconIndexByKey: ReadonlyMap<string, number>
): TreeClass {
	const treeClass: TreeClass = { start: exportClass.startId, ascendancies: {} };
	for (const ascendancy of exportClass.ascendancies) {
		const treeAscendancy: TreeAscendancy = {};
		if (ascendancy.passivesOf !== undefined) {
			treeAscendancy.passivesOf = ascendancy.passivesOf;
		}
		const replacements = replacementsOf(ascendancy.replacements, iconIndexByKey);
		if (replacements !== undefined) {
			treeAscendancy.replacements = replacements;
		}
		treeClass.ascendancies[ascendancy.id] = treeAscendancy;
	}
	const replacements = replacementsOf(exportClass.replacements, iconIndexByKey);
	if (replacements !== undefined) {
		treeClass.replacements = replacements;
	}
	return treeClass;
}

/**
 * The passive tree of the tree export: every node a build can name but the masteries (`specs.md`,
 * Passive tree), at its position in the export, with the index of its icon in the sheets
 * (`convertPassiveSheets`), the links between them, those along half a circle turned the way of
 * Path of Building (`readPobTurnWays`), and the classes a build can be of.
 */
export function convertPassiveTree(
	{
		exportNodes,
		nodesLeftOut,
		classes: exportClasses,
		replacementOfNoNodeCount
	}: CheckedTreeExport,
	iconIndexByKey: ReadonlyMap<string, number>,
	pobTurnWays: PobTurnWays
): ConvertedPassiveTree {
	const classes: Record<string, TreeClass> = {};
	for (const exportClass of exportClasses) {
		classes[exportClass.name] = treeClassOf(exportClass, iconIndexByKey);
	}
	const { passiveNodes } = exportNodes;
	const sources: PassiveSources = {
		passiveNodes,
		variantKeyByEffectKey: exportNodes.variantKeyByEffectKey,
		ascendancyIds: new Set(
			exportClasses.flatMap((exportClass) =>
				exportClass.ascendancies.map((ascendancy) => ascendancy.id)
			)
		),
		iconIndexByKey
	};
	const passives: Record<string, TreePassive> = {};
	for (const node of passiveNodes.values()) {
		passives[node.id] = passiveOf(node, sources);
	}
	checkNoPassivesStacked(passives, STACKED_PASSIVE_IDS);
	const edges = exportEdges(exportNodes.nodes);
	const { links, edgeToItselfCount, shortWayConfirmedByPobCount } = linksBetween(
		edges,
		exportNodes,
		pobTurnWays
	);
	return {
		tree: { passives, links, classes },
		nodesLeftOut,
		exportEdgeCount: edges.length,
		connectionCount: edges.filter((edge) => edge.connection !== undefined).length,
		edgeToItselfCount,
		shortWayConfirmedByPobCount,
		replacementOfNoNodeCount
	};
}

/**
 * The tree as the JSON of `tree.json`: one passive and one link per line, the passives sorted by
 * id, so that the diff of a new version shows what changed.
 */
export function passiveTreeJson(tree: PassiveTree): string {
	const linkLines = tree.links.map((link) => JSON.stringify(link)).join(',\n');
	return (
		`{\n"passives":${tableJson(tree.passives).trimEnd()},\n` +
		`"links":[\n${linkLines}\n],\n` +
		`"classes":${tableJson(tree.classes).trimEnd()}\n}\n`
	);
}
