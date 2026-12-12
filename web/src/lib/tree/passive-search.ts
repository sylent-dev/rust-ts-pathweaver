// The search in the tree (`specs.md`, Passive tree): the passives drawn whose name or one stat
// holds the words typed, each word typed the start of a word of the line, the words in a row,
// whatever the case, the keywords of the game read as they are shown. A rule of the interface
// rather than of the core, which never reads the texts of the passives (docs/technical-choices.md,
// Search in the tree).

import type { DrawnPassive } from '#lib/core.ts';
import type { PassiveText } from '#lib/game-data/format.ts';
import { gameWords } from '#lib/game-data/game-words.ts';
import type { TakenAtLevel } from './taken-at-level.ts';

/** A run of letters or digits: a word, as the search reads a text, its other signs between words. */
const WORD = /[\p{L}\p{N}]+/gu;

/** The words of a text as the search reads them: its letters and digits, in lower case. */
function wordsOf(shownText: string): readonly string[] {
	return shownText.toLowerCase().match(WORD) ?? [];
}

/**
 * The words of a text typed in the field, in a row: none for a text without a letter nor a
 * digit, which searches nothing.
 */
export function searchedWords(typed: string): readonly string[] {
	return wordsOf(typed);
}

/**
 * Whether the words typed start words of a line, in a row: « crit hit » finds « Critical Hit »,
 * « fire res » « Fire Resistance », « bow » not « Crossbow » (the rule measured on the passives of
 * 1.0 against each word anywhere on the line, `specs.md`).
 */
function startsWordsInARow(typed: readonly string[], line: readonly string[]): boolean {
	for (let start = 0; start + typed.length <= line.length; start += 1) {
		if (typed.every((word, at) => line[start + at]?.startsWith(word) === true)) {
			return true;
		}
	}
	return false;
}

/** The kinds of the starts, of a class or of an ascendancy, which a search never finds (9a). */
const STARTS: ReadonlySet<DrawnPassive['kind']> = new Set(['classStart', 'ascendancyStart']);

/** The lines of a passive as words, by its texts: read once for every search of the page. */
const LINES_READ = new WeakMap<PassiveText, readonly (readonly string[])[]>();

/** The lines of a passive the search reads, as words: its name, then each of its stats. */
function linesOf(text: PassiveText): readonly (readonly string[])[] {
	let lines = LINES_READ.get(text);
	if (lines === undefined) {
		lines = [text.name, ...text.stats].map((line) => wordsOf(gameWords(line)));
		LINES_READ.set(text, lines);
	}
	return lines;
}

/**
 * The passives found among those the tree draws, by their place among them: those whose name or
 * one stat starts with the words of `typed`, in a row; none when it holds no word. A start, of a
 * class or of an ascendancy, is never found, nor a passive whose texts the game data don't have.
 */
export function passivesFound(
	passives: readonly Pick<DrawnPassive, 'kind' | 'textsId'>[],
	passiveText: (textsId: string) => PassiveText | undefined,
	typed: string
): ReadonlySet<number> {
	const words = searchedWords(typed);
	const found = new Set<number>();
	if (words.length === 0) {
		return found;
	}
	for (const [place, passive] of passives.entries()) {
		const text = STARTS.has(passive.kind) ? undefined : passiveText(passive.textsId);
		if (text !== undefined && linesOf(text).some((line) => startsWordsInARow(words, line))) {
			found.add(place);
		}
	}
	return found;
}

/** How many passives a search finds, which its field says (`specs.md`, Passive tree). */
export interface FoundCounts {
	/** Those the build takes, at the level or after it. */
	readonly inTheBuild: number;
	/** Those the tree draws for the build, taken or not. */
	readonly inTheTree: number;
}

/**
 * How many of the passives found the build takes, now or later, and how many the tree draws:
 * « 18 in the build · 249 in the tree ».
 */
export function foundCounts(found: ReadonlySet<number>, takenAtLevel: TakenAtLevel): FoundCounts {
	let inTheBuild = 0;
	for (const place of found) {
		if (takenAtLevel[place] !== undefined) {
			inTheBuild += 1;
		}
	}
	return { inTheBuild, inTheTree: found.size };
}
