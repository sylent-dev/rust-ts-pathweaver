// The icons of notable passives that rise behind the cards of What's next (specs.md, Window
// layout: the band of the site; js/next-box.js and css/next-box.css of the mock-up, V9): which
// icons, how large, from where and when each starts, and where each is in the sheet of the icons.
// Its rules apart from its component (RisingIcons.svelte), which draws and moves them.

import type { Rectangle } from '#lib/game-data/format.ts';
import type { TreeOfTheGame } from '#lib/game-data/game-data.ts';

/** How many icons rise at once, each at its own moment. */
export const RISING_ICON_COUNT = 14;

/** The three sizes of the icons, in pixels, one after the other. */
const SIZES_PIXELS = [18, 24, 30] as const;

/** How long an icon takes to rise across the box, in milliseconds, before it rises again. */
export const RISE_MILLISECONDS = 5000;

/**
 * How much later each icon rises than the one before, in milliseconds: the fourteen together a
 * little longer than a rise (5,180 milliseconds), so that each is at its own height in it and
 * no two rise together.
 */
const DELAY_BETWEEN_ICONS_MILLISECONDS = 370;

/**
 * How far to the right each icon is from the one before, in hundredths of the width of the box,
 * counted around it: a step that is prime with a hundred spreads them over the whole width.
 */
const STEP_ACROSS_PERCENT = 53;

/** An icon that rises. */
export interface RisingIcon {
	/** Its place in the sheet of the icons. */
	icon: Rectangle;
	sizePixels: number;
	/** From the left edge of the box, in hundredths of its width. */
	leftPercent: number;
	/**
	 * When it starts in its rise, in milliseconds, before the box opens: each is already on its
	 * way, at its own height, when the box shows.
	 */
	delayMilliseconds: number;
}

/**
 * The icons of the notables of the tree, each once, in the order of the tree: a notable whose icon
 * an earlier one shows is left out.
 */
function iconsOfTheNotables(tree: Pick<TreeOfTheGame, 'drawn' | 'sheets'>): Rectangle[] {
	const seen = new Set<number>();
	const icons: Rectangle[] = [];
	for (const { kind, iconIndex } of tree.drawn.passives) {
		if (kind !== 'notable' || iconIndex === undefined || seen.has(iconIndex)) {
			continue;
		}
		const icon = tree.sheets.icons[iconIndex];
		if (icon !== undefined) {
			seen.add(iconIndex);
			icons.push(icon);
		}
	}
	return icons;
}

/**
 * The icons that rise: those of the first notables of the tree, taken again from the first when
 * it has fewer, of three sizes in turn, spread across the box. None for a tree without a notable
 * that has an icon.
 */
export function risingIcons(tree: Pick<TreeOfTheGame, 'drawn' | 'sheets'>): RisingIcon[] {
	const icons = iconsOfTheNotables(tree);
	return Array.from({ length: RISING_ICON_COUNT }, (_, index) => index).flatMap((index) => {
		const icon = icons[index % icons.length];
		const sizePixels = SIZES_PIXELS[index % SIZES_PIXELS.length];
		return icon === undefined || sizePixels === undefined
			? []
			: [
					{
						icon,
						sizePixels,
						leftPercent: (index * STEP_ACROSS_PERCENT) % 100,
						delayMilliseconds: -index * DELAY_BETWEEN_ICONS_MILLISECONDS
					}
				];
	});
}

/** The size of an image, in its pixels. */
export interface ImageSize {
	width: number;
	height: number;
}

/**
 * The background that shows an icon of a sheet in a square of a size, the whole sheet scaled with
 * it, in pixels: its position and its size, as a style writes them.
 */
export function backgroundOfIcon(
	icon: Rectangle,
	sizePixels: number,
	sheet: ImageSize
): { position: string; size: string } {
	const scale = sizePixels / icon.width;
	return {
		position: `${-icon.x * scale}px ${-icon.y * scale}px`,
		size: `${sheet.width * scale}px ${sheet.height * scale}px`
	};
}
