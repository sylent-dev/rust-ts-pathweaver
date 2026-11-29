// Where the levels of a build sit on the track of the level band (specs.md, Window layout): from
// the lowest level its entries cover, at the left end, to the highest, at the right end.

import type { OpenedBuild } from '#lib/core.ts';

/** The levels of a build, as the band reads them. */
export type TrackLevels = OpenedBuild['levels'];

/**
 * Where a level sits on the track, in percent of its length from the left end: a build that
 * covers a single level has it at the left end.
 */
export function levelPercent(
	level: number,
	levels: Pick<TrackLevels, 'lowest' | 'highest'>
): number {
	const { lowest, highest } = levels;
	return ((level - lowest) / Math.max(1, highest - lowest)) * 100;
}

/**
 * The whole level nearest to a point of the track, from 0 at its left end to 1 at its right end,
 * a point outside it taken at the nearer end.
 */
export function levelAtRatio(
	ratio: number,
	levels: Pick<TrackLevels, 'lowest' | 'highest'>
): number {
	const { lowest, highest } = levels;
	return Math.round(lowest + Math.min(1, Math.max(0, ratio)) * (highest - lowest));
}

/** How long the tail of the dragged cursor grows at most, in pixels (2g2, the owner, 2026-11-19). */
const LONGEST_TAIL_PIXELS = 72;

/**
 * Where the tail of the dragged cursor starts, in percent of the track, when the cursor has just
 * stepped from one place to another: behind it, three times as long as the step, so longer as
 * it goes faster, up to 72 pixels.
 */
export function tailStart(fromPercent: number, toPercent: number, trackPixels: number): number {
	const step = toPercent - fromPercent;
	const longest = (LONGEST_TAIL_PIXELS / Math.max(1, trackPixels)) * 100;
	return toPercent - Math.sign(step) * Math.min(longest, Math.abs(step) * 3);
}

/** A box drawn on the page, in pixels, as `getBoundingClientRect` gives it. */
export type Box = Pick<DOMRect, 'left' | 'right' | 'top' | 'bottom'>;

/**
 * Whether the cursor covers words of the track (the level at an end, the words of a snapshot),
 * or touches them: the cursor at rest, a pixel over the levels at the ends, covers neither.
 */
export function covers(cursor: Box, words: Box): boolean {
	return (
		cursor.right > words.left - 1 &&
		cursor.left < words.right + 1 &&
		cursor.bottom > words.top - 1 &&
		cursor.top < words.bottom + 1
	);
}

/** How many changes a level has, 0 where nothing changes. */
export function changesAt(level: number, levels: Pick<TrackLevels, 'changeCounts'>): number {
	return levels.changeCounts.find((count) => count.level === level)?.changeCount ?? 0;
}
