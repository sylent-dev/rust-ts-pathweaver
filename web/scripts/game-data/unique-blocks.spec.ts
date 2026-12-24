import { describe, expect, it } from 'vitest';
import { ShapeError } from './json-shape.ts';
import { selectedLine, uniqueBlocks, uniqueFileNames } from './unique-blocks.ts';

const BASE_NAMES = new Set([
	'Moulded Mitts',
	'Ironclad Vestments',
	'Plated Vestments',
	'Crimson Amulet'
]);

/** A file of uniques of Path of Building holding the given blocks. */
function uniqueFile(...blocks: string[]): string {
	return `-- Item data (c) Grinding Gear Games\n\nreturn {\n[[\n${blocks.join('\n]],[[\n')}\n]],\n}\n`;
}

describe('selectedLine', () => {
	it('reads the variants, versions and groups of a line and takes its tags off', () => {
		expect(
			selectedLine('{variant:1,2}{group:1}{tags:life}+(60-80) to maximum Life', 'line')
		).toEqual({
			text: '+(60-80) to maximum Life',
			selection: { variants: new Set([1, 2]), groups: new Set([1]) }
		});
		expect(selectedLine('{version:2}(10-15)% increased Spirit', 'line')).toEqual({
			text: '(10-15)% increased Spirit',
			selection: { versions: new Set([2]) }
		});
		expect(selectedLine('Skills have +1 to Limit', 'line')).toEqual({
			text: 'Skills have +1 to Limit',
			selection: {}
		});
	});

	it('stops on a list that is not of numbers from 1', () => {
		expect(() => selectedLine('{variant:0}Life', 'line')).toThrow(
			new ShapeError('line', 'a list of numbers from 1, not « 0 »')
		);
	});

	it('takes off the marks that choose no tooltip, and stops on a prefix of a base or one it does not know', () => {
		expect(
			selectedLine('{desecrated}{unscalable}{tags:life}+(60-80) to maximum Life', 'line')
		).toEqual({
			text: '+(60-80) to maximum Life',
			selection: {}
		});
		const known = 'a line of the prefixes variant, version, group, tags, desecrated, unscalable';
		expect(() => selectedLine('{base:1}Life', 'line')).toThrow(
			new ShapeError('line', `${known}, not « {base:1}Life »`)
		);
		expect(() => selectedLine('{chosen:1}Life', 'line')).toThrow(
			new ShapeError('line', `${known}, not « {chosen:1}Life »`)
		);
	});
});

