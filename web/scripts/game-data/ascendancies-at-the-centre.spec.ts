import { describe, expect, it } from 'vitest';
import type { PassiveTree, TreePassive } from '#lib/game-data/format.ts';
import { withAscendanciesAtTheCentre } from './ascendancies-at-the-centre.ts';
import { ShapeError } from './json-shape.ts';

/** A small passive of an ascendancy at a position of the box of that ascendancy. */
function ascendancyPassive(ascendancy: string, x: number, y: number): TreePassive {
	return { x, y, kind: 'small', ascendancy };
}

/**
 * The starts of three classes, 1,300, 1,000 and 1,250 units from the centre of the tree: the ring
 * is at the nearest, neither the first nor the last of them.
 */
const CLASS_STARTS: Record<string, TreePassive> = {
	warrior1: { x: 0, y: 1300, kind: 'classStart' },
	ranger596: { x: 600, y: -800, kind: 'classStart' },
	witch595: { x: -1250, y: 0, kind: 'classStart' }
};

/** A tree of the passives and the links given, with {@link CLASS_STARTS}. */
function treeOf(
	passives: Record<string, TreePassive>,
	links: PassiveTree['links'] = []
): PassiveTree {
	return {
		passives: { ...CLASS_STARTS, ...passives },
		links,
		classes: { Ranger: { start: 'ranger596', ascendancies: { Ranger1: {}, Ranger3: {} } } }
	};
}

describe('withAscendanciesAtTheCentre', () => {
	it('moves each ascendancy around the centre of the tree, from the centre of its box, shrunk to 85 %', () => {
		const moved = withAscendanciesAtTheCentre(
			treeOf({
				// A box from 1,000 to 1,200 across and from 2,000 to 2,400 down: its centre, not the
				// mean of its three passives, goes to the centre of the tree.
				deadeye1: ascendancyPassive('Ranger1', 1000, 2000),
				deadeye2: ascendancyPassive('Ranger1', 1200, 2400),
				deadeye3: ascendancyPassive('Ranger1', 1200, 2000),
				pathfinder1: ascendancyPassive('Ranger3', -5000, 100),
				pathfinder2: ascendancyPassive('Ranger3', -5100, 100),
				projectiles15: { x: 3000, y: 3000, kind: 'small' }
			})
		);
		expect(moved.passives).toEqual({
			...CLASS_STARTS,
			deadeye1: ascendancyPassive('Ranger1', -85, -170),
			deadeye2: ascendancyPassive('Ranger1', 85, 170),
			deadeye3: ascendancyPassive('Ranger1', 85, -170),
			pathfinder1: ascendancyPassive('Ranger3', 42.5, 0),
			pathfinder2: ascendancyPassive('Ranger3', -42.5, 0),
			projectiles15: { x: 3000, y: 3000, kind: 'small' }
		});
	});

	it('moves the centre of a curved link of an ascendancy with its passives, and no other link', () => {
		const moved = withAscendanciesAtTheCentre(
			treeOf(
				{
					deadeye1: ascendancyPassive('Ranger1', 1000, 2000),
					deadeye2: ascendancyPassive('Ranger1', 1200, 2400),
					projectiles15: { x: 3000, y: 3000, kind: 'small' },
					projectiles16: { x: 3200, y: 3000, kind: 'small' }
				},
				[
					{ from: 'deadeye1', to: 'deadeye2', curveCentre: { x: 1300, y: 2100 } },
					{ from: 'projectiles15', to: 'projectiles16', curveCentre: { x: 3100, y: 2900 } },
					{ from: 'ranger596', to: 'deadeye1' }
				]
			)
		);
		expect(moved.links).toEqual([
			{ from: 'deadeye1', to: 'deadeye2', curveCentre: { x: 170, y: -85 } },
			{ from: 'projectiles15', to: 'projectiles16', curveCentre: { x: 3100, y: 2900 } },
			{ from: 'ranger596', to: 'deadeye1' }
		]);
	});

	it('stops when an ascendancy comes closer than 100 units to the start of a class nearest to the centre', () => {
		// The ring at 1,000 units, the nearest start: a passive 1,058 units from the centre of its box lands at 899.3,
		// with 100.7 units to spare; one at 1,060 units lands at 901, with 99.
		const fitting = treeOf({
			deadeye1: ascendancyPassive('Ranger1', 0, 5000),
			deadeye2: ascendancyPassive('Ranger1', 2116, 5000)
		});
		expect(withAscendanciesAtTheCentre(fitting).passives.deadeye2).toEqual(
			ascendancyPassive('Ranger1', 899.3, 0)
		);
		const tooWide = treeOf({
			deadeye1: ascendancyPassive('Ranger1', 0, 5000),
			deadeye2: ascendancyPassive('Ranger1', 2120, 5000)
		});
		expect(() => withAscendanciesAtTheCentre(tooWide)).toThrow(
			new Error(
				"Ranger1 doesn't fit inside the ring of the starts of the classes: " +
					'901 units from the centre, the ring at 1000'
			)
		);
	});

	it('stops at a tree without the start of a class, which has no ring', () => {
		const tree: PassiveTree = {
			passives: { deadeye1: ascendancyPassive('Ranger1', 900000, 0) },
			links: [],
			classes: {}
		};
		expect(() => withAscendanciesAtTheCentre(tree)).toThrow(
			new ShapeError('the passives of the tree', 'the start of a class')
		);
	});

	it('stops at a curved link from an ascendancy to another part of the tree', () => {
		const tree = treeOf(
			{
				deadeye1: ascendancyPassive('Ranger1', 1000, 2000),
				projectiles15: { x: 3000, y: 3000, kind: 'small' }
			},
			[{ from: 'projectiles15', to: 'deadeye1', curveCentre: { x: 2000, y: 2000 } }]
		);
		expect(() => withAscendanciesAtTheCentre(tree)).toThrow(
			new ShapeError(
				'the link from projectiles15 to deadeye1',
				'a straight link, out of an ascendancy'
			)
		);
	});
});
