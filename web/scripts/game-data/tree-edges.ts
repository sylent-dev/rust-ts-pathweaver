// The edges of the tree export (docs/game-data.md, The passive tree), as each node writes them
// since 1.0: the keys of the nodes it links to (`out`, in the direction of the export), and the
// connections that curve some of them (`connections`, an entry per link with its orbit and the
// centre of its circle, `orbitX` and `orbitY`). Measured on the export of 1.0.0 (2026-12-12):
// 6,612 edges, 2,227 of them with a connection; `in` writes no link `out` doesn't. At 0.5.5, a
// list of their own (`edges`) wrote the same edges as `out`, with their orbits.

import { arrayAt, type JsonObject, objectAt, ShapeError } from './json-shape.ts';
import { nodeKeyAt } from './tree-nodes.ts';

/** An edge of the export, from a node to a node of its `out`, with the connection that curves it. */
export interface ExportEdge {
	fromKey: string;
	toKey: string;
	/** The place of the edge in the export, the entry of `out` that writes it. */
	place: string;
	/** The connection of the edge, with its place, or `undefined` when the node writes none. */
	connection: { entry: JsonObject; place: string } | undefined;
}

/**
 * The connections of a node, by the key of the node each links to. A connection to a node out of
 * its `out`, or a second one to the same node, stops the script: its curve would belong to no edge,
 * or to an edge twice.
 */
function connectionsByKey(
	node: JsonObject,
	nodePlace: string,
	outKeys: ReadonlySet<string>
): Map<string, { entry: JsonObject; place: string }> {
	const connections = new Map<string, { entry: JsonObject; place: string }>();
	if (node.connections === undefined) {
		return connections;
	}
	arrayAt(node.connections, `${nodePlace}.connections`).forEach((connectionEntry, index) => {
		const place = `${nodePlace}.connections[${index}]`;
		const entry = objectAt(connectionEntry, place);
		const toKey = nodeKeyAt(entry.to, `${place}.to`);
		if (!outKeys.has(toKey)) {
			throw new ShapeError(`${place}.to`, `a node of the out of its node, not ${toKey}`);
		}
		if (connections.has(toKey)) {
			throw new ShapeError(`${place}.to`, `the only connection of its node to ${toKey}`);
		}
		connections.set(toKey, { entry, place });
	});
	return connections;
}

/**
 * The edges of the export, node by node in the order JavaScript lists `tree.nodes` (the keys that
 * are numbers first), each in the order of its `out`.
 */
export function exportEdges(nodes: JsonObject): ExportEdge[] {
	return Object.entries(nodes).flatMap(([fromKey, nodeEntry]) => {
		const nodePlace = `tree.nodes.${fromKey}`;
		const node = objectAt(nodeEntry, nodePlace);
		const outKeys = arrayAt(node.out, `${nodePlace}.out`).map((toKeyValue, index) =>
			nodeKeyAt(toKeyValue, `${nodePlace}.out[${index}]`)
		);
		const connections = connectionsByKey(node, nodePlace, new Set(outKeys));
		return outKeys.map((toKey, index) => ({
			fromKey,
			toKey,
			place: `${nodePlace}.out[${index}]`,
			connection: connections.get(toKey)
		}));
	});
}
