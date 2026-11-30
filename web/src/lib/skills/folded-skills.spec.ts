import { describe, expect, it } from 'vitest';
import { type RowBottom, unfoldedSkillCount, skillBottoms } from './folded-skills.ts';

describe('the skills the column shows', () => {
	it('are all of them when they fit, the last one ending at the edge of the room', () => {
		expect(unfoldedSkillCount([22, 66, 88], 88)).toBe(3);
		expect(unfoldedSkillCount([], 0)).toBe(0);
	});

	it('are those that fit with the line of « and N more skills » under them', () => {
		expect(unfoldedSkillCount([22, 66, 88, 110], 100)).toBe(2);
		expect(unfoldedSkillCount([22, 44, 66, 88, 110], 88)).toBe(3);
	});

	it('are one at least, however small the room', () => {
		expect(unfoldedSkillCount([22, 44, 66], 10)).toBe(1);
	});
});

/** A row of a skill ending at these pixels. */
const skillRow = (bottomPixels: number): RowBottom => ({ bottomPixels, isTriggered: false });

/** A row of a skill that the skill above it triggers, ending at these pixels. */
const triggeredRow = (bottomPixels: number): RowBottom => ({ bottomPixels, isTriggered: true });

describe('where each skill of the column ends', () => {
	it('is where its row ends when it triggers no skill', () => {
		expect(skillBottoms([skillRow(22), skillRow(44), skillRow(66)])).toEqual([22, 44, 66]);
		expect(skillBottoms([])).toEqual([]);
	});

	it('is where the last row it triggers ends, a skill before the last of the column with two', () => {
		const rows = [
			skillRow(22),
			triggeredRow(44),
			triggeredRow(66),
			skillRow(88),
			triggeredRow(110)
		];

		expect(skillBottoms(rows)).toEqual([66, 110]);
	});

	it('counts no triggered row above every skill', () => {
		expect(skillBottoms([triggeredRow(22), skillRow(44)])).toEqual([44]);
	});
});
