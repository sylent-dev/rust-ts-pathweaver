// How each passive and each link of the tree shows at the level (specs.md, Passive tree), read
// by the drawing (tree-drawing.ts) and by the pointer (tree-hover.ts): the look of a passive
// after the way the build takes it (dimmed, faded or lit), the group of a link after its two
// passives, and the frame and the radius a passive is drawn at, at a view.

import type {
	DrawnPassive,
	DrawnTree,
	PassiveAtLevel,
	PassiveKind,
	TakenIn,
	TreeAtLevel
} from '#lib/core.ts';
import type { PassiveSheets, Rectangle } from '#lib/game-data/format.ts';
import { frameNameOf, SMALL_FRAME } from './tree-art.ts';
import type { TreeView } from './tree-view.ts';

/**
 * How the build takes each passive drawn at the level, by its place among them: none for one it
 * doesn't take, before nor after.
 */
export type TakenAtLevel = readonly (PassiveAtLevel | undefined)[];

/** How a passive or a link shows at the level, from the weakest to the strongest. */
export const LOOKS = ['dimmed', 'faded', 'lit'] as const;

/** Not taken (dimmed), taken later (faded) or taken (lit). */
export type Look = (typeof LOOKS)[number];

/** The weapon sets a link is drawn in the colour of. */
type LinkSet = 'shared' | 'firstSet' | 'secondSet';

/**
 * The art replaces the shapes once the frame of a small passive is this many pixels wide
 * (`specs.md`, Passive tree; 2i, the owner, 2026-11-19).
 */
const ART_FROM_FRAME_PIXELS = 2;

/** The radius of the shape of each kind of passive, in units of the tree (js/tree.js). */
const SHAPE_RADIUS: Readonly<Record<PassiveKind, number>> = {
	small: 26,
	attribute: 26,
	notable: 40,
	keystone: 58,
	jewelSocket: 38,
	classStart: 52,
	ascendancyStart: 52
};

/** The smallest radius of a shape, in pixels, so that a passive stays a dot from afar. */
const SMALLEST_SHAPE_RADIUS_PIXELS = 1.5;

/** How the build takes each passive drawn at the level, by its place among them. */
export function takenAtLevelOf(drawn: DrawnTree, atLevel: TreeAtLevel): TakenAtLevel {
	const takenAtLevel: (PassiveAtLevel | undefined)[] = drawn.passives.map(() => undefined);
	for (const passive of atLevel.passives) {
		takenAtLevel[passive.drawnPlace] = passive;
	}
	return takenAtLevel;
}

/** How a passive shows at the level, after the way the build takes it. */
export function lookOf(taken: PassiveAtLevel | undefined): Look {
	const state = taken?.state;
	switch (state) {
		case undefined:
			return 'dimmed';
		case 'takenLater':
			return 'faded';
		case 'taken':
		case 'newlyTaken':
			return 'lit';
		default:
			state satisfies never;
			return 'dimmed';
	}
}

/** The weaker of two looks, which a link between two passives shows. */
function weakerLook(first: Look, second: Look): Look {
	return LOOKS.indexOf(first) < LOOKS.indexOf(second) ? first : second;
}

/** The weapon sets a passive is taken in, as the bits of set I and of set II. */
const SET_BITS: Readonly<Record<TakenIn, number>> = {
	bothSets: 0b11,
	firstSetAlone: 0b01,
	secondSetAlone: 0b10
};

/**
 * The weapon set of a link between two passives taken, now or later: the one both are taken in,
 * the link shared when they share both or none (a passive of set I beside one of set II).
 */
function setOfLink(first: TakenIn, second: TakenIn): LinkSet {
	switch (SET_BITS[first] & SET_BITS[second]) {
		case SET_BITS.firstSetAlone:
			return 'firstSet';
		case SET_BITS.secondSetAlone:
			return 'secondSet';
		default:
			return 'shared';
	}
}

/** The groups of links in the order they are drawn, each one path: the strongest over the others. */
export const LINK_GROUPS = [
	'dimmed',
	'faded shared',
	'faded firstSet',
	'faded secondSet',
	'lit shared',
	'lit firstSet',
	'lit secondSet'
] as const;

/** A group of links that share a stroke. */
export type LinkGroup = (typeof LINK_GROUPS)[number];

/** The group a link is drawn in, after how the build takes its two passives. */
export function groupOfLink(
	first: PassiveAtLevel | undefined,
	second: PassiveAtLevel | undefined
): LinkGroup {
	if (first === undefined || second === undefined) {
		return 'dimmed';
	}
	const look = weakerLook(lookOf(first), lookOf(second));
	return look === 'dimmed' ? 'dimmed' : `${look} ${setOfLink(first.weaponSets, second.weaponSets)}`;
}

/** The radius of the shape of a passive of this kind, in pixels, never smaller than a dot. */
function shapeRadiusPixels(kind: PassiveKind, view: TreeView): number {
	return Math.max(SMALLEST_SHAPE_RADIUS_PIXELS, SHAPE_RADIUS[kind] * view.pixelsPerUnit);
}

/** How the art of the passives is drawn at a view. */
export interface ArtAtView {
	sheets: PassiveSheets;
	/** Whether the art is drawn: the sheets have loaded, and the view is close enough. */
	isDrawn: boolean;
	/** How many pixels of the canvas a pixel of the sheets takes. */
	pixelsPerSheetPixel: number;
}

/**
 * How the art is drawn at a view, its sheets loaded or not (`isLoaded`): from the view where the
 * frame of a small passive is 2 pixels wide.
 */
export function artAtView(sheets: PassiveSheets, isLoaded: boolean, view: TreeView): ArtAtView {
	const pixelsPerSheetPixel = view.pixelsPerUnit / sheets.scale;
	const smallFrame: Rectangle | undefined = sheets.frames[SMALL_FRAME];
	const isCloseEnough =
		smallFrame !== undefined && smallFrame.width * pixelsPerSheetPixel >= ART_FROM_FRAME_PIXELS;
	return { sheets, isDrawn: isLoaded && isCloseEnough, pixelsPerSheetPixel };
}

/** The frame of the art a passive is drawn in, none while it is drawn as its shape. */
export function drawnFrame(
	passive: DrawnPassive,
	taken: PassiveAtLevel | undefined,
	art: ArtAtView
): Rectangle | undefined {
	if (!art.isDrawn) {
		return undefined;
	}
	const frameName = frameNameOf(passive, lookOf(taken) === 'lit' ? 'taken' : 'notTaken');
	return frameName === undefined ? undefined : art.sheets.frames[frameName];
}

/**
 * The radius a passive is drawn at, in pixels: half the width of its frame once the art is
 * drawn, about twice its shape; else its shape. What the pointer reaches it within, and what its
 * card lies beside.
 */
export function drawnRadiusPixels(
	passive: DrawnPassive,
	taken: PassiveAtLevel | undefined,
	art: ArtAtView,
	view: TreeView
): number {
	return radiusInFrame(drawnFrame(passive, taken, art), passive.kind, { art, view });
}

/** The radius of a passive drawn in this frame of the art, or as its shape without one. */
export function radiusInFrame(
	frame: Rectangle | undefined,
	kind: PassiveKind,
	{ art, view }: { art: ArtAtView; view: TreeView }
): number {
	return frame === undefined
		? shapeRadiusPixels(kind, view)
		: (frame.width * art.pixelsPerSheetPixel) / 2;
}
