// The shapes and the colours of the mark of a gem (specs.md, Skills; js/gem-marks.js of the
// mock-up): its icon of the game, a square or a disc; for a gem without one, a shape that says its
// kind, in a colour that says what it is.

import type { Attribute, Gem, GemKind } from '#lib/game-data/format.ts';

/**
 * Whether the icon of a gem of this kind is a disc, as the game draws a support's, or a square: that
 * of a lineage support is the image of its item, an object on a square of cloth.
 */
export function hasRoundIcon(kind: GemKind): boolean {
	switch (kind) {
		case 'support':
			return true;
		case 'skill':
		case 'spirit':
		case 'lineage':
			return false;
	}
}

/** The shape of the mark of a gem: a hexagon for a skill, a square on its tip for a support. */
export type GemShape = 'hexagon' | 'square-on-its-tip';

/** A colour of a mark, the name of its token of the style (`--gem-…` of tokens.css). */
export type GemColour = 'str' | 'dex' | 'int' | 'none' | 'spirit' | 'lineage';

/** The colours of a mark: one, or two halves, left and right. */
export type GemColours = [GemColour] | [GemColour, GemColour];

const ATTRIBUTE_COLOURS = {
	strength: 'str',
	dexterity: 'dex',
	intelligence: 'int'
} as const satisfies Record<Attribute, GemColour>;

/**
 * The shape of the mark of a gem by its kind: a spirit gem, and the skill a spirit gem triggers,
 * which the file lists among its supports, are skills.
 */
export function gemShape(gem: Pick<Gem, 'kind'>): GemShape {
	switch (gem.kind) {
		case 'skill':
		case 'spirit':
			return 'hexagon';
		case 'support':
		case 'lineage':
			return 'square-on-its-tip';
	}
}

/**
 * The colours of the mark of a gem: a spirit gem in its teal and a lineage support in its warm
 * grey, whatever their attributes; another gem in the colour of its attribute, in two halves for
 * one shared half and half between two (in the order of the game, which the game data keep), in
 * the cool grey without one.
 */
export function gemColours(gem: Pick<Gem, 'kind' | 'attributes'>): GemColours {
	switch (gem.kind) {
		case 'spirit':
			return ['spirit'];
		case 'lineage':
			return ['lineage'];
		case 'skill':
		case 'support': {
			const [first, second] = gem.attributes;
			if (first === undefined) return ['none'];
			if (second === undefined) return [ATTRIBUTE_COLOURS[first]];
			return [ATTRIBUTE_COLOURS[first], ATTRIBUTE_COLOURS[second]];
		}
	}
}
