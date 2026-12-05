// The way a curved link of the passive tree turns around its centre (docs/game-data.md, The
// passive tree). The tree export gives the centre of the circle of a curved edge, which is enough
// for nearly all of them: the link takes the short way round. A few edges join two nodes that face
// each other across their centre, along half a circle, where either way is as short: the tree of
// Path of Building tells theirs, by the sign it writes the orbit of a link with and the export
// drops (`connections` of its `tree.json`; `BuildConnector` of `src/Classes/PassiveTree.lua` puts
// the centre of the circle on one side of the link for a positive orbit, the arc on the other).

import type { TreePosition, TurnWay } from '#lib/game-data/format.ts';
import { arrayAt, numberAt, objectAt, ShapeError } from './json-shape.ts';
import { nodeKeyAt } from './tree-nodes.ts';

/**
 * The way Path of Building turns each link it curves by a signed orbit, by the keys of the two
 * nodes of the link ({@link connectionKey}), which are those of the tree export.
 */
export type PobTurnWays = ReadonlyMap<string, TurnWay>;

/** The key of a link in {@link PobTurnWays}: the keys of its nodes, in the direction of the link. */
function connectionKey(fromKey: string, toKey: string): string {
	return `${fromKey}>${toKey}`;
}

/**
 * The way the sign of an orbit of Path of Building turns a link, from the node that lists the
 * connection to the other: anticlockwise for a positive orbit. Measured at 0.5.5 on the 1,727
 * curved links that take the short way round the centre the tree export gives, all of them turned
 * this way ({@link curveWayOf} stops the script at one that isn't); `undefined` for an orbit of 0,
 * a link Path of Building draws straight, or curved along the orbit of its group without a sign.
 */
function turnWayOfOrbit(orbit: number): TurnWay | undefined {
	if (orbit === 0) {
		return undefined;
	}
	return orbit > 0 ? 'anticlockwise' : 'clockwise';
}

/**
 * Reads the tree of Path of Building for the way it turns its links: each of its nodes lists its
 * connections to other nodes, with their orbit, the index of a radius of `constants.orbitRadii`
 * with a sign. An orbit past those radii is a link it draws straight (`2147483647` at 0.5.5).
 */
export function readPobTurnWays(pobTree: unknown): PobTurnWays {
	const tree = objectAt(pobTree, 'pob');
	const constants = objectAt(tree.constants, 'pob.constants');
	const radiusCount = arrayAt(constants.orbitRadii, 'pob.constants.orbitRadii').length;
	const turnWays = new Map<string, TurnWay>();
	for (const [nodeKey, nodeEntry] of Object.entries(objectAt(tree.nodes, 'pob.nodes'))) {
		const nodePlace = `pob.nodes.${nodeKey}`;
		const connections = arrayAt(
			objectAt(nodeEntry, nodePlace).connections,
			`${nodePlace}.connections`
		);
		connections.forEach((connectionEntry, index) => {
			const place = `${nodePlace}.connections[${index}]`;
			const connection = objectAt(connectionEntry, place);
			const orbit = numberAt(connection.orbit, `${place}.orbit`);
			const turnWay = Math.abs(orbit) < radiusCount ? turnWayOfOrbit(orbit) : undefined;
			if (turnWay !== undefined) {
				turnWays.set(connectionKey(nodeKey, nodeKeyAt(connection.id, `${place}.id`)), turnWay);
			}
		});
	}
	return turnWays;
}

/**
 * How near half a circle the turn of a link must be, in radians, for its way to be read from Path
 * of Building: the positions are written to the hundredth of a unit, which moves the centre of a
 * half circle to either side of its link. Measured at 0.5.5: three links within 0.004 of half a
 * circle, the next 0.26 away.
 */
const HALF_TURN_MARGIN_IN_RADIANS = 0.02;

/** A curved edge of the tree export: the keys of its two nodes, their positions and its centre. */
export interface CurvedEdge {
	fromKey: string;
	toKey: string;
	from: TreePosition;
	to: TreePosition;
	centre: TreePosition;
}

/**
 * The way a curved link turns: the short way round its centre, which Path of Building confirms
 * when it writes the link with a signed orbit, or the way of a half turn.
 */
export type CurveWay =
	{ kind: 'shortWay'; isConfirmedByPob: boolean } | { kind: 'halfTurn'; halfTurn: TurnWay };

/** The angle of a position seen from a centre, in radians, as the screen turns: `y` down. */
function angleSeenFrom(centre: TreePosition, position: TreePosition): number {
	return Math.atan2(position.y - centre.y, position.x - centre.x);
}

/**
 * The way a curved edge turns from its first node to its second. Stops the script at an edge
 * along half a circle Path of Building tells no way for, and at an edge it turns the long way
 * round the centre of the export: its sign would no longer mean what {@link turnWayOfOrbit} reads.
 */
export function curveWayOf(edge: CurvedEdge, pobTurnWays: PobTurnWays): CurveWay {
	const fullTurn = 2 * Math.PI;
	const clockwiseTurn =
		(angleSeenFrom(edge.centre, edge.to) - angleSeenFrom(edge.centre, edge.from) + fullTurn) %
		fullTurn;
	const pobTurnWay = pobTurnWays.get(connectionKey(edge.fromKey, edge.toKey));
	const pobConnectionPlace = `the connection of Path of Building from node ${edge.fromKey} to node ${edge.toKey}`;
	if (Math.abs(clockwiseTurn - Math.PI) < HALF_TURN_MARGIN_IN_RADIANS) {
		if (pobTurnWay === undefined) {
			throw new ShapeError(
				pobConnectionPlace,
				'an orbit with a sign, for a link along half a circle'
			);
		}
		return { kind: 'halfTurn', halfTurn: pobTurnWay };
	}
	const shortWay: TurnWay = clockwiseTurn < Math.PI ? 'clockwise' : 'anticlockwise';
	if (pobTurnWay !== undefined && pobTurnWay !== shortWay) {
		throw new ShapeError(
			pobConnectionPlace,
			`an orbit that turns ${shortWay}, the short way round the centre of the tree export`
		);
	}
	return { kind: 'shortWay', isConfirmedByPob: pobTurnWay !== undefined };
}
