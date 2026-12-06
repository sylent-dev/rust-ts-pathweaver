// The art of the game a passive of the tree is drawn with (specs.md, Passive tree; GAME_FRAMES of
// js/tree-game.js of the mock-up): its frame, by its kind, by the builds the game offers it to and
// by whether the build has taken it, under the names the tree export gives the frames
// (`frames` of `PassiveSheets`).

import type { PassiveKind, PassiveOffer } from '#lib/core.ts';

/** The frames of a kind of passive: when the build hasn't taken it, and when it has. */
interface FramesOfAKind {
	notTaken: string;
	taken: string;
}

/** The frame of a small passive that isn't taken, which the art is measured by. */
export const SMALL_FRAME = 'PSSkillFrame';

/** The frames of a small passive of every build. */
const SMALL_FRAMES: FramesOfAKind = { notTaken: SMALL_FRAME, taken: 'PSSkillFrameActive' };

/** The frames of the start of an ascendancy, the same taken or not. */
const ASCENDANCY_START_FRAMES: FramesOfAKind = {
	notTaken: 'AscendancyStartNode',
	taken: 'AscendancyStartNode'
};

/**
 * The frames of a passive the game offers to every build, by its kind; none for the start of a
 * class, which keeps the shape of the style at every zoom.
 */
const FRAMES_OF_EVERY_BUILD: Readonly<Record<PassiveKind, FramesOfAKind | undefined>> = {
	small: SMALL_FRAMES,
	attribute: SMALL_FRAMES,
	notable: { notTaken: 'NotableFrameUnallocated', taken: 'NotableFrameAllocated' },
	keystone: { notTaken: 'KeystoneFrameUnallocated', taken: 'KeystoneFrameAllocated' },
	jewelSocket: { notTaken: 'JewelFrameUnallocated', taken: 'JewelFrameAllocated' },
	classStart: undefined,
	ascendancyStart: ASCENDANCY_START_FRAMES
};

/** The frames of a small passive of an ascendancy. */
const SMALL_FRAMES_OF_AN_ASCENDANCY: FramesOfAKind = {
	notTaken: 'AscendancyFrameNormalUnallocated',
	taken: 'AscendancyFrameNormalAllocated'
};

/**
 * The frames of a passive of an ascendancy, by its kind: those of the ascendancies for the kinds
 * the export has them for, those of every build for the others.
 */
const FRAMES_OF_AN_ASCENDANCY: Readonly<Record<PassiveKind, FramesOfAKind | undefined>> = {
	...FRAMES_OF_EVERY_BUILD,
	small: SMALL_FRAMES_OF_AN_ASCENDANCY,
	attribute: SMALL_FRAMES_OF_AN_ASCENDANCY,
	notable: {
		notTaken: 'AscendancyFrameNotableUnallocated',
		taken: 'AscendancyFrameNotableAllocated'
	}
};

/** The frames of a small passive the game offers to one ascendancy alone. */
const SMALL_FRAMES_OF_ONE_ASCENDANCY_ALONE: FramesOfAKind = {
	notTaken: 'OracleFrameUnallocated',
	taken: 'OracleFrameAllocated'
};

/**
 * The frames of a passive the game offers to one ascendancy alone, those of the Oracle in the
 * export at 0.5.5, by its kind: theirs for a small passive and a notable, those of every build for
 * the others.
 */
const FRAMES_OF_ONE_ASCENDANCY_ALONE: Readonly<Record<PassiveKind, FramesOfAKind | undefined>> = {
	...FRAMES_OF_EVERY_BUILD,
	small: SMALL_FRAMES_OF_ONE_ASCENDANCY_ALONE,
	attribute: SMALL_FRAMES_OF_ONE_ASCENDANCY_ALONE,
	notable: {
		notTaken: 'OracleFrameNotableUnallocated',
		taken: 'OracleFrameNotableAllocated'
	}
};

/** The frames of each kind of passive, by the builds the game offers it to. */
const FRAMES_BY_OFFER: Readonly<
	Record<PassiveOffer, Readonly<Record<PassiveKind, FramesOfAKind | undefined>>>
> = {
	everyBuild: FRAMES_OF_EVERY_BUILD,
	itsAscendancy: FRAMES_OF_AN_ASCENDANCY,
	oneAscendancyAlone: FRAMES_OF_ONE_ASCENDANCY_ALONE
};

/** Whether the build has taken a passive at the level, which its art shows. */
export type TakenOrNot = 'taken' | 'notTaken';

/**
 * The name of the frame a passive is drawn in, after its kind, the builds the game offers it to
 * and whether the build has taken it; none for a kind drawn as the shape of the style alone.
 */
export function frameNameOf(
	{ kind, offer }: { kind: PassiveKind; offer: PassiveOffer },
	takenOrNot: TakenOrNot
): string | undefined {
	return FRAMES_BY_OFFER[offer][kind]?.[takenOrNot];
}
