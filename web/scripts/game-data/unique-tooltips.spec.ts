import { describe, expect, it } from 'vitest';
import type { DrawnItem, UniqueTooltip } from '#lib/game-data/format.ts';
import { ShapeError } from './json-shape.ts';
import type { Selection, SelectedLine, UniqueBlock } from './unique-blocks.ts';
import { uniqueTooltip, variantKind, withTooltips } from './unique-tooltips.ts';

/** A line of a block of the given variants, versions and groups. */
function line(
	text: string,
	selection: { variants?: number[]; versions?: number[]; groups?: number[] } = {}
): SelectedLine {
	const read: Selection = {
		...(selection.variants && { variants: new Set(selection.variants) }),
		...(selection.versions && { versions: new Set(selection.versions) }),
		...(selection.groups && { groups: new Set(selection.groups) })
	};
	return { text, selection: read };
}

/** A block of one base without variants nor versions, `overrides` replacing it. */
function block(overrides: Partial<UniqueBlock> = {}): UniqueBlock {
	return {
		name: "Atziri's Acuity",
		variants: [],
		versions: [],
		altVariantCount: 0,
		bases: [line('Moulded Mitts')],
		implicits: [],
		explicits: [],
		...overrides
	};
}

/** The tooltip of a block. */
function tooltipOf(unique: UniqueBlock): UniqueTooltip {
	return uniqueTooltip(unique, 'block').tooltip;
}

/** The choices of a tooltip, each as how many are taken and the names of its options. */
function choiceNames(unique: UniqueBlock): [number, string[]][] | undefined {
	return tooltipOf(unique).choices?.map(({ chosenCount, options }) => [
		chosenCount,
		options.map(({ name }) => name)
	]);
}

describe('variantKind', () => {
	it('reads a version of the game, typed oddly at times, an older option and an option of today', () => {
		expect(
			['Pre 0.1.1', 'Pre 0.2.0F', 'Pre 0.4.0.', '0.5.0', 'Current'].map((name) => variantKind(name))
		).toEqual(['outdatedVersion', 'outdatedVersion', 'outdatedVersion', 'version', 'version']);
		expect(
			[
				'Fire (Pre 0.2.1 )',
				'Spirit (Pre 0.4.0)',
				'Fire',
				'Legacy of Topaz',
				'Max Res: 1 Fire, 2 Cold, 3 Lightning'
			].map((name) => variantKind(name))
		).toEqual(['outdatedOption', 'outdatedOption', 'option', 'option', 'option']);
	});
});

