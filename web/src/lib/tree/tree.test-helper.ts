// What the browser tests of the passive tree share: a tree written by hand, sheets of one colour,
// and what a canvas holds at a place.

import type { DrawnPassive } from '#lib/core.ts';
import type { PassiveSheets } from '#lib/game-data/format.ts';
import type { TreeOfTheGame } from '#lib/game-data/game-data.ts';

/** A sheet of one colour, 256 pixels wide and high, as a canvas. */
export function sheetOf(colour: string): HTMLCanvasElement {
	const sheet = document.createElement('canvas');
	[sheet.width, sheet.height] = [256, 256];
	const context = sheet.getContext('2d');
	if (context === null) {
		throw new Error('no 2D context in this browser');
	}
	context.fillStyle = colour;
	context.fillRect(0, 0, sheet.width, sheet.height);
	return sheet;
}

/** Sheets that hold no art: every passive is drawn as its shape of the style. */
export const SHEETS_WITHOUT_ART: PassiveSheets = { scale: 0.5, icons: [], frames: {} };

/**
 * A tree of these passives, without a link, its sheets images of one colour each: the icons in
 * colour cyan, greyed yellow, the frames magenta.
 */
export function treeOf(
	passives: DrawnPassive[],
	sheets: PassiveSheets = SHEETS_WITHOUT_ART
): TreeOfTheGame {
	return {
		drawn: { passives, links: [] },
		sheets,
		sheetAddresses: {
			icons: sheetOf('#00ffff').toDataURL(),
			greyedIcons: sheetOf('#ffff00').toDataURL(),
			frames: sheetOf('#ff00ff').toDataURL()
		}
	};
}

/** The colour of the pixel of a canvas at a place of its box, `[red, green, blue, alpha]`. */
export function pixelAt(canvas: HTMLCanvasElement, x: number, y: number): number[] {
	const context = canvas.getContext('2d');
	if (context === null) {
		throw new Error('no 2D context in this browser');
	}
	const pixel = context.getImageData(x * devicePixelRatio, y * devicePixelRatio, 1, 1);
	return [...pixel.data];
}

/** Whether a canvas holds something at a place of its box. */
export function isPaintedAt(canvas: HTMLCanvasElement, x: number, y: number): boolean {
	const [, , , alpha = 0] = pixelAt(canvas, x, y);
	return alpha >= 64;
}
