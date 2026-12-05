// The passive tree of the game data, from the tree export of Grinding Gear Games
// (docs/game-data.md): `data.json` lists the nodes of the tree by a key of their own, a number,
// the edges between two of those keys, and the classes with their ascendancies. The build files
// name a passive by its id (`projectiles15`), so the tree of the website is written by ids.

import type {
	PassiveCondition,
	PassiveKind,
	PassiveTree,
	ReplacementPassive,
	TreeClass,
	TreeLink,
	TreePassive
} from '#lib/game-data/format.ts';
import {
	arrayAt,
	type JsonObject,
	numberAt,
	objectAt,
	optionalStringAt,
	ShapeError
} from './json-shape.ts';
import { iconOf } from './passive-sheets.ts';
import { tableJson } from './table-json.ts';
import { type ExportClass, readClasses } from './tree-classes.ts';
import {
	type ExportNodes,
	kindOf,
	nodeKeyAt,
	type NodesLeftOut,
	type PassiveNode,
	readPassiveNodes
} from './tree-nodes.ts';

/** The passive tree of the export, and what it leaves out of it. */
export interface ConvertedPassiveTree {
	tree: PassiveTree;
	nodesLeftOut: NodesLeftOut;
	/** The edges from a node to itself (`crossbow9` at 0.5.5), which link nothing. */
	edgeToItselfCount: number;
	/** The passives of a class in place of a node the export doesn't have (`ReadClasses`). */
	replacementOfNoNodeCount: number;
}

/**
 * A coordinate of the export to the hundredth of a unit, as most are written: a few carry the
 * noise of their computation (`-1798.3200000001`).
 */
export function toHundredths(coordinate: number): number {
	return Math.round(coordinate * 100) / 100;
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

/** What writing the passive of a node needs beside the node. */
interface PassiveSources {
	/** The nodes a build can name, by their key, for those a condition names. */
	passiveNodes: ReadonlyMap<string, PassiveNode>;
	/** The ids of the ascendancies a build can have. */
	ascendancyIds: ReadonlySet<string>;
	/** The place of each icon of the sheets by its key (`convertPassiveSheets`). */
	iconIndexByKey: ReadonlyMap<string, number>;
}

/**
 * The passive of a node. The ascendancy of a passive is one a build can have, with a name: the
 * passives of an ascendancy to come would be drawn for no build, which stops the script.
 */
function passiveOf(
	node: PassiveNode,
	{ passiveNodes, ascendancyIds, iconIndexByKey }: PassiveSources
): TreePassive {
	const { entry, place } = node;
	const kind = kindOf(node);
	const passive: TreePassive = {
		x: toHundredths(numberAt(entry.x, `${place}.x`)),
		y: toHundredths(numberAt(entry.y, `${place}.y`)),
		kind
	};
	const icon = iconOf(node, kind, iconIndexByKey);
	if (icon !== undefined) {
		passive.icon = icon;
	}
	const ascendancy = optionalStringAt(entry.ascendancyId, `${place}.ascendancyId`);
	if (ascendancy !== undefined) {
		if (!ascendancyIds.has(ascendancy)) {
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
 * The kinds of the passives a class may have another in place of, and of that other: a kind with
 * a rule of its own (an attribute the player chooses, a jewel socket, a start) replaced or
 * replacing would need that rule decided, and stops the script.
 */
const REPLACEABLE_KINDS: ReadonlySet<PassiveKind> = new Set(['small', 'notable']);

/** Stops the script at a passive replaced, or that replaces, of a kind out of {@link REPLACEABLE_KINDS}. */
function checkIsReplaceable(node: PassiveNode): void {
	const kind = kindOf(node);
	if (!REPLACEABLE_KINDS.has(kind)) {
		throw new ShapeError(`the kind of ${node.place}, ${kind}`, 'a small passive or a notable');
	}
}

/** The passive that replaces another as the tree writes it: its id, its kind and its icon. */
function replacementPassiveOf(
	replacement: PassiveNode,
	iconIndexByKey: ReadonlyMap<string, number>
): ReplacementPassive {
	checkIsReplaceable(replacement);
	const kind = kindOf(replacement);
	const icon = iconOf(replacement, kind, iconIndexByKey);
	if (icon === undefined) {
		throw new ShapeError(`the kind of ${replacement.place}, ${kind}`, 'a kind with an icon');
	}
	return { id: replacement.id, kind, icon };
}

/** A class as the tree writes it, its replacements by the id of the passive replaced. */
function treeClassOf(
	{ startId, ascendancyIds, replacements }: ExportClass,
	iconIndexByKey: ReadonlyMap<string, number>
): TreeClass {
	const treeClass: TreeClass = { start: startId, ascendancies: ascendancyIds };
	if (replacements.length > 0) {
		treeClass.replacements = {};
		for (const { replaced, replacement } of replacements) {
			checkIsReplaceable(replaced);
			treeClass.replacements[replaced.id] = replacementPassiveOf(replacement, iconIndexByKey);
		}
	}
	return treeClass;
}

/**
 * The passive tree of the tree export: every node a build can name but the masteries (`specs.md`,
 * Passive tree), at its place in the export, with the place of its icon in the sheets
 * (`convertPassiveSheets`), the links between them, and the classes a build can be of.
 */
export function convertPassiveTree(
	treeExport: unknown,
	iconIndexByKey: ReadonlyMap<string, number>
): ConvertedPassiveTree {
	const tree = objectAt(treeExport, 'tree');
	const nodes = objectAt(tree.nodes, 'tree.nodes');
	const { passiveNodes, nodesLeftOut } = readPassiveNodes(nodes);
	const { classes: exportClasses, replacementOfNoNodeCount } = readClasses(tree, {
		nodes,
		passiveNodes
	});
	const classes: Record<string, TreeClass> = {};
	for (const exportClass of exportClasses) {
		classes[exportClass.name] = treeClassOf(exportClass, iconIndexByKey);
	}
	const sources: PassiveSources = {
		passiveNodes,
		ascendancyIds: new Set(exportClasses.flatMap((exportClass) => exportClass.ascendancyIds)),
		iconIndexByKey
	};
	const passives: Record<string, TreePassive> = {};
	for (const node of passiveNodes.values()) {
		passives[node.id] = passiveOf(node, sources);
	}
	const { links, edgeToItselfCount } = linksBetween(arrayAt(tree.edges, 'tree.edges'), {
		nodes,
		passiveNodes
	});
	return {
		tree: { passives, links, classes },
		nodesLeftOut,
		edgeToItselfCount,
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
