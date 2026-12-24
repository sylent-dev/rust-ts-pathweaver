// The stats of the passives a build has taken, added up line by line (`specs.md`, Passive tree):
// two lines add up when their texts, as the cards show them, are the same once each number is
// `#`. A rule of the interface rather than of the core, which never reads the texts of the
// passives (docs/technical-choices.md, The stats of the passives): it knows no stat of the game,
// only texts and three pairs of words.

import type { DrawnPassive, PassiveAtLevel, TakenIn } from '#lib/core.ts';
import type { PassiveText } from '#lib/game-data/format.ts';
import { gameWords } from '#lib/game-data/game-words.ts';
import type { WeaponSet } from '#lib/page/weapon-set.svelte.ts';
import { isBadForThePlayer, sentencesOf } from './bad-stats.ts';

/** A number of a stat, as the game writes it: `12`, `0.25`, never signed. */
const NUMBER = /\d+(?:\.\d+)?/g;

/** What stands for each number in the text of a line, to compare it with others. */
const NUMBER_MARK = '#';

/**
 * A stat written two ways, one line: a « reduced » a negative « increased », as Path of Building
 * counts them (`specs.md`); the line added up is read on the positive side.
 */
interface Opposite {
	readonly positive: RegExp;
	readonly positiveWords: string;
	readonly negative: RegExp;
	readonly negativeWords: string;
}

/** The pattern of a word of a text, alone, not inside another. */
function wholeWord(word: string): RegExp {
	return new RegExp(`\\b${word}\\b`);
}

/** A stat written with a word or with its opposite. */
function oppositeWords(positiveWords: string, negativeWords: string): Opposite {
	return {
		positive: wholeWord(positiveWords),
		positiveWords,
		negative: wholeWord(negativeWords),
		negativeWords
	};
}

