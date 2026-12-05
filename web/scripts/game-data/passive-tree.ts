// The passive tree of the game data, from the tree export of Grinding Gear Games
// (docs/game-data.md): `data.json` lists the nodes of the tree by a key of their own, a number,
// the edges between two of those keys, and the classes with their ascendancies. The build files
// name a passive by its id (`projectiles15`), so the tree of the website is written by ids.

import type {
	PassiveCondition,
	PassiveKind,
	PassiveTree,
	TreeLink,
	TreePassive
} from '#lib/game-data/format.ts';
import { convertAscendancies } from './ascendancies.ts';
import {
	arrayAt,
	type JsonObject,
	numberAt,
	objectAt,
	optionalBooleanAt,
	optionalStringAt,
	ShapeError,
	stringAt
} from './json-shape.ts';
import { tableJson } from './table-json.ts';

/** A node of the export a build can name: its id, its entry and the place of that entry. */
interface PassiveNode {
	id: string;
	entry: JsonObject;
	place: string;
}

/** The nodes of the export the tree leaves out, counted for the report of the script. */
export interface NodesLeftOut {
	/** The masteries, the art at the centre of a group, never taken nor linked to a passive taken. */
	masteryCount: number;
	/** The nodes no build can name: the root, and the places of the ascendancies to come. */
	withoutIdCount: number;
}

/** The passive tree of the export, and what it leaves out of it. */
export interface ConvertedPassiveTree {
	tree: PassiveTree;
	nodesLeftOut: NodesLeftOut;
	/** The edges from a node to itself (`crossbow9` at 0.5.5), which link nothing. */
	edgeToItselfCount: number;
}

/**
 * The kind a flag of a node gives its passive, the first that holds: a keystone or a jewel socket
 * may be flagged a notable too.
 */
const KIND_BY_FLAG: readonly (readonly [string, PassiveKind])[] = [
	['isAscendancyStart', 'ascendancyStart'],
	['isKeystone', 'keystone'],
	['isJewelSocket', 'jewelSocket'],
	['isNotable', 'notable'],
	['isGenericAttribute', 'attribute']
];

/**
 * A coordinate of the export to the hundredth of a unit, as most are written: a few carry the
 * noise of their computation (`-1798.3200000001`).
 */
export function toHundredths(coordinate: number): number {
	return Math.round(coordinate * 100) / 100;
}

/** The key of a node as an edge or a condition writes it, a number or `root`, as a string. */
function nodeKeyAt(value: unknown, place: string): string {
	if (typeof value === 'number') {
		return String(value);
	}
	return stringAt(value, place);
}

/** The nodes of the export: all of them by their key, and those a build can name. */
interface ExportNodes {
	nodes: JsonObject;
	passiveNodes: ReadonlyMap<string, PassiveNode>;
}

/**
 * The nodes of the export a build can name, by their key, and the count of the others. A node
 * without an id has no name either: one with a name would be a passive of the game no build file
 * could take, which stops the script.
 */
function readPassiveNodes(nodes: JsonObject): {
	passiveNodes: Map<string, PassiveNode>;
	nodesLeftOut: NodesLeftOut;
} {
	const passiveNodes = new Map<string, PassiveNode>();
	const nodesLeftOut: NodesLeftOut = { masteryCount: 0, withoutIdCount: 0 };
	const nodeKeyById = new Map<string, string>();
	for (const [nodeKey, nodeEntry] of Object.entries(nodes)) {
		const place = `tree.nodes.${nodeKey}`;
		const entry = objectAt(nodeEntry, place);
		const id = optionalStringAt(entry.id, `${place}.id`);
		if (id === undefined) {
			if ((optionalStringAt(entry.name, `${place}.name`) ?? '') !== '') {
				throw new ShapeError(`${place}.id`, 'an id, for a node with a name');
			}
			nodesLeftOut.withoutIdCount += 1;
		} else if (optionalBooleanAt(entry.isMastery, `${place}.isMastery`)) {
			nodesLeftOut.masteryCount += 1;
		} else if (nodeKeyById.has(id)) {
			throw new ShapeError(
				`${place}.id`,
				`an id of its own, not that of node ${nodeKeyById.get(id)}`
			);
		} else {
			nodeKeyById.set(id, nodeKey);
			passiveNodes.set(nodeKey, { id, entry, place });
		}
	}
	return { passiveNodes, nodesLeftOut };
}

