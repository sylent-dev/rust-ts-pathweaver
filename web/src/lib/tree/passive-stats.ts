// The stats of the passives a build has taken, added up line by line (`specs.md`, Passive tree):
// two lines add up when their texts, as the cards show them, are the same once each number is
// `#`. A rule of the interface rather than of the core, which never reads the texts of the
// passives (docs/technical-choices.md, The stats of the passives): it knows no stat of the game,
// only texts and three pairs of words.

import type { DrawnPassive, PassiveAtLevel, TakenIn } from '#lib/core.ts';
import type { PassiveText } from '#lib/game-data/format.ts';
import { gameWords } from '#lib/game-data/game-words.ts';
import type { WeaponSet } from '#lib/page/weapon-set.svelte.ts';

/** A number of a stat, as the game writes it: `12`, `0.25`, never signed. */
const NUMBER = /\d+(?:\.\d+)?/g;

/** What stands for each number in the text of a line, to compare it with others. */
const NUMBER_MARK = '#';

/** How many decimals a number added up keeps, as the game writes its numbers: `0.58`. */
const SHOWN_DECIMALS = 2;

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
	| { readonly kind: 'number'; readonly text: string };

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
 * A line of a passive as the rule reads it, by how it adds up with the others of its `key`: its
 * text as the card shows it, each number `#` (`template`).
 */
type ReadStat =
	| {
			/** Shown as it is written: without a number, once; of « more » or « less », each. */
			readonly kind: 'asWritten';
			readonly key: string;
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
	  };

/** A line being added up, from the first of its stats met. */
type LineTotal =
	| { readonly kind: 'asWritten'; readonly stat: Extract<ReadStat, { kind: 'asWritten' }> }
	| {
			readonly kind: 'added';
			readonly stat: Extract<ReadStat, { kind: 'added' }>;
			readonly totals: number[];
	  }
	| {
			readonly kind: 'twoWays';
			readonly stat: Extract<ReadStat, { kind: 'twoWays' }>;
			net: number;
	  };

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

/**
 * How a line of a passive adds up, as its card shows it. `occurrence` tells apart the lines
 * shown as they are written: how many times the same text has been met, this one included.
 */
function readStat(shown: string, occurrence: (shown: string) => number): ReadStat {
	const numbers = (shown.match(NUMBER) ?? []).map(Number);
	const template = shown.replace(NUMBER, NUMBER_MARK);
	if (numbers.length === 0) {
		// Shown once, however many passives give it.
		return { kind: 'asWritten', key: template, template, numbers };
	}
	if (MULTIPLYING_LINE.test(template)) {
		const key = `${shown}\u0000${occurrence(shown)}`;
		return { kind: 'asWritten', key, template, numbers };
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
			opposite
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
		conditions
	};
}

/** A number as it is shown, with no more than its decimals: `0.58`, never `0.5800000000000001`. */
function roundedAsShown(value: number): number {
	const scale = 10 ** SHOWN_DECIMALS;
	return Math.round(value * scale) / scale;
}

/** The pieces of a template, each `#` one of the numbers, in their order. */
function piecesOf(template: string, numbers: readonly number[]): StatPiece[] {
	return template.split(NUMBER_MARK).flatMap((words, at): StatPiece[] => {
		const number = at === 0 ? undefined : numbers[at - 1];
		return [
			...(number === undefined
				? []
				: [{ kind: 'number' as const, text: String(roundedAsShown(number)) }]),
			...(words === '' ? [] : [{ kind: 'words' as const, text: words }])
		];
	});
}

/** A line of the stats, its template and its numbers in their order. */
function statLine(key: string, template: string, numbers: readonly number[]): StatLine {
	const pieces = piecesOf(template, numbers);
	return { key, text: pieces.map((piece) => piece.text).join(''), pieces };
}

/**
 * A line being added up from its first stat, at zero: a kind added to `ReadStat` and not sorted
 * here leaves the function without a return, which stops the type check.
 */
function newTotal(stat: ReadStat): LineTotal {
	switch (stat.kind) {
		case 'asWritten':
			return { kind: stat.kind, stat };
		case 'added':
			return { kind: stat.kind, stat, totals: stat.added.map(() => 0) };
		case 'twoWays':
			return { kind: stat.kind, stat, net: 0 };
	}
}

/** Adds a stat to the line of its key, which is of its kind; a line shown as written adds nothing. */
function addTo(total: LineTotal, stat: ReadStat): void {
	if (total.kind === 'added' && stat.kind === 'added') {
		for (const [at, number] of stat.added.entries()) {
			total.totals[at] = (total.totals[at] ?? 0) + number;
		}
	} else if (total.kind === 'twoWays' && stat.kind === 'twoWays') {
		total.net += stat.signedNumber;
	}
}

/** The line a total shows; none for a stat written two ways whose sides cancel out once shown. */
function lineOf(total: LineTotal): StatLine | undefined {
	const { key, template } = total.stat;
	switch (total.kind) {
		case 'asWritten':
			return statLine(key, template, total.stat.numbers);
		case 'added':
			return statLine(key, template, [...total.totals, ...total.stat.conditions]);
		case 'twoWays': {
			// In the words of the larger side.
			const net = roundedAsShown(total.net);
			const { opposite } = total.stat;
			if (net === 0) {
				return undefined;
			}
			return net > 0
				? statLine(key, template, [net])
				: statLine(key, template.replace(opposite.positive, opposite.negativeWords), [-net]);
		}
		default:
			// A kind added to `LineTotal` and not sorted here stops the type check.
			total satisfies never;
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
	const occurrence = (text: string): number => {
		const count = (occurrences.get(text) ?? 0) + 1;
		occurrences.set(text, count);
		return count;
	};
	for (const stats of statsOfEachPassive) {
		for (const stat of stats) {
			const read = readStat(gameWords(stat), occurrence);
			let total = totals.get(read.key);
			if (total === undefined) {
				total = newTotal(read);
				totals.set(read.key, total);
			}
			addTo(total, read);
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
	/** New or changed since the level before: first, its numbers in the accent. */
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