describe('uniqueTooltip', () => {
	it('keeps the lines of the current variant and of every variant, its implicits apart, without choices', () => {
		const tooltip = tooltipOf(
			block({
				variants: ['Pre 0.1.1', 'Pre 0.2.0F', 'Current'],
				implicits: [line('Grants Skill: Herald of the Royal Queen', { variants: [3] })],
				explicits: [
					line('(80-100)% increased Armour', { variants: [1, 2] }),
					line('(150-200)% increased Armour', { variants: [3] }),
					line('Vaal Pact')
				]
			})
		);
		expect(tooltip).toEqual({
			base: 'Moulded Mitts',
			implicits: ['Grants Skill: Herald of the Royal Queen'],
			explicits: ['(150-200)% increased Armour', 'Vaal Pact']
		});
	});

	it('keeps the lines of the last version', () => {
		const idol = block({
			versions: ['Pre 0.5.0', 'Current'],
			explicits: [
				line('(10-15)% increased Spirit', { versions: [2] }),
				line('Old line', { versions: [1] })
			]
		});
		expect(tooltipOf(idol).explicits).toEqual(['(10-15)% increased Spirit']);
	});

	it('takes the base of the current variant, or the last base when none is written for it, and says so', () => {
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
		expect(
			[uniqueTooltip(seeingStars, 'block'), uniqueTooltip(vollsProtector, 'block')].map(
				({ tooltip, hasNoCurrentBase }) => [tooltip.base, hasNoCurrentBase]
			)
		).toEqual([
			['Marching Mace', false],
			['Plated Vestments', true]
		]);
	});

	it('keeps every option of one choice by its name, with its own lines', () => {
		const darknessEnthroned = block({
			variants: ['Helmet', 'Gloves'],
			implicits: [line('Has (1-3) Charm Slot')],
			explicits: [
				line('Has 1 Socket', { variants: [1] }),
				line('Has 2 Sockets', { variants: [2] }),
				line('50% increased effect of Socketed Items')
			]
		});
		expect(tooltipOf(darknessEnthroned)).toEqual({
			base: 'Moulded Mitts',
			implicits: ['Has (1-3) Charm Slot'],
			explicits: ['50% increased effect of Socketed Items'],
			choices: [
				{
					chosenCount: 1,
					options: [
						{ name: 'Helmet', implicits: [], explicits: ['Has 1 Socket'] },
						{ name: 'Gloves', implicits: [], explicits: ['Has 2 Sockets'] }
					]
				}
			]
		});
	});

	it('leaves out the older options, and keeps a line of every option of today on every tooltip', () => {
		const guidingPalm = block({
			variants: ['Fire (Pre 0.2.1 )', 'Cold (Pre 0.2.1 )', 'Fire', 'Cold'],
			explicits: [
				line('Old fire', { variants: [1] }),
				line('Old line of both', { variants: [1, 2] }),
				line('Fire', { variants: [3] }),
				line('Cold', { variants: [4] }),
				line('(20-30)% increased Cast Speed', { variants: [3, 4] })
			]
		});
		expect(tooltipOf(guidingPalm)).toEqual({
			base: 'Moulded Mitts',
			implicits: [],
			explicits: ['(20-30)% increased Cast Speed'],
			choices: [
				{
					chosenCount: 1,
					options: [
						{ name: 'Fire', implicits: [], explicits: ['Fire'] },
						{ name: 'Cold', implicits: [], explicits: ['Cold'] }
					]
				}
			]
		});
	});

	it('puts a line of every option of today on every tooltip, even when it names older options too', () => {
		// Three variants named and two options of today: counting the variants named, not the
		// options of the choice, would put the line on each option instead.
		const guidingPalm = block({
			variants: ['Fire (Pre 0.2.1 )', 'Fire', 'Cold'],
			explicits: [
				line('(20-30)% increased Cast Speed', { variants: [1, 2, 3] }),
				line('Fire', { variants: [2] }),
				line('Cold', { variants: [3] })
			]
		});
		expect(tooltipOf(guidingPalm)).toEqual({
			base: 'Moulded Mitts',
			implicits: [],
			explicits: ['(20-30)% increased Cast Speed'],
			choices: [
				{
					chosenCount: 1,
					options: [
						{ name: 'Fire', implicits: [], explicits: ['Fire'] },
						{ name: 'Cold', implicits: [], explicits: ['Cold'] }
					]
				}
			]
		});
	});

	it('reads the version of a line before its option', () => {
		const unique = block({
			variants: ['Fire', 'Cold'],
			versions: ['Pre 0.5.0', 'Current'],
			explicits: [
				line('Old fire', { variants: [1], versions: [1] }),
				line('Fire', { variants: [1], versions: [2] }),
				line('Cold', { variants: [2] })
			]
		});
		expect(tooltipOf(unique)).toEqual({
			base: 'Moulded Mitts',
			implicits: [],
			explicits: [],
			choices: [
				{
					chosenCount: 1,
					options: [
						{ name: 'Fire', implicits: [], explicits: ['Fire'] },
						{ name: 'Cold', implicits: [], explicits: ['Cold'] }
					]
				}
			]
		});
	});

	it('puts a line of an older version variant and of an option on that option alone', () => {
		const unique = block({
			variants: ['Pre 0.4.0', 'Fire', 'Cold'],
			explicits: [
				line('Fire', { variants: [2] }),
				line('Old version or cold', { variants: [1, 3] })
			]
		});
		expect(tooltipOf(unique)).toEqual({
			base: 'Moulded Mitts',
			implicits: [],
			explicits: [],
			choices: [
				{
					chosenCount: 1,
					options: [
						{ name: 'Fire', implicits: [], explicits: ['Fire'] },
						{ name: 'Cold', implicits: [], explicits: ['Old version or cold'] }
					]
				}
			]
		});
	});

	it('reads the versions among the options apart from them, an older one or the current one', () => {
		const theVertex = block({
			variants: ['Pre 0.4.0', 'Equipment', 'Skill Gems'],
			explicits: [
				line('Old line', { variants: [1] }),
				line('+1 to Level of all Equipment', { variants: [2] }),
				line('+1 to Level of all Skill Gems', { variants: [3] })
			]
		});
		const moriorInvictus = block({
			variants: ['Spirit (Pre 0.4.0)', 'Spirit', 'Life', 'Mana', 'Pre 0.4.0', 'Current'],
			altVariantCount: 2,
			explicits: [
				line('Current line', { variants: [6] }),
				line('Old line', { variants: [5] }),
				// The current version and an option: on every tooltip, the version being its main variant.
				line('+30 to Spirit, and on the current version', { variants: [2, 6] }),
				line('+30 to Spirit', { variants: [2] }),
				line('+100 to maximum Life', { variants: [3] }),
				line('+100 to maximum Mana', { variants: [4] })
			]
		});
		expect([
			tooltipOf(theVertex).explicits,
			choiceNames(theVertex),
			tooltipOf(moriorInvictus).explicits,
			choiceNames(moriorInvictus),
			tooltipOf(moriorInvictus).choices?.[0]?.options[0]
		]).toEqual([
			[],
			[[1, ['Equipment', 'Skill Gems']]],
			['Current line', '+30 to Spirit, and on the current version'],
			[[2, ['Spirit', 'Life', 'Mana']]],
			{ name: 'Spirit', implicits: [], explicits: ['+30 to Spirit'] }
		]);
	});

	it('takes as many options as the variants chosen beside the first', () => {
		const mageblood = block({
			variants: ['Legacy of Amethyst', 'Legacy of Basalt', 'Legacy of Topaz'],
			altVariantCount: 1,
			explicits: [line('Legacy of Amethyst', { variants: [1] })]
		});
		expect(choiceNames(mageblood)).toEqual([
			[2, ['Legacy of Amethyst', 'Legacy of Basalt', 'Legacy of Topaz']]
		]);
	});

	it('makes a choice of each group of options, taking one of each', () => {
		const atzirisSplendour = block({
			variants: ['Helmet', 'Gloves', 'Armour', 'Evasion'],
			altVariantCount: 1,
			explicits: [
				line('(200-300)% increased Armour', { variants: [3], groups: [2] }),
				line('As though it was also a Helmet', { variants: [1], groups: [1] }),
				line('As though it was also Gloves', { variants: [2], groups: [1] }),
				line('(200-300)% increased Evasion Rating', { variants: [4], groups: [2] })
			]
		});
		expect(tooltipOf(atzirisSplendour).choices).toEqual([
			{
				chosenCount: 1,
				options: [
					{ name: 'Helmet', implicits: [], explicits: ['As though it was also a Helmet'] },
					{ name: 'Gloves', implicits: [], explicits: ['As though it was also Gloves'] }
				]
			},
			{
				chosenCount: 1,
				options: [
					{ name: 'Armour', implicits: [], explicits: ['(200-300)% increased Armour'] },
					{ name: 'Evasion', implicits: [], explicits: ['(200-300)% increased Evasion Rating'] }
				]
			}
		]);
	});

	it('stops on a block without a base the game data know, or with options and none to choose', () => {
		expect(() => uniqueTooltip(block({ bases: [] }), 'ring.lua (Thing)')).toThrow(
			new ShapeError(
				'ring.lua (Thing)',
				"a base the game data know in the block of « Atziri's Acuity »"
			)
		);
		expect(() =>
			uniqueTooltip(block({ variants: ['Fire', 'Cold', 'Current'] }), 'ring.lua (Thing)')
		).toThrow(
			new ShapeError('ring.lua (Thing)', 'a number of options to choose among Fire, Cold, Current')
		);
	});

	it('offers in a group only the options its lines name at the current version, by the number of the groups', () => {
		// Sunsplinter: its levels were of six options until 1.0.0, of three others since.
		const sunsplinter = block({
			variants: ['Max Res: Fire', 'Max Res: Cold', 'Level: old', 'Level: Fire', 'Level: Cold'],
			versions: ['Pre 1.0.0', 'Current'],
			explicits: [
				line('+2 to Level of all Fire Skills', { variants: [4], versions: [2], groups: [2] }),
				line('+2 to Level of all Cold Skills', { variants: [5], versions: [2], groups: [2] }),
				line('+3 to Level of all Fire Skills', { variants: [3], versions: [1], groups: [2] }),
				line('+3% to Maximum Fire Resistance', { variants: [1], groups: [1] }),
				line('+3% to Maximum Cold Resistance', { variants: [2], groups: [1] })
			]
		});
		expect(tooltipOf(sunsplinter)).toEqual({
			base: 'Moulded Mitts',
			implicits: [],
			explicits: [],
			choices: [
				{
					chosenCount: 1,
					options: [
						{
							name: 'Max Res: Fire',
							implicits: [],
							explicits: ['+3% to Maximum Fire Resistance']
						},
						{
							name: 'Max Res: Cold',
							implicits: [],
							explicits: ['+3% to Maximum Cold Resistance']
						}
					]
				},
				{
					chosenCount: 1,
					options: [
						{
							name: 'Level: Fire',
							implicits: [],
							explicits: ['+2 to Level of all Fire Skills']
						},
						{
							name: 'Level: Cold',
							implicits: [],
							explicits: ['+2 to Level of all Cold Skills']
						}
					]
				}
			]
		});
	});

	it('offers an option of two groups in both, with the lines of each group alone', () => {
		const unbornLich = block({
			variants: ['Block Chance', 'Cast Speed', 'Spirit'],
			explicits: [
				line('+(20-25)% to Block chance', { variants: [1], groups: [3, 4] }),
				line('(30-40)% increased Cast Speed', { variants: [2], groups: [3] }),
				line('(10-20)% increased Cast Speed', { variants: [2], groups: [4] }),
				line('+(35-50) to Spirit', { variants: [3], groups: [4] })
			]
		});
		const blockChance = {
			name: 'Block Chance',
			implicits: [],
			explicits: ['+(20-25)% to Block chance']
		};
		expect(tooltipOf(unbornLich).choices).toEqual([
			{
				chosenCount: 1,
				options: [
					blockChance,
					{ name: 'Cast Speed', implicits: [], explicits: ['(30-40)% increased Cast Speed'] }
				]
			},
			{
				chosenCount: 1,
				options: [
					blockChance,
					{ name: 'Cast Speed', implicits: [], explicits: ['(10-20)% increased Cast Speed'] },
					{ name: 'Spirit', implicits: [], explicits: ['+(35-50) to Spirit'] }
				]
			}
		]);
	});

	it('puts on every tooltip a line of every option of a group, in that group alone', () => {
		const tooltip = tooltipOf(
			block({
				variants: ['Life', 'Mana', 'Spirit'],
				explicits: [
					line('of the whole first group', { variants: [1, 2], groups: [1] }),
					line('of the whole second group', { variants: [1, 2, 3], groups: [2] }),
					line('of two options of the second', { variants: [1, 2], groups: [2] })
				]
			})
		);
		expect(tooltip.explicits).toEqual(['of the whole first group', 'of the whole second group']);
		expect(
			tooltip.choices?.map(({ options }) => options.map(({ explicits }) => explicits))
		).toEqual([
			[[], []],
			[['of two options of the second'], ['of two options of the second'], []]
		]);
	});

	it('makes no choice of a group of one option at the current version, its line on every tooltip', () => {
		const tooltip = tooltipOf(
			block({
				versions: ['Pre 1.0.0', 'Current'],
				variants: ['Life', 'Mana'],
				explicits: [
					line('+50 to maximum Life', { variants: [1], groups: [1] }),
					line('+50 to maximum Mana', { variants: [2], versions: [1], groups: [1] })
				]
			})
		);
		expect(tooltip.explicits).toEqual(['+50 to maximum Life']);
		expect(tooltip.choices).toBeUndefined();
	});

	it('makes no choice of a group without an option at the current version', () => {
		const unique = block({
			variants: ['Helmet', 'Gloves', 'Old slot'],
			versions: ['Pre 1.0.0', 'Current'],
			explicits: [
				line('Vaal Pact'),
				line('Helmet', { variants: [1], groups: [1] }),
				line('Gloves', { variants: [2], groups: [1] }),
				line('Old line', { variants: [3], versions: [1], groups: [2] })
			]
		});
		expect([tooltipOf(unique).explicits, choiceNames(unique)]).toEqual([
			['Vaal Pact'],
			[[1, ['Helmet', 'Gloves']]]
		]);
	});

	it('stops on a line of options without a group in a block of groups', () => {
		const atzirisSplendour = block({
			variants: ['Helmet', 'Armour'],
			explicits: [
				line('As though it was also a Helmet', { variants: [1], groups: [1] }),
				line('(200-300)% increased Armour', { variants: [2] })
			]
		});
		expect(() => uniqueTooltip(atzirisSplendour, 'block')).toThrow(
			new ShapeError(
				'block',
				'a group for a line of options of a block of groups, not « (200-300)% increased Armour »'
			)
		);
	});
});