describe('uniqueBlocks', () => {
	it('reads the name, the variants, the implicits and the stats of a block, without its own lines', () => {
		const file = uniqueFile(
			[
				"Atziri's Acuity",
				'Moulded Mitts',
				'Base Type Id: Metadata/Items/Armours/Gloves/FourGlovesStrInt1',
				'Source: Drops from unique{Atziri}',
				'League: Dawn of the Hunt',
				'Variant: Pre 0.1.1',
				'Variant: Current',
				'Requires Level 52',
				'Implicits: 1',
				'{variant:2}Grants Skill: Level (1-20) Herald of the Royal Queen',
				'{variant:1}(80-100)% increased Armour',
				'Vaal Pact'
			].join('\n')
		);
		expect(uniqueBlocks(file, BASE_NAMES, 'gloves.lua')).toEqual([
			{
				name: "Atziri's Acuity",
				variants: ['Pre 0.1.1', 'Current'],
				versions: [],
				altVariantCount: 0,
				bases: [{ text: 'Moulded Mitts', selection: {} }],
				implicits: [
					{
						text: 'Grants Skill: Level (1-20) Herald of the Royal Queen',
						selection: { variants: new Set([2]) }
					}
				],
				explicits: [
					{ text: '(80-100)% increased Armour', selection: { variants: new Set([1]) } },
					{ text: 'Vaal Pact', selection: {} }
				]
			}
		]);
	});

	it('reads a base for each variant, a base after the lines of the block, versions and the variants chosen beside the first', () => {
		const [vestments, amulet] = uniqueBlocks(
			uniqueFile(
				[
					"Voll's Protector",
					'Variant: Pre 0.1.1',
					'Variant: Current',
					'Has Alt Variant: true',
					'{variant:1}Ironclad Vestments',
					'{variant:2}Plated Vestments',
					'25% reduced maximum Mana'
				].join('\n'),
				[
					'Idol of Uldurn',
					'Crimson Amulet',
					'Version: Pre 0.5.0',
					'Version: Current',
					'{version:2}(10-15)% increased Spirit'
				].join('\n')
			),
			BASE_NAMES,
			'uniques.lua'
		);
		expect(vestments).toEqual({
			name: "Voll's Protector",
			variants: ['Pre 0.1.1', 'Current'],
			versions: [],
			altVariantCount: 1,
			bases: [
				{ text: 'Ironclad Vestments', selection: { variants: new Set([1]) } },
				{ text: 'Plated Vestments', selection: { variants: new Set([2]) } }
			],
			implicits: [],
			explicits: [{ text: '25% reduced maximum Mana', selection: {} }]
		});
		expect(amulet).toEqual({
			name: 'Idol of Uldurn',
			variants: [],
			versions: ['Pre 0.5.0', 'Current'],
			altVariantCount: 0,
			bases: [{ text: 'Crimson Amulet', selection: {} }],
			implicits: [],
			explicits: [{ text: '(10-15)% increased Spirit', selection: { versions: new Set([2]) } }]
		});
	});

	it('reads no implicit for Implicits: 0, and stops on a count that is not a number of lines', () => {
		const [unique] = uniqueBlocks(
			uniqueFile(
				['Igniferis', 'Crimson Amulet', 'Implicits: 0', 'Skills have +1 to Limit'].join('\n')
			),
			BASE_NAMES,
			'amulet.lua'
		);
		expect([unique?.implicits, unique?.explicits]).toEqual([
			[],
			[{ text: 'Skills have +1 to Limit', selection: {} }]
		]);
		expect(() =>
			uniqueBlocks(
				uniqueFile(['Igniferis', 'Crimson Amulet', 'Implicits: 1,2'].join('\n')),
				BASE_NAMES,
				'amulet.lua'
			)
		).toThrow(
			new ShapeError(
				'amulet.lua, block 1 (Igniferis): « Implicits: 1,2 »',
				'a number of implicits, not « 1,2 »'
			)
		);
	});

	it('counts the implicits of every variant in Implicits: N', () => {
		const [unique] = uniqueBlocks(
			uniqueFile(
				[
					'Igniferis',
					'Crimson Amulet',
					'Variant: Pre 0.4.0',
					'Variant: Current',
					'Implicits: 2',
					'{variant:1}Old implicit',
					'{variant:2}New implicit',
					'Skills have +1 to Limit'
				].join('\n')
			),
			BASE_NAMES,
			'amulet.lua'
		);
		expect([unique?.implicits, unique?.explicits]).toEqual([
			[
				{ text: 'Old implicit', selection: { variants: new Set([1]) } },
				{ text: 'New implicit', selection: { variants: new Set([2]) } }
			],
			[{ text: 'Skills have +1 to Limit', selection: {} }]
		]);
	});

	it('leaves out the requirements and every line of the state of the item, which are no stats', () => {
		const [ring] = uniqueBlocks(
			uniqueFile(
				[
					"Kalandra's Touch",
					'Crimson Amulet',
					'Requires Level 52',
					'Reflects opposite Ring',
					'Corrupted',
					'Twice Corrupted',
					'Mirrored',
					'Sanctified'
				].join('\n')
			),
			BASE_NAMES,
			'ring.lua'
		);
		expect(ring?.explicits).toEqual([{ text: 'Reflects opposite Ring', selection: {} }]);
	});

	it('stops on a selection it can not place, naming what it found', () => {
		const head = ["Atziri's Splendour", 'Moulded Mitts', 'Variant: Helmet', 'Variant: Armour'];
		const readingOf =
			(...lines: string[]) =>
			() =>
				uniqueBlocks(uniqueFile([...head, ...lines].join('\n')), BASE_NAMES, 'body.lua');
		const place = (written: string) => `body.lua, block 1 (Atziri's Splendour): « ${written} »`;
		expect(readingOf('{variant:1,3}Life')).toThrow(
			new ShapeError(place('{variant:1,3}Life'), 'variants among the 2 of its block, not 3')
		);
		expect(readingOf('{version:1}Life')).toThrow(
			new ShapeError(place('{version:1}Life'), 'versions among the 0 of its block, not 1')
		);
		expect(readingOf('{group:1}Life')).toThrow(
			new ShapeError(place('{group:1}Life'), 'a group with its variants')
		);
	});

	it('stops on a line of prefixes alone, but in a block without a base the game data know', () => {
		const lines = [
			'Variant: None',
			'Variant: Life',
			'{variant:1}{group:1}',
			'{variant:2}{group:1}Life'
		];
		expect(() =>
			uniqueBlocks(
				uniqueFile(["Atziri's Splendour", 'Moulded Mitts', ...lines].join('\n')),
				BASE_NAMES,
				'body.lua'
			)
		).toThrow(
			new ShapeError(
				"body.lua, block 1 (Atziri's Splendour): « {variant:1}{group:1} »",
				'a line with a text'
			)
		);
		const [jewel] = uniqueBlocks(
			uniqueFile(['Megalomaniac', 'Diamond', ...lines].join('\n')),
			BASE_NAMES,
			'jewel.lua'
		);
		expect(jewel?.bases).toEqual([]);
	});

	it('reads a line of options of several groups, bound to versions', () => {
		const [unbornLich] = uniqueBlocks(
			uniqueFile(
				[
					'The Unborn Lich',
					'Moulded Mitts',
					'Version: Pre 1.0.0',
					'Version: Current',
					'Variant: Block Chance',
					'{version:2}{variant:1}{group:3,4}{tags:block}+(20-25)% to Block chance'
				].join('\n')
			),
			BASE_NAMES,
			'quarterstaff.lua'
		);
		expect(unbornLich?.explicits).toEqual([
			{
				text: '+(20-25)% to Block chance',
				selection: { variants: new Set([1]), versions: new Set([2]), groups: new Set([3, 4]) }
			}
		]);
	});

	it('stops on a prefix written twice, and on a Has Alt Variant that is not true', () => {
		expect(() => selectedLine('{variant:1}{variant:2}Life', 'line')).toThrow(
			new ShapeError('line', 'a line of one prefix variant, not « {variant:1}{variant:2}Life »')
		);
		expect(() =>
			uniqueBlocks(
				uniqueFile(['Mageblood', 'Moulded Mitts', 'Has Alt Variant: false'].join('\n')),
				BASE_NAMES,
				'belt.lua'
			)
		).toThrow(
			new ShapeError(
				'belt.lua, block 1 (Mageblood): « Has Alt Variant: false »',
				'« true », not « false »'
			)
		);
	});

	it('reads a line of another name before a colon as a stat, and a base the game data do not keep as none', () => {
		const [ring] = uniqueBlocks(
			uniqueFile(
				[
					'Grand Spectrum',
					'Ruby',
					'Limited to: 3',
					'Right ring slot: +1 to Level of all Minion Skills'
				].join('\n')
			),
			BASE_NAMES,
			'jewel.lua'
		);
		expect([ring?.bases, ring?.explicits]).toEqual([
			[],
			[
				{ text: 'Ruby', selection: {} },
				{ text: 'Right ring slot: +1 to Level of all Minion Skills', selection: {} }
			]
		]);
	});
});

it('lists the files of uniques of the folder, not the folder of the uniques built by code', () => {
	expect(
		uniqueFileNames([
			{ name: 'Special', type: 'dir' },
			{ name: 'amulet.lua', type: 'file' },
			{ name: 'README.md', type: 'file' },
			{ name: 'ring.lua', type: 'file' }
		])
	).toEqual(['amulet.lua', 'ring.lua']);
});
