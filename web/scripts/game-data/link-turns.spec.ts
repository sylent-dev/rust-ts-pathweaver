import { describe, expect, it } from 'vitest';
import type { TreePosition } from '#lib/game-data/format.ts';
import { ShapeError } from './json-shape.ts';
import { type CurvedEdge, curveWayOf, type PobTurnWays, readPobTurnWays } from './link-turns.ts';

/** A tree of Path of Building with three radii of orbits and the nodes given. */
function pobTree(nodes: Record<string, unknown>) {
	return { constants: { orbitRadii: [0, 82, 162] }, nodes };
}

describe('readPobTurnWays', () => {
	it('turns a link anticlockwise for a positive orbit, clockwise for a negative one, from the node that lists it', () => {
		const turnWays = readPobTurnWays(
			pobTree({
				7: {
					connections: [
						{ id: 8, orbit: 1 },
						{ id: 9, orbit: -2 }
					]
				},
				8: { connections: [{ id: 9, orbit: 2 }] },
				9: { connections: [] }
			})
		);
		expect([...turnWays]).toEqual([
			['7>8', 'anticlockwise'],
			['7>9', 'clockwise'],
			['8>9', 'anticlockwise']
		]);
	});

	it('tells no way for a link without a sign, nor for an orbit past the radii, drawn straight', () => {
		const turnWays = readPobTurnWays(
			pobTree({
				7: {
					connections: [
						{ id: 8, orbit: 0 },
						{ id: 9, orbit: 3 },
						{ id: 10, orbit: -3 },
						{ id: 11, orbit: 2147483647 }
					]
				}
			})
		);
		expect([...turnWays]).toEqual([]);
	});

	it('stops at a value of another shape, with its place', () => {
		expect(() => readPobTurnWays({ nodes: {} })).toThrow(
			new ShapeError('pob.constants', 'an object')
		);
		expect(() => readPobTurnWays(pobTree({ 7: {} }))).toThrow(
			new ShapeError('pob.nodes.7.connections', 'an array')
		);
		expect(() => readPobTurnWays(pobTree({ 7: { connections: [{ id: 8 }] } }))).toThrow(
			new ShapeError('pob.nodes.7.connections[0].orbit', 'a number')
		);
		expect(() => readPobTurnWays(pobTree({ 7: { connections: [{ orbit: 1 }] } }))).toThrow(
			new ShapeError('pob.nodes.7.connections[0].id', 'a string')
		);
	});
});

/** The position at an angle around the centre of the tree, ten units away, `y` down. */
function atAngle(radians: number): TreePosition {
	return { x: 10 * Math.cos(radians), y: 10 * Math.sin(radians) };
}

/** The edge from node 7, to the right of the centre of the tree, to node 8 at an angle. */
function edgeTo(radians: number): CurvedEdge {
	return {
		fromKey: '7',
		toKey: '8',
		from: atAngle(0),
		to: atAngle(radians),
		centre: { x: 0, y: 0 }
	};
}

/** The way Path of Building turns the edge of {@link edgeTo}. */
function pobTurns(turnWay: 'clockwise' | 'anticlockwise'): PobTurnWays {
	return new Map([['7>8', turnWay]]);
}

const NO_POB_TURN_WAY: PobTurnWays = new Map();
const QUARTER_TURN = Math.PI / 2;

describe('curveWayOf', () => {
	it('takes the short way round the centre, confirmed when Path of Building turns the same way', () => {
		expect([
			// From the right to below the centre, a quarter of a turn clockwise on the screen.
			curveWayOf(edgeTo(QUARTER_TURN), pobTurns('clockwise')),
			// From the right to above the centre, a quarter of a turn anticlockwise.
			curveWayOf(edgeTo(-QUARTER_TURN), pobTurns('anticlockwise')),
			curveWayOf(edgeTo(QUARTER_TURN), NO_POB_TURN_WAY),
			// The way Path of Building turns the link back, from node 8 to node 7, isn't its way.
			curveWayOf(edgeTo(QUARTER_TURN), new Map([['8>7', 'anticlockwise']]))
		]).toEqual([
			{ kind: 'shortWay', isConfirmedByPob: true },
			{ kind: 'shortWay', isConfirmedByPob: true },
			{ kind: 'shortWay', isConfirmedByPob: false },
			{ kind: 'shortWay', isConfirmedByPob: false }
		]);
	});

	it('measures the turn around the centre of the edge, wherever its first node is', () => {
		// Around (100, -50): from below the centre to its left, a quarter of a turn clockwise.
		const edge: CurvedEdge = {
			fromKey: '7',
			toKey: '8',
			from: { x: 100, y: -30 },
			to: { x: 80, y: -50 },
			centre: { x: 100, y: -50 }
		};
		expect(curveWayOf(edge, pobTurns('clockwise'))).toEqual({
			kind: 'shortWay',
			isConfirmedByPob: true
		});
	});

	it('turns a link along half a circle the way of Path of Building, a little less or more than half included', () => {
		expect([
			curveWayOf(edgeTo(Math.PI), pobTurns('clockwise')),
			curveWayOf(edgeTo(Math.PI), pobTurns('anticlockwise')),
			// A little less than half a turn clockwise, turned the long way round.
			curveWayOf(edgeTo(Math.PI - 0.019), pobTurns('anticlockwise')),
			curveWayOf(edgeTo(Math.PI + 0.019), pobTurns('clockwise'))
		]).toEqual([
			{ kind: 'halfTurn', halfTurn: 'clockwise' },
			{ kind: 'halfTurn', halfTurn: 'anticlockwise' },
			{ kind: 'halfTurn', halfTurn: 'anticlockwise' },
			{ kind: 'halfTurn', halfTurn: 'clockwise' }
		]);
	});

	it('stops at a link along half a circle Path of Building tells no way for', () => {
		expect(() => curveWayOf(edgeTo(Math.PI), NO_POB_TURN_WAY)).toThrow(
			new ShapeError(
				'the connection of Path of Building from node 7 to node 8',
				'an orbit with a sign, for a link along half a circle'
			)
		);
	});

	it('stops at a link Path of Building turns the long way round, past the margin of half a circle', () => {
		expect(() => curveWayOf(edgeTo(Math.PI - 0.021), pobTurns('anticlockwise'))).toThrow(
			new ShapeError(
				'the connection of Path of Building from node 7 to node 8',
				'an orbit that turns clockwise, the short way round the centre of the tree export'
			)
		);
		expect(() => curveWayOf(edgeTo(Math.PI + 0.021), pobTurns('clockwise'))).toThrow(
			new ShapeError(
				'the connection of Path of Building from node 7 to node 8',
				'an orbit that turns anticlockwise, the short way round the centre of the tree export'
			)
		);
	});
});
