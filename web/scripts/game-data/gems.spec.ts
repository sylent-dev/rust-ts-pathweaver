import { describe, expect, it } from 'vitest';
import { convertGems, gemAttributes, gemKind } from './gems.ts';
import { ShapeError } from './json-shape.ts';

/** The weights of `requirement_weights`, in the order of the game. */
function weights(strength: number, dexterity: number, intelligence: number) {
	return { strength, dexterity, intelligence };
}

/** An entry of `skill_gems.json` with what the conversion reads, `overrides` replacing it. */
function skillGem(overrides: Record<string, unknown> = {}): Record<string, unknown> {
	return {
		base_item: { display_name: 'Spark', id: 'Metadata/Items/Gem/SkillGemSpark' },
		color: 'b',
		gem_type: 'active',
		grants_skills: ['SparkPlayer'],
		icon_dds_file: 'Art/2DArt/SkillIcons/4k/SorceressSpark.dds',
		requirement_weights: weights(0, 0, 100),
		tags: ['intelligence', 'spell', 'area'],
		...overrides
	};
}

const TAGS = {
	intelligence: null,
	spell: '[Spell]',
	area: '[AoESkill|AoE]',
	support: '[SupportGem|Support]',
	lineage: '[Lineage]'
};
const SKILLS = {
	SparkPlayer: { active_skill: { description: 'Launch a [Lightning] Projectile.\r\n' } }
};

const SINS_LAMENT_ID = 'Metadata/Items/Gem/SupportGemFreezefork';
const BASE_ITEMS = {
	[SINS_LAMENT_ID]: {
		visual_identity: { dds_file: 'Art/2DItems/Gems/New/NewSupport/Lineage/Freezefork.dds' }
	}
};

describe('gemKind', () => {
	it('reads each kind of the game data', () => {
		expect([
			gemKind('active', false, 'gem'),
			gemKind('spirit', false, 'gem'),
			gemKind('support', false, 'gem'),
			gemKind('support', true, 'gem')
		]).toEqual(['skill', 'spirit', 'support', 'lineage']);
	});

	it('stops on a kind it does not know rather than guess one', () => {
		expect(() => gemKind('passive', false, 'skill_gems.X')).toThrow(
			new ShapeError('skill_gems.X.gem_type', 'active, spirit or support, not « passive »')
		);
	});
});

describe('gemAttributes', () => {
	it('gives the attribute of a coloured gem, even one that leans to another too', () => {
		expect([
			gemAttributes('r', weights(100, 0, 0), 'gem'),
			gemAttributes('g', weights(0, 60, 40), 'gem'),
			gemAttributes('b', weights(25, 0, 75), 'gem')
		]).toEqual([['strength'], ['dexterity'], ['intelligence']]);
	});

	it('gives the two attributes of a white gem shared half and half, in the order of the game', () => {
		expect([
			gemAttributes('w', weights(0, 50, 50), 'gem'),
			gemAttributes('w', weights(50, 0, 50), 'gem'),
			gemAttributes('w', weights(50, 50, 0), 'gem')
		]).toEqual([
			['dexterity', 'intelligence'],
			['strength', 'intelligence'],
			['strength', 'dexterity']
		]);
	});

	it('gives no attribute to a white gem of none, of one, of three, or of two unequal', () => {
		expect([
			gemAttributes('w', weights(0, 0, 0), 'gem'),
			gemAttributes('w', weights(0, 100, 0), 'gem'),
			gemAttributes('w', weights(33, 33, 34), 'gem'),
			gemAttributes('w', weights(0, 40, 60), 'gem')
		]).toEqual([[], [], [], []]);
	});

	it('stops on a colour it does not know, a property every object inherits included', () => {
		expect(() => gemAttributes('y', weights(0, 0, 0), 'skill_gems.X')).toThrow(
			new ShapeError('skill_gems.X.color', 'r, g, b or w, not « y »')
		);
		expect(() => gemAttributes('toString', weights(0, 0, 0), 'skill_gems.X')).toThrow(
			new ShapeError('skill_gems.X.color', 'r, g, b or w, not « toString »')
		);
	});
});

