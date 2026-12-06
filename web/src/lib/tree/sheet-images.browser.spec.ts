// The images of the sheets of the passives, loaded once for the page, in a real browser.

import { describe, expect, it, vi } from 'vitest';
import { PASSIVE_SHEET_NAMES } from '#lib/game-data/format.ts';
import { loadSheetImages } from './sheet-images.ts';
import type { SheetImages } from './tree-drawing.ts';
import { sheetOf } from './tree.test-helper.ts';

/** An address no image can be read from. */
const NO_IMAGE = 'data:image/webp;base64,';

describe('the images of the sheets of the passives', () => {
	it('loads each sheet once for the page, whatever the number of trees', async () => {
		const addresses = {
			icons: sheetOf('#00ffff').toDataURL(),
			greyedIcons: sheetOf('#ffff00').toDataURL(),
			frames: sheetOf('#ff00ff').toDataURL()
		};
		const decode = vi.spyOn(HTMLImageElement.prototype, 'decode');

		const [first, second] = await Promise.all([
			loadSheetImages(addresses),
			loadSheetImages(addresses)
		]);
		const third = await loadSheetImages(addresses);

		expect(decode).toHaveBeenCalledTimes(3);
		const isTheFirst = (images: SheetImages): boolean =>
			PASSIVE_SHEET_NAMES.every((name) => images[name] === first[name]);
		expect([isTheFirst(second), isTheFirst(third)]).toEqual([true, true]);
		expect(new Set([first.icons, first.greyedIcons, first.frames]).size).toBe(3);
	});

	it('loads again a sheet that could not load', async () => {
		const addresses = {
			icons: sheetOf('#0000ff').toDataURL(),
			greyedIcons: sheetOf('#00ff00').toDataURL(),
			frames: NO_IMAGE
		};
		await expect(loadSheetImages(addresses)).rejects.toThrow();
		const decode = vi.spyOn(HTMLImageElement.prototype, 'decode');

		await expect(loadSheetImages(addresses)).rejects.toThrow();

		// The sheet that failed alone, the others kept.
		expect(decode).toHaveBeenCalledTimes(1);
	});
});
