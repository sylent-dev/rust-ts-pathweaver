import { describe, expect, it } from 'vitest';
import { convertItems, EQUIPMENT_CLASS_IDS, itemImageFile } from './items.ts';
import { ShapeError } from './json-shape.ts';

/**
 * The classes of `item_classes.json`: every class of equipment, and those the tests name with their
 * category.
 */
const ITEM_CLASSES = {
	...Object.fromEntries(
		[...EQUIPMENT_CLASS_IDS].map((classId) => [classId, { category: classId, name: classId }])
	),
	'One Hand Sword': { category: '[Sword|One Hand Sword]', name: 'One Hand Swords' },
	Sceptre: { category: '[Sceptre]', name: 'Sceptres' },
	Helmet: { category: 'Helmet', name: 'Helmets' },
	Targe: { category: '[Targe]', name: 'Targes' },
	UtilityFlask: { category: 'Charm', name: 'Charms' },
	StackableCurrency: { category: 'Currency', name: 'Stackable Currency' },
	Jewel: { category: '[Jewel]', name: 'Jewels' }
};

/** An entry of `base_items.json` with what the conversion reads. */
function base(name: string, itemClass: string, art: string, releaseState = 'released') {
	return {
		name,
		item_class: itemClass,
		release_state: releaseState,
		inventory_width: 2,
		inventory_height: 3,
		visual_identity: { dds_file: `Art/2DItems/${art}.dds`, id: art }
	};
}

/** An entry of `uniques.json` with what the conversion reads. */
function unique(name: string, itemClass: string, art: string, isAlternateArt = false) {
	return {
		name,
		item_class: itemClass,
		is_alternate_art: isAlternateArt,
		inventory_width: 1,
		inventory_height: 1,
		visual_identity: { dds_file: `Art/2DItems/${art}.dds`, id: art }
	};
}

it('names the image of an item after its path under 2DItems', () => {
	expect(itemImageFile('Art/2DItems/Armours/Helmets/Basetypes/HelmetStr01.dds')).toBe(
		'armours-helmets-basetypes-helmetstr01.webp'
	);
});

