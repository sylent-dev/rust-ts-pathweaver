// The skills of the right column folded to the room it leaves them (specs.md, Window layout; 2j4,
// js/side-overflow.js of the mock-up): past it, the last skills fold, a skill with the rows it
// triggers, under « and N more skills ».

/** The height of the line of « and N more skills », in pixels, and of a row (SkillRows.svelte). */
export const MORE_SKILLS_LINE_PIXELS = 22;

/**
 * How many skills the column shows, from where the rows of each end (`skillBottoms`, in pixels
 * from the top of the room, a skill with the rows it triggers): all of them when they fit in the
 * room; else as many as fit with the line of « and N more skills » under them, one at least.
 */
export function shownSkillCount(skillBottoms: readonly number[], roomPixels: number): number {
	const lastBottom = skillBottoms.at(-1);
	if (lastBottom === undefined || lastBottom <= roomPixels) {
		return skillBottoms.length;
	}
	const fitting = skillBottoms.filter(
		(bottom) => bottom + MORE_SKILLS_LINE_PIXELS <= roomPixels
	).length;
	return Math.max(fitting, 1);
}
