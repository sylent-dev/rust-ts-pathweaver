// The images of the sheets of the passives, loaded once for the page, in a real browser.

import { describe, expect, it, vi } from 'vitest';
import { loadSheetImages } from './sheet-images.ts';
import { sheetOf } from './tree.test-helper.ts';

/** An address no image can be read from. */
const NO_IMAGE = 'data:image/webp;base64,';

describe('the images of the sheets of the passives', () => {
	it('loads each sheet once for the page, whatever the number of trees', async () => {
		const addresses = {
			greyedIcons: sheetOf('#ffff00').toDataURL(),
			frames: sheetOf('#ff00ff').toDataURL()
		};
		const decode = vi.spyOn(HTMLImageElement.prototype, 'decode');

		const [first, second] = await Promise.all([
			loadSheetImages(addresses),
			loadSheetImages(addresses)
		]);
		const third = await loadSheetImages(addresses);

		expect(decode).toHaveBeenCalledTimes(2);
		expect([second.frames, third.frames, second.greyedIcons, third.greyedIcons]).toEqual([
			first.frames,
			first.frames,
			first.greyedIcons,
			first.greyedIcons
		]);
		expect(first.frames).not.toBe(first.greyedIcons);
	});

	it('loads again a sheet that could not load', async () => {
		const addresses = { greyedIcons: sheetOf('#00ff00').toDataURL(), frames: NO_IMAGE };
		await expect(loadSheetImages(addresses)).rejects.toThrow();
		const decode = vi.spyOn(HTMLImageElement.prototype, 'decode');

		await expect(loadSheetImages(addresses)).rejects.toThrow();

		// The sheet that failed alone, the other kept.
		expect(decode).toHaveBeenCalledTimes(1);
	});
});
