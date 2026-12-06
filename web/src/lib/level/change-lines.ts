// The lines of the window of « N changes » (specs.md, Window layout; js/level-changes.js of the
// mock-up): a line a change of the core, in its order, with its sign, its category, its name and
// what it hangs on, the notes of its author, and the tab that shows it.

import type {
	HintedItem,
	LevelChange,
	PassivesGroup,
	MarkupText,
	ShownAuthorNotes,
	SlotHint
} from '#lib/core.ts';
import { t } from '#lib/i18n.ts';
import type { BuildTab } from '#lib/page/build-tab.svelte.ts';
import { gemName } from '#lib/game-data/names-of-ids.ts';
import { isHintedUnique } from '#lib/inventory/slot-words.ts';
import { type GameDataState, loadedGameData } from '#lib/page/game-data.svelte.ts';

/** What a change does, its sign: comes (+), replaces another (⇄), goes (−), or a note set again. */
export type ChangeSign = 'added' | 'replaced' | 'gone' | 'note';

/** The category of a change, written on every line so that a line reads alone. */
export type ChangeCategory = 'skill' | 'support' | 'passive' | 'gear' | 'note';

/** A line of the window. */
export interface ChangeLine {
	sign: ChangeSign;
	category: ChangeCategory;
	/** Its name, in semi-bold: a gem, an item, a number of passives. */
	name: string;
	/** Words after its name, in the weight of the text: the weapon set of passives taken. */
	nameEnd?: string;
	/** Whether the item it names is a unique, said small after its name. */
	isUnique?: boolean;
	/** What it hangs on, at its right, in grey; none when it hangs on nothing. */
	detail: string | undefined;
	/** The gem it names, whose mark is before its name: a skill or a support that comes or goes. */
	gem?: GemOfLine;
	/** The notes of the author on the gem it names, which the card of its mark shows; none without one. */
	authorNotes?: AuthorNotesOfLine;
	/** Where a click leads: the tab that shows its change. */
	leadsTo: LeadsTo;
}

/**
 * The tab that shows a change: a line of the gear also leads to the hint it names, which the
 * Inventory tab shows in its box.
 */
export type LeadsTo =
	{ tab: Exclude<BuildTab, 'inventory'> } | { tab: 'inventory'; hint: SlotHint };

/** The gem of a line, by its ids. */
export interface GemOfLine {
	id: string;
	/** The skill it is in the row of: the skill it supports, its own id for a skill. */
	skillId: string;
}

/** The notes of the author on the gem of a line, the card of its mark naming the gem by the name of the line. */
export interface AuthorNotesOfLine {
	/** Where the gem is: the name of the skill of a support, none for a skill. */
	place: string | undefined;
	/** At least one, in the order of the file: the first hundred, which the core sends. */
	notes: readonly MarkupText[];
	/** How many notes come after them, not sent. */
	more: number;
}

/** The name of a gem of an id, from the game data; the end of its id while they aren't there or don't know it. */
export type GemName = (id: string) => string;

/** The names of the gems as the load of the game data stands. */
export function gemNameIn(gameData: GameDataState): GemName {
	const loaded = loadedGameData(gameData);
	return (id) => gemName(id, loaded);
}

/** The lines of the changes of a level, in the order of the core. */
export function changeLines(changes: readonly LevelChange[], gemName: GemName): ChangeLine[] {
	return changes.map((change) => changeLine(change, gemName));
}

