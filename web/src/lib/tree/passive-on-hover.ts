// What the card of a passive shows on hover (specs.md, Passive tree; hoverHtml of
// js/tree-hover.js of the mock-up): its words, from the game data and from what the core says of
// the build at the level, apart from the card that draws them (PassiveCard.svelte).

import type { ContentOfCard } from '#lib/cards/card-on-hover.svelte.ts';
import type { DrawnPassive, MarkupText, ShownPassiveOnItsCard, TakenIn } from '#lib/core.ts';
import type { PassiveText } from '#lib/game-data/format.ts';
import { gameWords } from '#lib/game-data/game-words.ts';
import { t } from '#lib/i18n.ts';

/**
 * The card of a passive: the passive drawn and its place among those drawn, what the core says of
 * it, its weapon sets.
 */
export interface PlacedPassiveCard extends ContentOfCard {
	/** Its place among the passives of `DrawnTree`, which the pointer stays on or leaves. */
	readonly drawnPlace: number;
	readonly passive: Pick<DrawnPassive, 'kind' | 'offer' | 'textsId'>;
	/** When the build takes it against the level, and the notes of the author on it. */
	readonly onItsCard: ShownPassiveOnItsCard;
	/** The weapon sets it is taken in, at the level or next; none for a passive not taken. */
	readonly weaponSets: TakenIn | undefined;
}

/** What the card of a passive says, without where it lies. */
export type PassiveCardContent = Omit<PlacedPassiveCard, 'position'>;

/** The words of the card of a passive. */
export interface PassiveCardWords {
	/** Its name. */
	readonly title: string;
	/** Its kind, after « Ascendancy » for a passive of the ascendancy. */
	readonly subtitle: string;
	/** Its stats, a line each, the links of the game taken off. */
	readonly stats: readonly string[];
	/** Its state at the level, and the weapon set it is taken in when it is of one alone. */
	readonly state: string;
	/** The notes of the author on the entries that take it there. */
	readonly notes: readonly MarkupText[];
	/** How many notes come after them, which the core didn't send. */
	readonly moreNotes: number;
}

/** The weapon set a passive is of alone, in the words of its card; none when shared. */
function weaponSetWords(weaponSets: TakenIn | undefined): string | undefined {
	switch (weaponSets) {
		case 'firstSetAlone':
			return t('weapon-set-name', { set: 1 });
		case 'secondSetAlone':
			return t('weapon-set-name', { set: 2 });
		case 'bothSets':
		case undefined:
			return undefined;
		default:
			// A value added to `TakenIn` and not named here stops the type check.
			weaponSets satisfies never;
			return undefined;
	}
}

/** Its state at the level, as its card says it. */
function stateWords(onItsCard: ShownPassiveOnItsCard): string {
	switch (onItsCard.kind) {
		case 'takenSince':
			return t('tree-card-taken', { level: onItsCard.level });
		case 'takenLater':
			return t('tree-card-taken-later', { level: onItsCard.level });
		case 'notTaken':
			return t('tree-card-not-taken');
		default:
			onItsCard satisfies never;
			return '';
	}
}

/**
 * The words of the card of a passive, its texts in the game data (none when they don't have
 * them, the card then named by the id of its texts).
 */
export function passiveCardWords(
	{ passive, onItsCard, weaponSets }: PassiveCardContent,
	text: PassiveText | undefined
): PassiveCardWords {
	const kind = t('tree-card-kind', { kind: passive.kind });
	const separator = t('cards-separator');
	const setWords = weaponSetWords(weaponSets);
	const notes = onItsCard.kind === 'notTaken' ? undefined : onItsCard.authorNotes;
	return {
		title: text === undefined ? passive.textsId : gameWords(text.name),
		subtitle:
			passive.offer === 'itsAscendancy'
				? `${t('tree-card-of-the-ascendancy')}${separator}${kind}`
				: kind,
		stats: (text?.stats ?? []).map(gameWords),
		state: [stateWords(onItsCard), setWords].filter((words) => words !== undefined).join(separator),
		notes: notes?.notes ?? [],
		moreNotes: notes?.more ?? 0
	};
}
