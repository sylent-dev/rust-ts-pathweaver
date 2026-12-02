// The rows of the skills at a level (specs.md, Skills; js/side-skills.js of the mock-up): the
// skills the core gives, each gem named from the game data, the skills a spirit gem triggers
// apart from its supports.

import type { ShownHeldLevels, MarkupText, ShownSkills, ShownSupport } from '#lib/core.ts';
import { gemName } from '#lib/game-data/names-of-ids.ts';
import { type GameDataState, loadedGameData } from '#lib/page/game-data.svelte.ts';
import { knownGem, type LookedUpGem, lookUpGem } from './looked-up-gem.ts';

/** A gem of a row: its entry, and what the game data say of it. */
export interface GemOfRow {
	/** The id of its gem, which tells it from the others of its row. */
	readonly id: string;
	/** Its name: the game's, or the end of its id when the game data don't know it or aren't there. */
	readonly name: string;
	/** What the game data say of it. */
	readonly lookedUp: LookedUpGem;
	/** The address of its icon, none without game data or when they give none. */
	readonly icon: string | undefined;
	/** Since when and until when it is held around the level: the words of its card. */
	readonly held: ShownHeldLevels;
	/** Whether it comes alone at the level: a support that comes with its skill isn't, its skill is. */
	readonly isNew: boolean;
	/** The note of its author with its markup, none without one. */
	readonly note: MarkupText | undefined;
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

/** A gem of an entry, named from the game data. */
export function gemOfRow(entry: ShownSupport, gameData: GameDataState): GemOfRow {
	const loaded = loadedGameData(gameData);
	return {
		id: entry.id,
		name: gemName(entry.id, loaded),
		lookedUp: lookUpGem(entry.id, gameData),
		icon: loaded?.gemIcon(entry.id),
		held: entry.held,
		isNew: entry.isNew,
		note: entry.note
	};
}

/** Whether a gem listed among the supports of a skill is a skill it triggers. */
function isTriggeredSkill(listedGem: GemOfRow): boolean {
	switch (knownGem(listedGem.lookedUp)?.kind) {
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
export function skillRows(shown: ShownSkills, gameData: GameDataState): SkillRow[] {
	return shown.skills.map((skill) => {
		const gems = skill.supports.map((support) => gemOfRow(support, gameData));
		return {
			skill: gemOfRow(skill, gameData),
			supports: gems.filter((gem) => !isTriggeredSkill(gem)),
			triggered: gems.filter(isTriggeredSkill)
		};
	});
}
