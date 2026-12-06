// The images of the sheets of the passives (game-data/format.ts) the tree draws from
// (tree-drawing.ts), loaded once for the page: the tree of the Overview, that of the Tree tab and
// the icons that rise behind What's next (RisingIcons.svelte) draw from the same.

import type { TreeOfTheGame } from '#lib/game-data/game-data.ts';
import type { SheetImages } from './tree-drawing.ts';

/** The images loading or loaded, by their address. */
const imagesByAddress = new Map<string, Promise<HTMLImageElement>>();

/**
 * The image at an address, ready to be drawn. A failure isn't kept: the next call loads it
 * again, so that a network come back gives it.
 */
export function sheetImage(address: string): Promise<HTMLImageElement> {
	const known = imagesByAddress.get(address);
	if (known !== undefined) {
		return known;
	}
	const image = new Image();
	image.src = address;
	const loaded = image.decode().then(
		() => image,
		(error: unknown) => {
			imagesByAddress.delete(address);
			throw error;
		}
	);
	imagesByAddress.set(address, loaded);
	return loaded;
}

/** Loads the images of the sheets the tree draws from, at these addresses. */
export async function loadSheetImages(
	addresses: TreeOfTheGame['sheetAddresses']
): Promise<SheetImages> {
	const [icons, greyedIcons, frames] = await Promise.all([
		sheetImage(addresses.icons),
		sheetImage(addresses.greyedIcons),
		sheetImage(addresses.frames)
	]);
	return { icons, greyedIcons, frames };
}
