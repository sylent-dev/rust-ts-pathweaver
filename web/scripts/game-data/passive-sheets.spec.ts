import { describe, expect, it } from 'vitest';
import type { PassiveSheets } from '#lib/game-data/format.ts';
import { ShapeError } from './json-shape.ts';
import {
	convertPassiveSheets,
	iconIndexOf,
	iconIndexOfReplacement,
	passiveSheetsJson
} from './passive-sheets.ts';

/** The index of a sheet as the tree export writes it: its frames by key, `[x, y, width, height]`. */
function sheetIndex(frames: Record<string, [number, number, number, number]>, scale = '0.5') {
	return {
		frames: Object.fromEntries(
			Object.entries(frames).map(([key, [x, y, w, h]]) => [key, { frame: { x, y, w, h } }])
		),
		meta: { scale }
	};
}

/** The indexes of three small sheets: two icons, in colour and greyed, and two frames. */
function sheetIndexes() {
	return {
		icons: sheetIndex({
			'normalActive:Art/damage.png': [0, 0, 34, 34],
			'notableActive:Art/damage.png': [34, 0, 49, 49]
		}),
		greyedIcons: sheetIndex({
			'normalInactive:Art/damage.png': [0, 0, 34, 34],
			'notableInactive:Art/damage.png': [34, 0, 49, 49]
		}),
		frames: sheetIndex({
			'frame:NotableFrameAllocated': [0, 0, 70, 70],
			'frame:KeystoneFrameAllocated': [70, 0, 109, 111]
		})
	};
}

describe('convertPassiveSheets', () => {
	it('lists the icons in the order of their sheet, the frames by name, and where each icon is', () => {
		const converted = convertPassiveSheets(sheetIndexes());
		expect(converted.sheets).toEqual({
			scale: 0.5,
			icons: [
				{ x: 0, y: 0, width: 34, height: 34 },
				{ x: 34, y: 0, width: 49, height: 49 }
			],
			frames: {
				NotableFrameAllocated: { x: 0, y: 0, width: 70, height: 70 },
				KeystoneFrameAllocated: { x: 70, y: 0, width: 109, height: 111 }
			}
		});
		expect([...converted.iconIndexByKey]).toEqual([
			['normalActive:Art/damage.png', 0],
			['notableActive:Art/damage.png', 1]
		]);
	});

	it.each([
		[
			'a greyed icon at another place than in colour',
			{
				...sheetIndexes(),
				greyedIcons: sheetIndex({
					'normalInactive:Art/damage.png': [0, 0, 34, 34],
					'notableInactive:Art/damage.png': [34, 34, 49, 49]
				})
			},
			new ShapeError(
				'skills-disabled.frames.notableInactive:Art/damage.png',
				'the rectangle of the same icon in colour'
			)
		],
		[
			"an icon in colour the greyed sheet doesn't hold",
			{
				...sheetIndexes(),
				greyedIcons: sheetIndex({
					'normalInactive:Art/damage.png': [0, 0, 34, 34],
					'notableInactive:Art/other.png': [34, 0, 49, 49]
				})
			},
			new ShapeError(
				'skills-disabled.frames.notableInactive:Art/damage.png',
				'the rectangle of the same icon in colour'
			)
		],
		[
			'a greyed sheet of more icons than the sheet in colour',
			{
				...sheetIndexes(),
				greyedIcons: sheetIndex({
					'normalInactive:Art/damage.png': [0, 0, 34, 34],
					'notableInactive:Art/damage.png': [34, 0, 49, 49],
					'notableInactive:Art/other.png': [83, 0, 49, 49]
				})
			},
			new ShapeError('skills-disabled.frames', 'the 2 icons of the sheet in colour')
		],
		[
			'a sheet at another scale than the icons',
			{ ...sheetIndexes(), frames: sheetIndex({ 'frame:PSSkillFrame': [0, 0, 40, 40] }, '1') },
			new ShapeError('frame.meta.scale', 'the scale of the sheet of the icons, 0.5')
		],
		[
			'a greyed sheet at another scale than the icons',
			{
				...sheetIndexes(),
				greyedIcons: sheetIndex(
					{
						'normalInactive:Art/damage.png': [0, 0, 34, 34],
						'notableInactive:Art/damage.png': [34, 0, 49, 49]
					},
					'1'
				)
			},
			new ShapeError('skills-disabled.meta.scale', 'the scale of the sheet of the icons, 0.5')
		],
		[
			"a scale that isn't a number",
			{ ...sheetIndexes(), icons: sheetIndex({}, 'half') },
			new ShapeError('skills.meta.scale', 'a number above zero, as a string')
		],
		[
			"a frame whose key doesn't start as a frame",
			{ ...sheetIndexes(), frames: sheetIndex({ PSSkillFrame: [0, 0, 40, 40] }) },
			new ShapeError('frame.frames.PSSkillFrame', 'a key that starts with frame:')
		],
		[
			'a rectangle without its width',
			{
				...sheetIndexes(),
				icons: {
					frames: { 'normalActive:Art/damage.png': { frame: { x: 0, y: 0, h: 34 } } },
					meta: { scale: '0.5' }
				}
			},
			new ShapeError('skills.frames.normalActive:Art/damage.png.frame.w', 'a number')
		]
	])('stops at %s', (_case, indexes, error) => {
		expect(() => convertPassiveSheets(indexes)).toThrow(error);
	});
});