/** The stats written two ways, the words before the signs. */
const OPPOSITES: readonly Opposite[] = [
	oppositeWords('increased', 'reduced'),
	oppositeWords('faster', 'slower'),
	// « +#% to Fire Resistance » and « -#% to Fire Resistance ».
	{ positive: /\+#/, positiveWords: '+#', negative: /-#/, negativeWords: '-#' }
];

/** A line whose numbers multiply rather than add up: each is shown as it is written. */
const MULTIPLYING_LINE = /#% (?:more|less)\b/;

/** A range, whose two numbers both add up: « Adds # to # Lightning damage ». */
const RANGE = /# to #/;

/** A piece of the text of a line added up: words, or a number the panel marks. */
export type StatPiece =
	| { readonly kind: 'words'; readonly text: string }
	| {
			readonly kind: 'number';
			readonly text: string;
			/** In a sentence bad for the player, whatever its words (bad-stats.ts). */
			readonly isBad: boolean;
	  };

/** A line of the stats added up. */
export interface StatLine {
	/** What it adds up with: the same for the same line at another level, its numbers aside. */
	readonly key: string;
	/** Its text, as it is shown. */
	readonly text: string;
	/** Its text in pieces, its numbers apart. */
	readonly pieces: readonly StatPiece[];
}

/**
 * A line of a passive as the rule reads it, one kind per case of `specs.md`: its text as the card
 * shows it, each number `#` (`template`), what it adds up with (`key`, `lineKey`), and the most
 * decimals it writes a number with (`decimals`). A key never holds two kinds: a line without a
 * number has none in its key, a line of one number written two ways is never `added`, and each
 * line of « more » or « less » takes a line of its own.
 */
type ReadStat = { readonly decimals: number } & (
	| {
			/** Without a number: shown once, however many passives give it. */
			readonly kind: 'once';
			readonly key: string;
			readonly template: string;
	  }
	| {
			/** « #% more » or « #% less », which multiply: each shown as it is written. */
			readonly kind: 'eachShown';
			/** Its text, as it is shown. */
			readonly text: string;
			readonly template: string;
			readonly numbers: readonly number[];
	  }
	| {
			/** Its first number added up, both of a range, the others a condition kept as is. */
			readonly kind: 'added';
			readonly key: string;
			readonly template: string;
			readonly added: readonly number[];
			readonly conditions: readonly number[];
	  }
	| {
			/** A stat written two ways, its one number signed, its template on the positive side. */
			readonly kind: 'twoWays';
			readonly key: string;
			readonly template: string;
			readonly signedNumber: number;
			readonly opposite: Opposite;
	  }
);

/**
 * A line being added up: the first of its stats met, the sums of the numbers it adds up, and the
 * most decimals its stats write a number with, which the sums are shown with.
 */
interface LineTotal {
	readonly key: string;
	readonly stat: ReadStat;
	readonly sums: number[];
	decimals: number;
}

/**
 * A line of one number read as a stat written two ways: its template on the positive side, and
 * whether it was written on the negative one; none for a line of another stat.
 */
function onThePositiveSide(
	template: string
): { template: string; opposite: Opposite; isNegative: boolean } | undefined {
	for (const opposite of OPPOSITES) {
		if (opposite.positive.test(template)) {
			return { template, opposite, isNegative: false };
		}
		if (opposite.negative.test(template)) {
			const positiveTemplate = template.replace(opposite.negative, opposite.positiveWords);
			return { template: positiveTemplate, opposite, isNegative: true };
		}
	}
	return undefined;
}

/** The most decimals of numbers as they are written: 3 for `0.125` and `0.25`. */
function decimalsOf(written: readonly string[]): number {
	return Math.max(0, ...written.map((number) => number.split('.')[1]?.length ?? 0));
}

/** The text of a line, as its card shows it, with each number `#`. */
export function templateOf(shown: string): string {
	return shown.replace(NUMBER, NUMBER_MARK);
}

/** How a line of a passive adds up, as its card shows it. */
function readStat(shown: string): ReadStat {
	const written = shown.match(NUMBER) ?? [];
	const numbers = written.map(Number);
	const decimals = decimalsOf(written);
	const template = templateOf(shown);
	if (numbers.length === 0) {
		return { kind: 'once', key: template, template, decimals };
	}
	if (MULTIPLYING_LINE.test(template)) {
		return { kind: 'eachShown', text: shown, template, numbers, decimals };
	}
	const [first = 0] = numbers;
	const twoWays = numbers.length === 1 ? onThePositiveSide(template) : undefined;
	if (twoWays !== undefined) {
		const signedNumber = twoWays.isNegative ? -first : first;
		const { opposite } = twoWays;
		return {
			kind: 'twoWays',
			key: twoWays.template,
			template: twoWays.template,
			signedNumber,
			opposite,
			decimals
		};
	}
	// Both numbers of a range add up, else the first, the others a condition that must be the
	// same.
	const addedCount = RANGE.test(template) ? 2 : 1;
	const conditions = numbers.slice(addedCount);
	return {
		kind: 'added',
		key: conditions.length === 0 ? template : `${template}\u0000${conditions.join(',')}`,
		template,
		added: numbers.slice(0, addedCount),
		conditions,
		decimals
	};
}

/**
 * The key of the line a stat adds up with: its own, but for a line of « more » or « less », of
 * its own each time its text is met, which counts it in `occurrences`, by its text.
 */
function lineKey(stat: ReadStat, occurrences: Map<string, number>): string {
	switch (stat.kind) {
		case 'once':
		case 'added':
		case 'twoWays':
			return stat.key;
		case 'eachShown': {
			const occurrence = (occurrences.get(stat.text) ?? 0) + 1;
			occurrences.set(stat.text, occurrence);
			return `${stat.text}\u0000${String(occurrence)}`;
		}
		default:
			// A kind added to `ReadStat` and not sorted here stops the type check.
			stat satisfies never;
			return '';
	}
}

/** The numbers a stat adds to its line: none for a line shown as it is written. */
function addedNumbers(stat: ReadStat): readonly number[] {
	switch (stat.kind) {
		case 'once':
		case 'eachShown':
			return [];
		case 'added':
			return stat.added;
		case 'twoWays':
			return [stat.signedNumber];
		default:
			// A kind added to `ReadStat` and not sorted here stops the type check.
			stat satisfies never;
			return [];
	}
}

/**
 * A sum with the decimals of the numbers it adds: `0.58` for 0.25 and 0.33, never
 * `0.5800000000000001`.
 */
function roundedTo(sum: number, decimals: number): number {
	const scale = 10 ** decimals;
	return Math.round(sum * scale) / scale;
}

/** The pieces of a template, each `#` one of the numbers, in their order. */
function piecesOf(template: string, numbers: readonly number[]): StatPiece[] {
	const numbersLeft = numbers.values();
	return sentencesOf(template).flatMap((sentence) => {
		const isBad = isBadForThePlayer(sentence);
		return sentence.split(NUMBER_MARK).flatMap((words, at): StatPiece[] => {
			const number = at === 0 ? undefined : numbersLeft.next().value;
			return [
				...(number === undefined ? [] : [{ kind: 'number' as const, text: String(number), isBad }]),
				...(words === '' ? [] : [{ kind: 'words' as const, text: words }])
			];
		});
	});
}

/** A line of the stats, its template and its numbers in their order. */
function statLine(key: string, template: string, numbers: readonly number[]): StatLine {
	const pieces = piecesOf(template, numbers);
	return { key, text: pieces.map((piece) => piece.text).join(''), pieces };
}

/** The line a total shows; none for a stat written two ways whose sides cancel out once shown. */
function lineOf({ key, stat, sums, decimals }: LineTotal): StatLine | undefined {
	switch (stat.kind) {
		case 'once':
			return statLine(key, stat.template, []);
		case 'eachShown':
			return statLine(key, stat.template, stat.numbers);
		case 'added': {
			const shownSums = sums.map((sum) => roundedTo(sum, decimals));
			return statLine(key, stat.template, [...shownSums, ...stat.conditions]);
		}
		case 'twoWays': {
			// In the words of the larger side.
			const [sum = 0] = sums;
			const net = roundedTo(sum, decimals);
			const { opposite } = stat;
			if (net === 0) {
				return undefined;
			}
			return net > 0
				? statLine(key, stat.template, [net])
				: statLine(key, stat.template.replace(opposite.positive, opposite.negativeWords), [-net]);
		}
		default:
			// A kind added to `ReadStat` and not sorted here stops the type check.
			stat satisfies never;
			return undefined;
	}
}

/**
 * The stats of passives added up line by line (`specs.md`, Passive tree), each passive its
 * stats as the game data write them: the lines in the order they are first met, a stat written
 * two ways whose sides cancel out without a line.
 */
export function addedUp(statsOfEachPassive: Iterable<readonly string[]>): StatLine[] {
	const totals = new Map<string, LineTotal>();
	const occurrences = new Map<string, number>();
	for (const stats of statsOfEachPassive) {
		for (const text of stats) {
			const stat = readStat(gameWords(text));
			const key = lineKey(stat, occurrences);
			const total = totals.get(key);
			if (total === undefined) {
				totals.set(key, { key, stat, sums: [...addedNumbers(stat)], decimals: stat.decimals });
				continue;
			}
			total.decimals = Math.max(total.decimals, stat.decimals);
			for (const [at, number] of addedNumbers(stat).entries()) {
				total.sums[at] = (total.sums[at] ?? 0) + number;
			}
		}
	}
	return [...totals.values()].flatMap((total) => lineOf(total) ?? []);
}

/** The stats of the passives a build has taken at a level, in a weapon set. */
export interface StatsAtLevel {
	/** How many passives it has taken there, the shared ones and those of the set. */
	readonly passiveCount: number;
	readonly lines: readonly StatLine[];
}

/** Whether a passive taken in these sets counts in a weapon set: shared, or of that set. */
function isOfTheSet(weaponSets: TakenIn, weaponSet: WeaponSet): boolean {
	switch (weaponSets) {
		case 'bothSets':
			return true;
		case 'firstSetAlone':
			return weaponSet === 1;
		case 'secondSetAlone':
			return weaponSet === 2;
		default:
			// A value added to `TakenIn` and not sorted here stops the type check.
			weaponSets satisfies never;
			return false;
	}
}

/**
 * The stats of the passives a build has taken at a level in a weapon set, the shared ones and
 * those of the set, added up: the lines in the order they are first taken, by the level of the
 * passive that first gives them, then the order of the tree (`specs.md`, Passive tree). A
 * passive whose texts the game data don't have adds nothing.
 */
export function statsAtLevel(
	atLevel: readonly PassiveAtLevel[],
	weaponSet: WeaponSet,
	passives: readonly Pick<DrawnPassive, 'textsId'>[],
	passiveText: (textsId: string) => PassiveText | undefined
): StatsAtLevel {
	// Held at the level: those taken later have no level they are held since.
	const taken = atLevel
		.flatMap(({ drawnPlace, weaponSets, heldSince }) =>
			heldSince !== undefined && isOfTheSet(weaponSets, weaponSet)
				? [{ drawnPlace, heldSince }]
				: []
		)
		.sort((one, other) => one.heldSince - other.heldSince || one.drawnPlace - other.drawnPlace);
	const statsOfEachPassive = taken.map(({ drawnPlace }) => {
		const textsId = passives[drawnPlace]?.textsId;
		return (textsId === undefined ? undefined : passiveText(textsId)?.stats) ?? [];
	});
	return { passiveCount: taken.length, lines: addedUp(statsOfEachPassive) };
}

/** A line of the stats as the panel shows it. */
export interface ShownStatLine extends StatLine {
	/** New or changed since the level before: first, its numbers marked. */
	readonly isChanged: boolean;
}

/**
 * The lines of the stats at a level, those new or changed since the lines of the level before
 * first, each part in its order; none changed without a level before, at the first level.
 */
export function changedFirst(
	lines: readonly StatLine[],
	linesBefore: readonly StatLine[] | undefined
): ShownStatLine[] {
	const before = new Map(linesBefore?.map((line) => [line.key, line.text]));
	const shown = lines.map((line) => ({
		...line,
		isChanged: linesBefore !== undefined && before.get(line.key) !== line.text
	}));
	return [...shown.filter((line) => line.isChanged), ...shown.filter((line) => !line.isChanged)];
}
