// The skills of the right column folded to the room it leaves them (specs.md, Window layout; 2j4,
// js/side-overflow.js of the mock-up): past it, the last skills fold, a skill with the rows it
// triggers, under « and N more skills ».

/** The height of the line of « and N more skills », in pixels, and of a row (SkillRows.svelte). */
export const MORE_SKILLS_LINE_PIXELS = 22;

/**
 * How many skills the column shows unfolded, from where the rows of each end (`skillBottoms`, in
 * pixels from the top of the room, a skill with the rows it triggers): all of them when they fit
 * in the room; else as many as fit with the line of « and N more skills » under them, one at
 * least.
 */
export function unfoldedSkillCount(skillBottoms: readonly number[], roomPixels: number): number {
	const lastBottom = skillBottoms.at(-1);
	if (lastBottom === undefined || lastBottom <= roomPixels) {
		return skillBottoms.length;
	}
	const fitting = skillBottoms.filter(
		(bottom) => bottom + MORE_SKILLS_LINE_PIXELS <= roomPixels
	).length;
	return Math.max(fitting, 1);
}

/** Where a row of the column ends, and whether it is a skill that the skill above it triggers. */
export interface RowBottom {
	/** Its bottom, in pixels from the top of the room. */
	readonly bottomPixels: number;
	readonly isTriggered: boolean;
}

/**
 * Where each skill ends, in pixels from the top of the room, as `unfoldedSkillCount` reads it: a
 * skill with the rows it triggers under it, from where each row of the column ends, in their
 * order; a triggered row above every skill belongs to none, and counts for none.
 */
export function skillBottoms(rows: Iterable<RowBottom>): number[] {
	const bottoms: number[] = [];
	for (const row of rows) {
		if (!row.isTriggered) {
			bottoms.push(row.bottomPixels);
		} else if (bottoms.length > 0) {
			bottoms[bottoms.length - 1] = row.bottomPixels;
		}
	}
	return bottoms;
}