/** What the passive of a node is, from its flags; a small passive when it has none. */
function kindOf({ entry, place }: PassiveNode): PassiveKind {
	if (entry.classStartIndex !== undefined) {
		return 'classStart';
	}
	const flagAndKind = KIND_BY_FLAG.find(([flag]) =>
		optionalBooleanAt(entry[flag], `${place}.${flag}`)
	);
	return flagAndKind === undefined ? 'small' : flagAndKind[1];
}

/**
 * The condition of a node (`unlockConstraint`: the keys of the nodes to take first, and the
 * ascendancy of the build when it must be one), by the ids of its passives.
 */
function conditionAt(
	value: unknown,
	place: string,
	passiveNodes: ReadonlyMap<string, PassiveNode>
): PassiveCondition {
	const constraint = objectAt(value, place);
	const condition: PassiveCondition = { passives: [] };
	const ascendancy = optionalStringAt(constraint.ascendancy, `${place}.ascendancy`);
	if (ascendancy !== undefined) {
		condition.ascendancy = ascendancy;
	}
	arrayAt(constraint.nodes, `${place}.nodes`).forEach((nodeKey, index) => {
		const keyPlace = `${place}.nodes[${index}]`;
		const requiredNode = passiveNodes.get(nodeKeyAt(nodeKey, keyPlace));
		if (requiredNode === undefined) {
			throw new ShapeError(keyPlace, 'the key of a node a build can name');
		}
		condition.passives.push(requiredNode.id);
	});
	return condition;
}

/**
 * The passive of a node. The ascendancy of a passive is one a build can have, with a name: the
 * passives of an ascendancy to come would be drawn for no build, which stops the script.
 */
function passiveOf(
	node: PassiveNode,
	passiveNodes: ReadonlyMap<string, PassiveNode>,
	classStartByAscendancy: Readonly<Record<string, string>>
): TreePassive {
	const { entry, place } = node;
	const passive: TreePassive = {
		x: toHundredths(numberAt(entry.x, `${place}.x`)),
		y: toHundredths(numberAt(entry.y, `${place}.y`)),
		kind: kindOf(node)
	};
	const ascendancy = optionalStringAt(entry.ascendancyId, `${place}.ascendancyId`);
	if (ascendancy !== undefined) {
		if (!Object.hasOwn(classStartByAscendancy, ascendancy)) {
			throw new ShapeError(`${place}.ascendancyId`, 'the id of an ascendancy with a name');
		}
		passive.ascendancy = ascendancy;
	}
	if (entry.unlockConstraint !== undefined) {
		passive.unlockedBy = conditionAt(
			entry.unlockConstraint,
			`${place}.unlockConstraint`,
			passiveNodes
		);
	}
	return passive;
}

/**
 * The centre of the curve of an edge (`orbitX` and `orbitY`, written together), or `undefined`
 * for a straight edge.
 */
function curveCentreAt(edge: JsonObject, place: string): TreeLink['curveCentre'] {
	if (edge.orbitX === undefined && edge.orbitY === undefined) {
		return undefined;
	}
	return {
		x: toHundredths(numberAt(edge.orbitX, `${place}.orbitX`)),
		y: toHundredths(numberAt(edge.orbitY, `${place}.orbitY`))
	};
}

/**
 * The node at an end of an edge, or `undefined` for a node left out (the root, a mastery, a place
 * of an ascendancy to come); a key the export doesn't have stops the script.
 */
function passiveNodeAt(
	nodeKeyValue: unknown,
	place: string,
	{ nodes, passiveNodes }: ExportNodes
): PassiveNode | undefined {
	const nodeKey = nodeKeyAt(nodeKeyValue, place);
	if (!Object.hasOwn(nodes, nodeKey)) {
		throw new ShapeError(place, 'the key of a node');
	}
	return passiveNodes.get(nodeKey);
}