function changeLine(change: LevelChange, gemName: GemName): ChangeLine {
	switch (change.kind) {
		case 'skillAdded':
			return {
				...gemLine('added', 'skill', gemName(change.id)),
				gem: skillGem(change.id),
				...authorNotesOf(change.authorNotes, undefined),
				detail:
					change.supportCount === 0
						? undefined
						: t('changes-with-supports', { count: change.supportCount })
			};
		case 'skillRemoved':
			return {
				...gemLine('gone', 'skill', gemName(change.id)),
				gem: skillGem(change.id),
				detail: undefined
			};
		case 'supportAdded':
			return {
				...gemLine('added', 'support', gemName(change.id)),
				gem: { id: change.id, skillId: change.skill },
				...authorNotesOf(change.authorNotes, gemName(change.skill)),
				detail: t('changes-on-skill', { skill: gemName(change.skill) })
			};
		case 'supportRemoved':
			return {
				...gemLine('gone', 'support', gemName(change.id)),
				gem: { id: change.id, skillId: change.skill },
				detail: t('changes-off-skill', { skill: gemName(change.skill) })
			};
		case 'passivesTaken':
			return {
				...passivesLine('added', change.passiveCount),
				...nameEndOf(change.group),
				detail: undefined
			};
		case 'passivesGivenBack':
			return { ...passivesLine('gone', change.passiveCount), detail: t('changes-given-back') };
		case 'hintAdded':
			return { ...hintLine('added', change.hint), detail: slotName(change.hint.slot) };
		case 'hintReplaced':
			return {
				...hintLine('replaced', change.hint),
				detail: t('changes-for-item', {
					slot: slotName(change.hint.slot),
					item: itemName(change.before)
				})
			};
		case 'hintRemoved':
			return { ...hintLine('gone', change.hint), detail: slotName(change.hint.slot) };
		case 'skillNoteChanged':
			return {
				...gemLine('note', 'note', gemName(change.id)),
				...authorNotesOf(change.authorNotes, undefined),
				detail: t('changes-new-note')
			};
		case 'supportNoteChanged':
			return {
				...gemLine('note', 'note', gemName(change.id)),
				...authorNotesOf(change.authorNotes, gemName(change.skill)),
				detail: t('changes-new-note-on-skill', { skill: gemName(change.skill) })
			};
		case 'hintTextChanged':
			return {
				sign: 'note',
				category: 'note',
				name: itemName(change.hint.item),
				detail: t('changes-new-text', { slot: slotName(change.hint.slot) }),
				leadsTo: { tab: 'inventory', hint: change.hint }
			};
	}
}

/** A line of a gem, or of its note, which the Skills tab shows. */
function gemLine(
	sign: ChangeSign,
	category: ChangeCategory,
	name: string
): Omit<ChangeLine, 'detail'> {
	return { sign, category, name, leadsTo: { tab: 'skills' } };
}

/** The gem of a line of a skill, in its own row. */
function skillGem(id: string): GemOfLine {
	return { id, skillId: id };
}

/** The notes of the author on a gem at `place`, nothing without one. */
function authorNotesOf(
	{ notes, more }: ShownAuthorNotes,
	place: string | undefined
): Pick<ChangeLine, 'authorNotes'> {
	return notes.length === 0 ? {} : { authorNotes: { place, notes, more } };
}

/** A line of passives, which the tree shows. */
function passivesLine(sign: ChangeSign, count: number): Omit<ChangeLine, 'detail'> {
	return {
		sign,
		category: 'passive',
		name: t('changes-passives', { count }),
		leadsTo: { tab: 'tree' }
	};
}

/** After passives taken, their group: nothing for those of both weapon sets. */
function nameEndOf(group: PassivesGroup): Pick<ChangeLine, 'nameEnd'> {
	switch (group) {
		case 'shared':
			return {};
		case 'first':
			return { nameEnd: t('changes-of-set-i') };
		case 'second':
			return { nameEnd: t('changes-of-set-ii') };
		case 'ascendancy':
			return { nameEnd: t('changes-of-the-ascendancy') };
	}
}

/** A line of a hint, or of its text, which the Inventory tab shows. */
function hintLine(sign: ChangeSign, hint: SlotHint): Omit<ChangeLine, 'detail'> {
	return {
		sign,
		category: 'gear',
		name: itemName(hint.item),
		isUnique: isHintedUnique(hint.item),
		leadsTo: { tab: 'inventory', hint }
	};
}

/** The name of the item a hint names, « a hint » when it names none. */
function itemName(item: HintedItem): string {
	return item.kind === 'unnamed' ? t('changes-a-hint') : item.name;
}

/** The name of a slot of the inventory, from its id. */
function slotName(slot: string): string {
	return t('slot-name', { slot });
}
