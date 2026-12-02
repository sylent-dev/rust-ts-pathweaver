import { describe, expect, it } from 'vitest';
import type { Item } from '#lib/game-data/format.ts';
import { ShapeError } from './json-shape.ts';
import type { Selection, SelectedLine, UniqueBlock } from './unique-blocks.ts';
import { uniqueTooltip, withTooltips } from './unique-tooltips.ts';

/** A line of a block of the given variants and versions. */
function line(
	text: string,
	selection: { variants?: number[]; versions?: number[] } = {}
): SelectedLine {
	const read: Selection = {
		...(selection.variants && { variants: new Set(selection.variants) }),
		...(selection.versions && { versions: new Set(selection.versions) })
	};
	return { text, selection: read };
}

/** A block of one base without variants nor versions, `overrides` replacing it. */
function block(overrides: Partial<UniqueBlock> = {}): UniqueBlock {
	return {
		name: "Atziri's Acuity",
		variants: [],
		versions: [],
		bases: [line('Moulded Mitts')],
		implicits: [],
		explicits: [],
		...overrides
	};
}

describe('uniqueTooltip', () => {
	it('keeps the lines of the last variant and of every variant, its implicits apart', () => {
		const tooltip = uniqueTooltip(
			block({
				variants: ['Pre 0.1.1', 'Pre 0.5.0', 'Current'],
				implicits: [line('Grants Skill: Herald of the Royal Queen', { variants: [3] })],
				explicits: [
					line('(80-100)% increased Armour', { variants: [1, 2] }),
					line('(150-200)% increased Armour', { variants: [3] }),
					line('Vaal Pact')
				]
			}),
			'block'
		);
		expect(tooltip).toEqual({
			base: 'Moulded Mitts',
			implicits: ['Grants Skill: Herald of the Royal Queen'],
			explicits: ['(150-200)% increased Armour', 'Vaal Pact']
		});
	});

	it('keeps the lines of the last version, and with both those of the last of each', () => {
		const idol = block({
			versions: ['Pre 0.5.0', 'Current'],
			explicits: [
				line('(10-15)% increased Spirit', { versions: [2] }),
				line('Old line', { versions: [1] })
			]
		});
		const both = block({
			variants: ['Small Ring', 'Large Ring'],
			versions: ['Pre 0.4.0', 'Current'],
			explicits: [
				line('Large and current', { variants: [2], versions: [2] }),
				line('Large and old', { variants: [2], versions: [1] }),
				line('Small and current', { variants: [1], versions: [2] })
			]
		});
		expect([
			uniqueTooltip(idol, 'block').explicits,
			uniqueTooltip(both, 'block').explicits
		]).toEqual([['(10-15)% increased Spirit'], ['Large and current']]);
	});

	it('takes the base of the last variant, or the last base when none is written for it', () => {
		const seeingStars = block({
			variants: ['Pre 0.1.1', 'Pre 0.4.0', 'Current'],
			bases: [line('Plated Mace', { variants: [1, 2] }), line('Marching Mace', { variants: [3] })]
		});
		const vollsProtector = block({
			variants: ['Pre 0.1.1', 'Pre 0.4.0', 'Current'],
			bases: [
				line('Ironclad Vestments', { variants: [1] }),
				line('Plated Vestments', { variants: [2] })
			]
		});
		expect([
			uniqueTooltip(seeingStars, 'block').base,
			uniqueTooltip(vollsProtector, 'block').base
		]).toEqual(['Marching Mace', 'Plated Vestments']);
	});

	it('stops on a block without a base the game data know', () => {
		expect(() => uniqueTooltip(block({ bases: [] }), 'ring.lua (Thing)')).toThrow(
			new ShapeError(
				'ring.lua (Thing)',
				"a base the game data know in the block of « Atziri's Acuity »"
			)
		);
	});
});

describe('withTooltips', () => {
	const mace: Item = { kind: 'Mace', widthInCells: 2, heightInCells: 3, image: 'mace.webp' };

	it('gives a unique its tooltip and the kind of its base, and leaves one without a block as it is', () => {
		const uniques = withTooltips(
			{ 'Seeing Stars': mace, 'Grip of Kulemak': { ...mace, kind: 'Ring' } },
			[
				block({
					name: 'Seeing Stars',
					bases: [line('Marching Mace')],
					explicits: [line('Adds Cold Damage')]
				})
			],
			{ 'Marching Mace': { ...mace, kind: 'One Hand Mace' } },
			'src/Data/Uniques'
		);
		expect(uniques).toEqual({
			'Seeing Stars': {
				...mace,
				kind: 'One Hand Mace',
				tooltip: { base: 'Marching Mace', implicits: [], explicits: ['Adds Cold Damage'] }
			},
			'Grip of Kulemak': { ...mace, kind: 'Ring' }
		});
	});

	it('leaves out the blocks of the uniques it does not keep, and keeps the first block of a unique written twice', () => {
		const uniques = withTooltips(
			{ 'Seeing Stars': mace },
			[
				block({ name: 'Grand Spectrum', bases: [] }),
				block({ name: 'Seeing Stars', explicits: [line('First')] }),
				block({ name: 'Seeing Stars', explicits: [line('Second')] })
			],
			{},
			'src/Data/Uniques'
		);
		expect(uniques['Seeing Stars']?.tooltip?.explicits).toEqual(['First']);
	});
});
