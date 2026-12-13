// The stats of the passives a build has taken, added up line by line (`specs.md`, Passive tree):
// two lines add up when their texts, as the cards show them, are the same once each number is
// `#`. A rule of the interface rather than of the core, which never reads the texts of the
// passives (docs/technical-choices.md, The stats of the passives): it knows no stat of the game,
// only texts and three pairs of words.

import { gameWords } from '#lib/game-data/game-words.ts';

/** A number of a stat, as the game writes it: `12`, `0.25`, never signed. */
const NUMBER = /\d+(?:\.\d+)?/g;

/** What stands for each number in the text of a line, to compare it with others. */
const NUMBER_MARK = '#';

/**
 * The two ways a stat is written, one line: `read` the side a line added up is read in, `other`
 * a negative `read`, as Path of Building counts « reduced » (`specs.md`).
 */
interface Opposite {
	readonly read: RegExp;
	readonly readText: string;
	readonly other: RegExp;
	readonly otherText: string;
}

/** The pattern of a word of a text, alone, not inside another. */
function wholeWord(word: string): RegExp {
	return new RegExp(`\\b${word}\\b`);
}

/** A stat written with one word or with its opposite. */
function oppositeWords(read: string, other: string): Opposite {
	return { read: wholeWord(read), readText: read, other: wholeWord(other), otherText: other };
}

/** The stats written both ways, the words before the signs. */
const OPPOSITES: readonly Opposite[] = [
	oppositeWords('increased', 'reduced'),
	oppositeWords('faster', 'slower'),
	// « +#% to Fire Resistance » and « -#% to Fire Resistance ».
	{ read: /\+#/, readText: '+#', other: /-#/, otherText: '-#' }
];

/** A line whose numbers multiply rather than add up: each is shown as it is written. */
const MULTIPLIES = /#% (?:more|less)\b/;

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

/** How a line of a passive adds up with others. */
interface ReadStat {
	/** What it adds up with. */
	readonly key: string;
	/** Its text, each number `#`, the words of the side that reads it for an opposite. */
	readonly template: string;
	readonly numbers: readonly number[];
	/** How many of its first numbers add up: none for a line shown as it is written. */
	readonly addedCount: number;
	/** For a stat written both ways, its two ways. */
	readonly opposite: Opposite | undefined;
	/** Whether the line is written the other way: its number then counts negatively. */
	readonly isOtherWay: boolean;
}

/** The lines being added up, by their key, in the order they are first met. */
interface Sum {
	readonly read: ReadStat;
	/** The sums of the numbers that add up, signed; none for a line shown as it is written. */
	readonly sums: number[];
}

/**
 * A line of one number read as a stat written both ways, its template in the way that reads
 * it; as it is for a line of another stat.
 */
function readBothWays(template: string): Pick<ReadStat, 'template' | 'opposite' | 'isOtherWay'> {
	for (const opposite of OPPOSITES) {
		if (opposite.read.test(template)) {
			return { template, opposite, isOtherWay: false };
		}
		if (opposite.other.test(template)) {
			const readTemplate = template.replace(opposite.other, opposite.readText);
			return { template: readTemplate, opposite, isOtherWay: true };
		}
	}
	return { template, opposite: undefined, isOtherWay: false };
}

/** A line of a stat written one way only. */
const ONE_WAY = { opposite: undefined, isOtherWay: false } as const;

/**
 * How a line of a passive adds up, as its card shows it. `occurrence` tells apart the lines
 * shown as they are written: how many times the same text has been met, this one included.
 */
function readStat(shown: string, occurrence: (shown: string) => number): ReadStat {
	const numbers = (shown.match(NUMBER) ?? []).map(Number);
	const template = shown.replace(NUMBER, NUMBER_MARK);
	if (numbers.length === 0) {
		// Shown once, however many passives give it.
		return { key: template, template, numbers, addedCount: 0, ...ONE_WAY };
	}
	if (MULTIPLIES.test(template)) {
		const key = `${shown}\u0000${occurrence(shown)}`;
		return { key, template, numbers, addedCount: 0, ...ONE_WAY };
	}
	if (numbers.length === 1) {
		const read = readBothWays(template);
		return { key: read.template, numbers, addedCount: 1, ...read };
	}
	// Of several numbers: both of a range add up, else the first, the others a condition that
	// must be the same.
	const addedCount = RANGE.test(template) ? 2 : 1;
	const conditions = numbers.slice(addedCount);
	return {
		key: conditions.length === 0 ? template : `${template}\u0000${conditions.join(',')}`,
		template,
		numbers,
		addedCount,
		...ONE_WAY
	};
}

/** A number added up, as the game writes it: `0.58`, never `0.5800000000000001`. */
function shownNumber(value: number): string {
	return String(Math.round(value * 100) / 100);
}

/** The pieces of a template, each `#` one of the numbers, in their order. */
function piecesOf(template: string, numbers: readonly number[]): StatPiece[] {
	return template.split(NUMBER_MARK).flatMap((words, at): StatPiece[] => {
		const number = at === 0 ? undefined : numbers[at - 1];
		return [
			...(number === undefined ? [] : [{ kind: 'number' as const, text: shownNumber(number) }]),
			...(words === '' ? [] : [{ kind: 'words' as const, text: words }])
		];
	});
}

/** A line of the stats, its template and its numbers in their order. */
function statLine(key: string, template: string, numbers: readonly number[]): StatLine {
	const pieces = piecesOf(template, numbers);
	return { key, text: pieces.map((piece) => piece.text).join(''), pieces };
}

/** The line a sum shows; none for a stat written both ways whose sides cancel out. */
function lineOf({ read, sums }: Sum): StatLine | undefined {
	const { key, template, opposite } = read;
	if (read.addedCount === 0) {
		return statLine(key, template, read.numbers);
	}
	if (opposite === undefined) {
		return statLine(key, template, [...sums, ...read.numbers.slice(read.addedCount)]);
	}
	// A stat written both ways has one number, in the words of the larger side.
	const [net = 0] = sums;
	if (net === 0) {
		return undefined;
	}
	return net > 0
		? statLine(key, template, [net])
		: statLine(key, template.replace(opposite.read, opposite.otherText), [-net]);
}

/**
 * The stats of passives added up line by line (`specs.md`, Passive tree), each passive its
 * stats as the game data write them: the lines in the order they are first met, a stat written
 * both ways whose sides cancel out without a line.
 */
export function addedUp(statsOfEachPassive: Iterable<readonly string[]>): StatLine[] {
	const sums = new Map<string, Sum>();
	const occurrences = new Map<string, number>();
	const occurrence = (text: string): number => {
		const count = (occurrences.get(text) ?? 0) + 1;
		occurrences.set(text, count);
		return count;
	};
	for (const stats of statsOfEachPassive) {
		for (const stat of stats) {
			const read = readStat(gameWords(stat), occurrence);
			let sum = sums.get(read.key);
			if (sum === undefined) {
				sum = { read, sums: read.numbers.slice(0, read.addedCount).map(() => 0) };
				sums.set(read.key, sum);
			}
			const sign = read.isOtherWay ? -1 : 1;
			for (const [at, number] of read.numbers.slice(0, read.addedCount).entries()) {
				sum.sums[at] = (sum.sums[at] ?? 0) + sign * number;
			}
		}
	}
	return [...sums.values()].flatMap((sum) => lineOf(sum) ?? []);
}
