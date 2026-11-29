// The rows of the skills at a level (specs.md, Skills; js/side-skills.js of the mock-up): the
// skills the core gives, each gem named from the game data, the skills a spirit gem triggers
// apart from its supports.

import type { ShownSkills, ShownSupport } from '#lib/core.ts';
import type { Gem } from '#lib/game-data/format.ts';
import type { GameData } from '#lib/game-data/game-data.ts';
import { idEnd } from '#lib/warnings/warning-lines.ts';

/** A gem of a row: its entry, and what the game data say of it. */
export interface GemOfRow {
	/** The id of its gem, which tells it from the others of its row. */
	readonly id: string;
	/** Its name: the game's, or the end of its id when the game data don't know it. */
	readonly name: string;
	/** What the game data say of it, none when they don't know it. */
	readonly gem: Gem | undefined;
	readonly isNew: boolean;
	/** The note of its author, none without one. */
	readonly note: string | undefined;
}

/** The row of a skill at a level. */
export interface SkillRow {
	readonly skill: GemOfRow;
	/** Its supports, in the order of the file: those the game data don't know among them. */
	readonly supports: readonly GemOfRow[];
	/**
	 * The skills it triggers, which the file lists among its supports (Comet under Cast on
	 * Critical), each a row under it, in the order of the file.
	 */
	readonly triggered: readonly GemOfRow[];
}

/** The gems the game data name, none until they are loaded. */
export type GemLookup = Pick<GameData, 'gem'> | undefined;

/** A gem of an entry, named from the game data. */
function gemOfRow(
	entry: Pick<ShownSupport, 'id' | 'isNew' | 'note'>,
	gameData: GemLookup
): GemOfRow {
	const gem = gameData?.gem(entry.id);
	return {
		id: entry.id,
		name: gem?.name ?? idEnd(entry.id),
		gem,
		isNew: entry.isNew,
		note: entry.note
	};
}

/** Whether a gem listed among the supports of a skill is a skill it triggers. */
function isTriggeredSkill(listedGem: GemOfRow): boolean {
	switch (listedGem.gem?.kind) {
		case 'skill':
		case 'spirit':
			return true;
		case 'support':
		case 'lineage':
		case undefined:
			return false;
	}
}

/** The rows of the skills of a level, in the order of the file. */
export function skillRows(shown: ShownSkills, gameData: GemLookup): SkillRow[] {
	return shown.skills.map((skill) => {
		const gems = skill.supports.map((support) => gemOfRow(support, gameData));
		return {
			skill: gemOfRow(skill, gameData),
			supports: gems.filter((gem) => !isTriggeredSkill(gem)),
			triggered: gems.filter(isTriggeredSkill)
		};
	});
}
