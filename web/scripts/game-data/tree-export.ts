// The tree export of Grinding Gear Games (docs/game-data.md) read once: its nodes and its classes,
// checked, which the passive tree and the texts of its passives are written from.

import { type JsonObject, objectAt } from './json-shape.ts';
import { type ExportClass, readClasses } from './tree-classes.ts';
import { type ExportNodes, type NodesLeftOut, readPassiveNodes } from './tree-nodes.ts';

/** The tree export with its nodes and its classes read and checked. */
export interface CheckedTreeExport {
	/** The object of `data.json`, whose edges the passive tree reads. */
	tree: JsonObject;
	exportNodes: ExportNodes;
	nodesLeftOut: NodesLeftOut;
	/** The classes a build can be of (`readClasses`). */
	classes: ExportClass[];
	/** The pairs of `overridePairs` that name a node the export doesn't have, left out. */
	replacementOfNoNodeCount: number;
}

/** Reads the nodes and the classes of the tree export, each of their checks made once. */
export function readTreeExport(treeExport: unknown): CheckedTreeExport {
	const tree = objectAt(treeExport, 'tree');
	const nodes = objectAt(tree.nodes, 'tree.nodes');
	const { passiveNodes, nodesLeftOut } = readPassiveNodes(nodes);
	const exportNodes: ExportNodes = { nodes, passiveNodes };
	const { classes, replacementOfNoNodeCount } = readClasses(tree, exportNodes);
	return { tree, exportNodes, nodesLeftOut, classes, replacementOfNoNodeCount };
}
