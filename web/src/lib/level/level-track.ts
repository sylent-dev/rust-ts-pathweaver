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
 * The level at a point of the track, from 0 at its left end to 1 at its right end, a point
 * outside it taken at the nearer end; not rounded: the state brings it back to a whole level
 * (`OpenBuilds.showLevel`).
 */
export function levelAtRatio(
	ratio: number,
	levels: Pick<TrackLevels, 'lowest' | 'highest'>
): number {
	const { lowest, highest } = levels;
	return lowest + Math.min(1, Math.max(0, ratio)) * (highest - lowest);
}

/** How many changes a level has, 0 where nothing changes. */
export function changesAt(level: number, levels: Pick<TrackLevels, 'counts'>): number {
	return levels.counts.find((count) => count.level === level)?.changes ?? 0;
}