describe('convertItems', () => {
	it('keeps the bases of the equipment by name, with their item class in the words of the game, their size and their image', () => {
		const { bases, images } = convertItems(
			{
				'Metadata/Sword1': base('Short Sword', 'One Hand Sword', 'Swords/Sword1'),
				'Metadata/Charm1': base('Thawing Charm', 'UtilityFlask', 'Charms/Thawing'),
				'Metadata/Targe1': base('Hardwood Targe', 'Targe', 'Shields/Targe1'),
				'Metadata/Currency': base('Orb of Transmutation', 'StackableCurrency', 'Currency/Trans'),
				'Metadata/Jewel': base('Ruby', 'Jewel', 'Jewels/Ruby'),
				'Metadata/Helmet9': base('Veiled Mask', 'Helmet', 'Helmets/Veiled', 'unreleased')
			},
			{},
			ITEM_CLASSES
		);
		expect(bases).toEqual({
			'Short Sword': {
				itemClass: 'One Hand Sword',
				widthInCells: 2,
				heightInCells: 3,
				image: 'swords-sword1.webp'
			},
			'Thawing Charm': {
				itemClass: 'Charm',
				widthInCells: 2,
				heightInCells: 3,
				image: 'charms-thawing.webp'
			},
			'Hardwood Targe': {
				itemClass: 'Targe',
				widthInCells: 2,
				heightInCells: 3,
				image: 'shields-targe1.webp'
			}
		});
		expect(images.entries()).toEqual([
			['charms-thawing.webp', 'Art/2DItems/Charms/Thawing.webp'],
			['shields-targe1.webp', 'Art/2DItems/Shields/Targe1.webp'],
			['swords-sword1.webp', 'Art/2DItems/Swords/Sword1.webp']
		]);
	});

	it('takes a name several bases share from the base of the game, then the first by the digits of its id', () => {
		const { bases, sharedNames } = convertItems(
			{
				// Its id comes first: the release state must decide before the id.
				'Metadata/AHelmetDemigods1': base(
					'Golden Visage',
					'Helmet',
					'Helmets/Demigods',
					'unique_only'
				),
				'Metadata/FourHelmetDemigod': base('Golden Visage', 'Helmet', 'Helmets/HelmetStr01'),
				'Metadata/FourSceptre10': base('Shrine Sceptre', 'Sceptre', 'Sceptres/Sceptre10'),
				'Metadata/FourSceptre9': base('Shrine Sceptre', 'Sceptre', 'Sceptres/Sceptre9'),
				'Metadata/FourSceptre9b': base('Shrine Sceptre', 'Sceptre', 'Sceptres/Sceptre9b')
			},
			{},
			ITEM_CLASSES
		);
		expect([bases['Golden Visage']?.image, bases['Shrine Sceptre']?.image]).toEqual([
			'helmets-helmetstr01.webp',
			'sceptres-sceptre9.webp'
		]);
		expect(sharedNames).toEqual(['Golden Visage', 'Shrine Sceptre']);
	});

	it('keeps the uniques of the equipment by name, without their alternate art, a name several share from the first by id', () => {
		const { uniques, sharedNames } = convertItems(
			{},
			{
				// Ids that aren't whole numbers, which JavaScript keeps in the order written: the sort
				// by id must take « a99 » before « b100 ».
				b100: unique('Guiding Palm', 'Sceptre', 'Sceptres/GuidingPalmCold'),
				a99: unique('Guiding Palm', 'Sceptre', 'Sceptres/GuidingPalmFire'),
				'101': unique('The Black Crest', 'Helmet', 'Helmets/BlackCrest'),
				'102': unique('The Black Crest', 'Helmet', 'Helmets/BlackCrestAlt', true),
				'103': unique("Atziri's Disdain", 'Focii', 'Foci/AtzirisDisdain'),
				// A shield of 1.0, whose class `item_classes.json` no longer has.
				'105': unique("Arvil's Wheel", 'Shield', 'Shields/ArvilsWheel'),
				'104': unique('Grand Spectrum', 'Jewel', 'Jewels/GrandSpectrum')
			},
			ITEM_CLASSES
		);
		expect(uniques).toEqual({
			'Guiding Palm': {
				itemClass: 'Sceptre',
				widthInCells: 1,
				heightInCells: 1,
				image: 'sceptres-guidingpalmfire.webp'
			},
			'The Black Crest': {
				itemClass: 'Helmet',
				widthInCells: 1,
				heightInCells: 1,
				image: 'helmets-blackcrest.webp'
			},
			"Atziri's Disdain": {
				itemClass: 'Focus',
				widthInCells: 1,
				heightInCells: 1,
				image: 'foci-atzirisdisdain.webp'
			},
			"Arvil's Wheel": {
				itemClass: 'Shield',
				widthInCells: 1,
				heightInCells: 1,
				image: 'shields-arvilswheel.webp'
			}
		});
		expect(sharedNames).toEqual(['Guiding Palm']);
	});

	it('names the item classes it leaves out by id, with how many bases and uniques are of each', () => {
		const { classesLeftOut } = convertItems(
			{
				// A class of equipment the script doesn't know yet, which it would leave out unseen.
				'Metadata/Trap1': base('Simple Trap', 'Trap', 'Traps/Simple'),
				'Metadata/Sword1': base('Short Sword', 'One Hand Sword', 'Swords/Sword1'),
				'Metadata/Helmet9': base('Veiled Mask', 'Helmet', 'Helmets/Veiled', 'unreleased'),
				'Metadata/Ruby': base('Ruby', 'Jewel', 'Jewels/Ruby'),
				'Metadata/Emerald': base('Emerald', 'Jewel', 'Jewels/Emerald')
			},
			{
				'1': unique('Grand Spectrum', 'Jewel', 'Jewels/GrandSpectrum'),
				// An alternate art, left out before its item class is read: not counted.
				'2': unique('Grand Spectrum', 'Jewel', 'Jewels/GrandSpectrumAlt', true),
				'3': unique('Mirror', 'StackableCurrency', 'Currency/Mirror')
			},
			{ ...ITEM_CLASSES, Trap: { category: 'Trap', name: 'Traps' } }
		);
		expect(classesLeftOut).toEqual([
			{ classId: 'Jewel', baseCount: 2, uniqueCount: 1 },
			{ classId: 'StackableCurrency', baseCount: 0, uniqueCount: 1 },
			{ classId: 'Trap', baseCount: 1, uniqueCount: 0 }
		]);
	});

	it('keeps a base and a unique of the same name apart', () => {
		const { bases, uniques } = convertItems(
			{ 'Metadata/Sword1': base('Golden Blade', 'One Hand Sword', 'Swords/Basetype') },
			{ '1': unique('Golden Blade', 'One Hand Sword', 'Swords/Unique') },
			ITEM_CLASSES
		);
		expect([bases['Golden Blade']?.image, uniques['Golden Blade']?.image]).toEqual([
			'swords-basetype.webp',
			'swords-unique.webp'
		]);
	});

	it('stops at the place of a value it does not know rather than leave an item out', () => {
		const withoutBows = Object.fromEntries(
			Object.entries(ITEM_CLASSES).filter(([classId]) => classId !== 'Bow')
		);
		expect(() => convertItems({}, {}, withoutBows)).toThrow(
			new ShapeError('item_classes', 'the class of equipment « Bow »')
		);
		expect(() =>
			convertItems({}, { '7': unique('Thing', 'Trap', 'Traps/Thing') }, ITEM_CLASSES)
		).toThrow(new ShapeError('uniques.7.item_class', 'a class of item_classes, not « Trap »'));
		expect(() =>
			convertItems(
				{ 'Metadata/Sword1': base('Sword', 'One Hand Sword', 'Sword', 'beta') },
				{},
				ITEM_CLASSES
			)
		).toThrow(
			new ShapeError(
				'base_items.Metadata/Sword1.release_state',
				'one of released, unique_only, legacy, unreleased, not « beta »'
			)
		);
		expect(() =>
			convertItems(
				{},
				{
					'1': {
						...unique('The Black Crest', 'Helmet', 'Helmets/BlackCrest'),
						is_alternate_art: 'yes'
					}
				},
				ITEM_CLASSES
			)
		).toThrow(new ShapeError('uniques.1.is_alternate_art', 'a boolean'));
		const withoutDds = {
			...base('Sword', 'One Hand Sword', 'Sword'),
			visual_identity: { dds_file: 'Art/2DItems/Sword.png' }
		};
		expect(() => convertItems({ 'Metadata/Sword1': withoutDds }, {}, ITEM_CLASSES)).toThrow(
			new ShapeError(
				'base_items.Metadata/Sword1.visual_identity.dds_file',
				'the path of a .dds file, not « Art/2DItems/Sword.png »'
			)
		);
	});
});
