import { describe, expect, it } from 'vitest';
import { gemIconFile, gemIconPath } from './gem-icons.ts';
import { ShapeError } from './json-shape.ts';

describe('gemIconPath', () => {
	it('reads no icon for a field missing, null, or a path without a name', () => {
		expect([
			gemIconPath(undefined, 'gem'),
			gemIconPath(null, 'gem'),
			gemIconPath('4k/', 'gem')
		]).toEqual([undefined, undefined, undefined]);
	});

	it('stops on a path that is not of a .dds file', () => {
		expect(() =>
			gemIconPath('Art/2DArt/SkillIcons/4k/Spark', 'skill_gems.X.icon_dds_file')
		).toThrow(
			new ShapeError(
				'skill_gems.X.icon_dds_file',
				'the path of a .dds file, or one ending in « / », not « Art/2DArt/SkillIcons/4k/Spark »'
			)
		);
	});
});

describe('gemIconFile', () => {
	it('names an icon after its path under SkillIcons, a skill apart from a support', () => {
		expect([
			gemIconFile('Art/2DArt/SkillIcons/4k/SorceressSpark.dds'),
			gemIconFile('Art/2DArt/SkillIcons/Support/4k/AcrimonySupport.dds')
		]).toEqual(['4k-sorceressspark.webp', 'support-4k-acrimonysupport.webp']);
	});

	it('names an icon elsewhere after its whole path, in letters, digits and hyphens only', () => {
		expect(gemIconFile('Art/2DArt/BuffIcons/4k/consecrated.dds')).toBe(
			'art-2dart-bufficons-4k-consecrated.webp'
		);
		expect(gemIconFile('Art/2DArt/SkillIcons/4k/Walker of the Wilds (II).DDS')).toBe(
			'4k-walker-of-the-wilds-ii.webp'
		);
	});
});