describe('iconIndexOf', () => {
	const iconIndexByKey = new Map([
		['normalActive:Art/damage.png', 0],
		['notableActive:Art/damage.png', 1]
	]);
	const node = {
		key: '7',
		id: 'projectiles15',
		entry: { icon: 'Art/damage.png' },
		place: 'tree.nodes.7'
	};

	it('finds the art of a node at the size of the kind of its passive', () => {
		expect(iconIndexOf(node, 'small', iconIndexByKey)).toBe(0);
		expect(iconIndexOf(node, 'notable', iconIndexByKey)).toBe(1);
	});

	it('gives none to a kind drawn by its frame alone, whatever art its node names', () => {
		expect(iconIndexOf(node, 'jewelSocket', iconIndexByKey)).toBeUndefined();
		expect(iconIndexOf({ ...node, entry: {} }, 'classStart', iconIndexByKey)).toBeUndefined();
	});

	it("stops at an art the sheets don't hold at that size", () => {
		expect(() => iconIndexOf(node, 'keystone', iconIndexByKey)).toThrow(
			new ShapeError('tree.nodes.7.icon', 'an icon of the sheets, keystoneActive:Art/damage.png')
		);
	});

	it('finds the art of a passive that replaces another at the size of its kind', () => {
		const replacement = {
			...node,
			key: '71',
			id: 'attack_damage1',
			place: 'tree.skillOverrides.71'
		};
		expect(iconIndexOfReplacement(replacement, 'small', iconIndexByKey)).toBe(0);
		expect(iconIndexOfReplacement(replacement, 'notable', iconIndexByKey)).toBe(1);
	});
});

describe('passiveSheetsJson', () => {
	it('writes one icon and one frame per line', () => {
		const sheets: PassiveSheets = {
			scale: 0.5,
			icons: [
				{ x: 0, y: 0, width: 34, height: 34 },
				{ x: 34, y: 0, width: 49, height: 49 }
			],
			frames: { PSSkillFrame: { x: 0, y: 0, width: 40, height: 40 } }
		};
		expect(passiveSheetsJson(sheets)).toBe(
			[
				'{',
				'"scale":0.5,',
				'"icons":[',
				'{"x":0,"y":0,"width":34,"height":34},',
				'{"x":34,"y":0,"width":49,"height":49}',
				'],',
				'"frames":{',
				'"PSSkillFrame":{"x":0,"y":0,"width":40,"height":40}',
				'}',
				'}',
				''
			].join('\n')
		);
	});
});
