import { describe, expect, it } from 'vitest';
import type { TreePassive } from '#lib/game-data/format.ts';
import { ShapeError } from './json-shape.ts';
import { checkNoPassivesStacked } from './stacked-passives.ts';

/** A notable of an ascendancy, or of none, at a place. */
function notable(x: number, ascendancy?: string): TreePassive {
	return ascendancy === undefined
		? { x, y: 0, kind: 'notable' }
		: { x, y: 0, kind: 'notable', ascendancy };
}

describe('checkNoPassivesStacked', () => {
	it('takes the passives of two ascendancies, or of none, at one place, and those of one apart', () => {
		expect(() =>
			checkNoPassivesStacked(
				{
					a: notable(0, 'Ranger1'),
					b: notable(0, 'Ranger3'),
					c: notable(0),
					d: notable(0),
					e: notable(80, 'Ranger1')
				},
				new Set()
			)
		).not.toThrow();
	});

	it('takes two passives of one ascendancy at one place when the list names both', () => {
		expect(() =>
			checkNoPassivesStacked(
				{ a: notable(0, 'Duelist1'), b: notable(0.4, 'Duelist1') },
				new Set(['a', 'b'])
			)
		).not.toThrow();
	});

	it('stops at two passives of one ascendancy at one place when the list names one of them only', () => {
		expect(() =>
			checkNoPassivesStacked(
				{ a: notable(0, 'Duelist1'), b: notable(79.96, 'Duelist1') },
				new Set(['a'])
			)
		).toThrow(
			new ShapeError(
				'the passives a and b of Duelist1',
				'passives 80 units apart at least, not 80.0'
			)
		);
	});
});