describe('withTooltips', () => {
	const mace: DrawnItem = {
		itemClass: 'Mace',
		widthInCells: 2,
		heightInCells: 3,
		image: 'mace.webp'
	};

	it('gives a unique its tooltip and the item class of its base, and leaves one without a block as it is', () => {
		const { uniques } = withTooltips(
			{ 'Seeing Stars': mace, 'Grip of Kulemak': { ...mace, itemClass: 'Ring' } },
			[
				block({
					name: 'Seeing Stars',
					bases: [line('Marching Mace')],
					explicits: [line('Adds Cold Damage')]
				})
			],
			{ 'Marching Mace': { ...mace, itemClass: 'One Hand Mace' } },
			'src/Data/Uniques'
		);
		expect(uniques).toEqual({
			'Seeing Stars': {
				...mace,
				itemClass: 'One Hand Mace',
				tooltip: { base: 'Marching Mace', implicits: [], explicits: ['Adds Cold Damage'] }
			},
			'Grip of Kulemak': { ...mace, itemClass: 'Ring' }
		});
	});

	it('leaves out the blocks of the uniques it does not keep, and keeps the first block of a unique written twice', () => {
		const { uniques } = withTooltips(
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

	it('names the uniques whose base is the last written, none being of the current version', () => {
		const { uniquesWithoutACurrentBase } = withTooltips(
			{ "Voll's Protector": mace, 'Seeing Stars': mace },
			[
				block({
					name: "Voll's Protector",
					variants: ['Pre 0.1.1', 'Pre 0.4.0', 'Current'],
					bases: [
						line('Ironclad Vestments', { variants: [1] }),
						line('Plated Vestments', { variants: [2] })
					]
				}),
				block({ name: 'Seeing Stars', bases: [line('Marching Mace')] })
			],
			{},
			'src/Data/Uniques'
		);
		expect(uniquesWithoutACurrentBase).toEqual(["Voll's Protector"]);
	});
});
