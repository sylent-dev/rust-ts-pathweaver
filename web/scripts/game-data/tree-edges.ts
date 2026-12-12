// The edges of the tree export (docs/game-data.md, The passive tree), as each node writes them
// since 1.0: the keys of the nodes it links to (`out`, in the direction of the export), and the
// connections that curve some of them (`connections`, an entry per link with its orbit and the
// centre of its circle, `orbitX` and `orbitY`), which the script counts; and the keys of the
// nodes that link to it (`in`), which write no edge `out` doesn't, checked. At 0.5.5, a list of
// their own (`edges`) wrote the same edges as `out`, with their orbits.

import { arrayAt, type JsonObject, objectAt, ShapeError } from './json-shape.ts';
import { nodeKeyAt } from './tree-nodes.ts';

/** A connection of the export (`orbit`, `orbitX`, `orbitY`), with its place. */
export interface ExportConnection {
	entry: JsonObject;
	place: string;
}

/** An edge of the export, from a node to a node of its `out`, with the connection that curves it. */
export interface ExportEdge {
	fromKey: string;
	toKey: string;
	/** The place of the edge in the export, the entry of `out` that writes it. */
	place: string;
	/** The connection of the edge, with its place, or `undefined` when the node writes none. */
	connection: ExportConnection | undefined;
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
): Map<string, ExportConnection> {
	const connections = new Map<string, ExportConnection>();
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
 * Stops the script at a key of the `in` of a node (optional) whose node doesn't name it in its
 * `out`: an edge the export would write on one side only, which the tree would miss.
 */
function checkEachInIsAnEdge(nodes: JsonObject, edges: readonly ExportEdge[]): void {
	const edgeKeys = new Set(edges.map(({ fromKey, toKey }) => `${fromKey} ${toKey}`));
	for (const [toKey, nodeEntry] of Object.entries(nodes)) {
		const nodePlace = `tree.nodes.${toKey}`;
		const node = objectAt(nodeEntry, nodePlace);
		if (node.in === undefined) {
			continue;
		}
		arrayAt(node.in, `${nodePlace}.in`).forEach((fromKeyValue, index) => {
			const place = `${nodePlace}.in[${index}]`;
			const fromKey = nodeKeyAt(fromKeyValue, place);
			if (!edgeKeys.has(`${fromKey} ${toKey}`)) {
				throw new ShapeError(place, `the key of a node whose out names ${toKey}, not ${fromKey}`);
			}
		});
	}
}

/**
 * The edges of the export, node by node in the order JavaScript lists `tree.nodes` (the keys that
 * are numbers first), each in the order of its `out`; the `in` of the nodes checked against them.
 */
export function exportEdges(nodes: JsonObject): ExportEdge[] {
	const edges = Object.entries(nodes).flatMap(([fromKey, nodeEntry]) => {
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
	checkEachInIsAnEdge(nodes, edges);
	return edges;
}