/** The order of two ids, that of their characters, the same on every computer. */
function compareIds(one: string, other: string): number {
	if (one === other) {
		return 0;
	}
	return one < other ? -1 : 1;
}

/**
 * The links between two passives, sorted by their ids so that the diff of a new version shows
 * those that changed. An edge to a node left out is left out with it, and so is an edge from a
 * node to itself, counted.
 */
function linksBetween(
	edges: unknown[],
	exportNodes: ExportNodes
): { links: TreeLink[]; edgeToItselfCount: number } {
	const links: TreeLink[] = [];
	let edgeToItselfCount = 0;
	edges.forEach((edgeEntry, index) => {
		const place = `tree.edges[${index}]`;
		const edge = objectAt(edgeEntry, place);
		const from = passiveNodeAt(edge.from, `${place}.from`, exportNodes);
		const to = passiveNodeAt(edge.to, `${place}.to`, exportNodes);
		if (from === undefined || to === undefined) {
			return;
		}
		if (from === to) {
			edgeToItselfCount += 1;
			return;
		}
		const link: TreeLink = { from: from.id, to: to.id };
		const curveCentre = curveCentreAt(edge, place);
		if (curveCentre !== undefined) {
			link.curveCentre = curveCentre;
		}
		links.push(link);
	});
	links.sort((one, other) => compareIds(one.from, other.from) || compareIds(one.to, other.to));
	return { links, edgeToItselfCount };
}

/**
 * For the id of each ascendancy with a name, the id of the passive its class starts from: the
 * node of a start lists its classes by their index in `tree.classes` (`classStartIndex`), two for
 * each start.
 */
function classStartOfEachAscendancy(
	tree: JsonObject,
	passiveNodes: ReadonlyMap<string, PassiveNode>
): Record<string, string> {
	const classes = arrayAt(tree.classes, 'tree.classes');
	const startByClassName = new Map<string, string>();
	for (const { id, entry, place } of passiveNodes.values()) {
		if (entry.classStartIndex === undefined) {
			continue;
		}
		arrayAt(entry.classStartIndex, `${place}.classStartIndex`).forEach((classIndexEntry, index) => {
			const indexPlace = `${place}.classStartIndex[${index}]`;
			const classIndex = numberAt(classIndexEntry, indexPlace);
			if (!Object.hasOwn(classes, classIndex)) {
				throw new ShapeError(indexPlace, 'the index of a class');
			}
			const characterClass = objectAt(classes[classIndex], `tree.classes[${classIndex}]`);
			startByClassName.set(stringAt(characterClass.name, `tree.classes[${classIndex}].name`), id);
		});
	}
	const classStartByAscendancy: Record<string, string> = {};
	for (const [id, { characterClass }] of Object.entries(convertAscendancies(tree).ascendancies)) {
		const classStart = startByClassName.get(characterClass);
		if (classStart === undefined) {
			throw new ShapeError(`the class ${characterClass} of ${id}`, 'a node that starts it');
		}
		classStartByAscendancy[id] = classStart;
	}
	return classStartByAscendancy;
}

/**
 * The passive tree of the tree export: every node a build can name but the masteries (`specs.md`,
 * Passive tree), at its place in the export, the links between them, and where each ascendancy
 * starts from.
 */
export function convertPassiveTree(treeExport: unknown): ConvertedPassiveTree {
	const tree = objectAt(treeExport, 'tree');
	const nodes = objectAt(tree.nodes, 'tree.nodes');
	const { passiveNodes, nodesLeftOut } = readPassiveNodes(nodes);
	const classStartByAscendancy = classStartOfEachAscendancy(tree, passiveNodes);
	const passives: Record<string, TreePassive> = {};
	for (const node of passiveNodes.values()) {
		passives[node.id] = passiveOf(node, passiveNodes, classStartByAscendancy);
	}
	const { links, edgeToItselfCount } = linksBetween(arrayAt(tree.edges, 'tree.edges'), {
		nodes,
		passiveNodes
	});
	return { tree: { passives, links, classStartByAscendancy }, nodesLeftOut, edgeToItselfCount };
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
		`"classStartByAscendancy":${tableJson(tree.classStartByAscendancy).trimEnd()}\n}\n`
	);
}