describe('convertGems', () => {
	it('keeps the name, kind, attributes, shown tags, description and icon of each gem, its kind not as a tag', () => {
		const support = skillGem({
			base_item: { display_name: 'Arcane Tempo' },
			color: 'w',
			gem_type: 'support',
			is_lineage: false,
			requirement_weights: weights(0, 50, 50),
			support_text: 'Supports [Spell|Spells] you cast.',
			tags: ['support', 'lineage', 'spell'],
			icon_dds_file: 'Art/2DArt/SkillIcons/Support/4k/ArcaneTempoSupport.dds'
		});
		const { gems, icons } = convertGems(
			{
				'Metadata/Items/Gem/SkillGemSpark': skillGem(),
				'Metadata/Items/Gems/SupportGemArcaneTempo': support
			},
			SKILLS,
			TAGS,
			BASE_ITEMS
		);
		expect(gems).toEqual({
			'Metadata/Items/Gem/SkillGemSpark': {
				name: 'Spark',
				kind: 'skill',
				attributes: ['intelligence'],
				tags: ['Spell', 'AoE'],
				description: 'Launch a Lightning Projectile.',
				icon: '4k-sorceressspark.webp'
			},
			'Metadata/Items/Gems/SupportGemArcaneTempo': {
				name: 'Arcane Tempo',
				kind: 'support',
				attributes: ['dexterity', 'intelligence'],
				tags: ['Spell'],
				description: 'Supports Spells you cast.',
				icon: 'support-4k-arcanetemposupport.webp'
			}
		});
		expect(icons.entries()).toEqual([
			['4k-sorceressspark.webp', 'Art/2DArt/SkillIcons/4k/SorceressSpark.webp'],
			[
				'support-4k-arcanetemposupport.webp',
				'Art/2DArt/SkillIcons/Support/4k/ArcaneTempoSupport.webp'
			]
		]);
	});

	it('takes as the icon of a lineage support the image of its item, whatever icon it names', () => {
		const lineageSupport = {
			gem_type: 'support',
			is_lineage: true,
			icon_dds_file: 'Art/2DArt/SkillIcons/Support/4k/BlankBlueSupport.dds'
		};
		const { gems, icons } = convertGems(
			{ [SINS_LAMENT_ID]: skillGem(lineageSupport) },
			SKILLS,
			TAGS,
			BASE_ITEMS
		);
		const file = 'art-2ditems-gems-new-newsupport-lineage-freezefork.webp';
		expect(gems[SINS_LAMENT_ID]?.icon).toBe(file);
		expect(icons.entries()).toEqual([
			[file, 'Art/2DItems/Gems/New/NewSupport/Lineage/Freezefork.webp']
		]);
		expect(() =>
			convertGems({ unnamed: skillGem(lineageSupport) }, SKILLS, TAGS, BASE_ITEMS)
		).toThrow(new ShapeError('base_items.unnamed', 'an object'));
	});

	it('leaves out the icon of a gem without one, or with a path without a name', () => {
		const { gems, icons } = convertGems(
			{
				missing: skillGem({ icon_dds_file: undefined }),
				none: skillGem({ icon_dds_file: null }),
				nameless: skillGem({ icon_dds_file: '4k/' })
			},
			SKILLS,
			TAGS,
			BASE_ITEMS
		);
		expect(Object.values(gems).map((gem) => Object.hasOwn(gem, 'icon'))).toEqual([
			false,
			false,
			false
		]);
		expect(icons.entries()).toEqual([]);
	});

	it('leaves out the description when the game data have none', () => {
		const { gems } = convertGems(
			{
				granting: skillGem({ grants_skills: [] }),
				undescribed: skillGem({ grants_skills: ['Plain'] }),
				blank: skillGem({ grants_skills: ['Blank'] }),
				support: skillGem({ gem_type: 'support' })
			},
			{ Plain: { active_skill: {} }, Blank: { active_skill: { description: ' \r\n' } } },
			TAGS,
			BASE_ITEMS
		);
		expect(Object.values(gems).map((gem) => Object.hasOwn(gem, 'description'))).toEqual([
			false,
			false,
			false,
			false
		]);
	});

	it('stops on a skill granted that the skills of the game data do not have', () => {
		expect(() =>
			convertGems({ X: skillGem({ grants_skills: ['Missing'] }) }, SKILLS, TAGS, BASE_ITEMS)
		).toThrow(
			new ShapeError('skills', 'a skill « Missing », which skill_gems.X.grants_skills names')
		);
	});

	it('stops on a tag the words of the game do not name', () => {
		expect(() =>
			convertGems({ X: skillGem({ tags: ['spell', 'storm'] }) }, SKILLS, TAGS, BASE_ITEMS)
		).toThrow(new ShapeError('gem_tags', 'a tag « storm », which skill_gems.X.tags names'));
	});

	it('stops on an icon that is not the path of a .dds file, rather than leave its gem without one', () => {
		expect(() =>
			convertGems(
				{ png: skillGem({ icon_dds_file: 'Art/2DArt/SkillIcons/4k/Spark.png' }) },
				SKILLS,
				TAGS,
				BASE_ITEMS
			)
		).toThrow(
			new ShapeError(
				'skill_gems.png.icon_dds_file',
				'the path of a .dds file, or one ending in « / », not « Art/2DArt/SkillIcons/4k/Spark.png »'
			)
		);
	});

	it('stops at the place of a value of another shape', () => {
		expect(() => convertGems({ X: skillGem({ base_item: {} }) }, SKILLS, TAGS, BASE_ITEMS)).toThrow(
			new ShapeError('skill_gems.X.base_item.display_name', 'a string')
		);
	});
});
