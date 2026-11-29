import { describe, expect, it } from 'vitest';
import { shownSkillCount } from './folded-skills.ts';

describe('the skills the column shows', () => {
	it('are all of them when they fit, the last one ending at the edge of the room', () => {
		expect(shownSkillCount([22, 66, 88], 88)).toBe(3);
		expect(shownSkillCount([], 0)).toBe(0);
	});

	it('are those that fit with the line of « and N more skills » under them', () => {
		expect(shownSkillCount([22, 66, 88, 110], 100)).toBe(2);
		expect(shownSkillCount([22, 44, 66, 88, 110], 88)).toBe(3);
	});

	it('are one at least, however small the room', () => {
		expect(shownSkillCount([22, 44, 66], 10)).toBe(1);
	});
});
