import { describe, expect, it } from 'vitest';
import {
	aboveSupport,
	besideChangesWindow,
	besideColumn,
	besideGem,
	besideNoteMark,
	besidePassive,
	type Box
} from './card-placement.ts';

const WINDOW = { width: 1280, height: 800 };
const CARD = { width: 320, height: 150 };

/** A box of this place and size. */
function box(left: number, top: number, width: number, height: number): Box {
	return { left, top, right: left + width, bottom: top + height };
}

describe('the card of a support of the right column', () => {
	const row = box(940, 400, 300, 24);

	it('lies 6 pixels above its row, its right edge on the mark', () => {
		expect(aboveSupport(box(1200, 404, 12, 12), row, CARD, WINDOW)).toEqual({
			left: 1212 - 320,
			top: 400 - 150 - 6
		});
	});

	it('lies 6 pixels under its row when there is no room above, 8 from the top of the window', () => {
		const high = box(940, 150, 300, 24);
		expect(aboveSupport(box(1200, 154, 12, 12), high, CARD, WINDOW).top).toBe(150 + 24 + 6);
		const justFits = box(940, 164, 300, 24);
		expect(aboveSupport(box(1200, 168, 12, 12), justFits, CARD, WINDOW).top).toBe(8);
	});

	it('stays 8 pixels inside the window on each side', () => {
		expect(aboveSupport(box(100, 404, 12, 12), row, CARD, WINDOW).left).toBe(8);
		expect(aboveSupport(box(1280, 404, 12, 12), row, CARD, WINDOW).left).toBe(1280 - 320 - 8);
	});
});

describe('the card of a skill of the right column', () => {
	const column = box(950, 120, 330, 680);

	it('lies 8 pixels left of the column, centred on its row', () => {
		expect(besideColumn(column, box(964, 400, 300, 24), CARD, WINDOW)).toEqual({
			left: 950 - 320 - 8,
			top: 412 - 75
		});
	});

	it('lies 8 pixels right of the column when the window has no room on its left', () => {
		const narrow = box(300, 120, 330, 680);
		expect(besideColumn(narrow, box(314, 400, 300, 24), CARD, WINDOW).left).toBe(630 + 8);
		const justFits = box(336, 120, 330, 680);
		expect(besideColumn(justFits, box(350, 400, 300, 24), CARD, WINDOW).left).toBe(8);
	});

	it('stays 8 pixels inside the window when it has no room on either side', () => {
		const narrowWindow = { width: 640, height: 800 };
		const column = box(310, 120, 330, 680);
		expect(besideColumn(column, box(324, 400, 300, 24), CARD, narrowWindow).left).toBe(
			640 - 320 - 8
		);
	});

	it('stays 8 pixels inside the top and the bottom of the window', () => {
		expect(besideColumn(column, box(964, 20, 300, 24), CARD, WINDOW).top).toBe(8);
		expect(besideColumn(column, box(964, 780, 300, 24), CARD, WINDOW).top).toBe(800 - 150 - 8);
	});
});

describe('the card of a gem of the Skills tab', () => {
	it('lies 12 pixels right of what carries it, centred on it', () => {
		expect(besideGem(box(200, 300, 120, 20), CARD, WINDOW)).toEqual({
			left: 320 + 12,
			top: 310 - 75
		});
	});

	it('lies 12 pixels left of it when the window has no room on its right, 8 inside the window', () => {
		expect(besideGem(box(900, 300, 120, 20), CARD, WINDOW).left).toBe(900 - 320 - 12);
		const justFits = box(820, 300, 120, 20);
		expect(besideGem(justFits, CARD, WINDOW).left).toBe(940 + 12);
		expect(besideGem(box(200, 300, 1000, 20), CARD, WINDOW).left).toBe(8);
	});
});

describe('the card of the mark of a note of the Skills tab', () => {
	it('lies 8 pixels right of the mark, centred on it, or 8 pixels left of it without room', () => {
		expect(besideNoteMark(box(200, 300, 12, 12), CARD, WINDOW)).toEqual({
			left: 212 + 8,
			top: 306 - 75
		});
		expect(besideNoteMark(box(1000, 300, 12, 12), CARD, WINDOW).left).toBe(1000 - 320 - 8);
	});
});

describe('the card of the mark of a note of the window of « N changes »', () => {
	const changesWindow = box(124, 60, 440, 300);

	it('lies 8 pixels right of the window, centred on the mark', () => {
		expect(besideChangesWindow(changesWindow, box(300, 200, 12, 12), CARD, WINDOW)).toEqual({
			left: 564 + 8,
			top: 206 - 75
		});
	});

	it('lies 8 pixels left of the window when the window of the browser has no room on its right', () => {
		const right = box(700, 60, 440, 300);
		expect(besideChangesWindow(right, box(800, 200, 12, 12), CARD, WINDOW).left).toBe(
			700 - 320 - 8
		);
		const justFits = box(504, 60, 440, 300);
		expect(besideChangesWindow(justFits, box(600, 200, 12, 12), CARD, WINDOW).left).toBe(944 + 8);
	});

	it('stays 8 pixels inside the window of the browser, with room on neither side', () => {
		const narrow = { width: 700, height: 800 };
		expect(besideChangesWindow(changesWindow, box(300, 200, 12, 12), CARD, narrow).left).toBe(8);
		expect(besideChangesWindow(changesWindow, box(300, 20, 12, 12), CARD, WINDOW).top).toBe(8);
	});
});

describe('the card of a passive of the tree', () => {
	// The tree of the Overview, left of the right column; a notable 20 pixels of radius.
	const tree = box(0, 100, 900, 600);
	const notableAt = (x: number, y: number) => box(x - 20, y - 20, 40, 40);

	it('lies 12 pixels right of a passive of the left half of the tree, centred on it', () => {
		expect(besidePassive(notableAt(300, 400), tree, CARD, WINDOW)).toEqual({
			left: 320 + 12,
			top: 400 - 75
		});
	});

	it('lies 12 pixels left of a passive of the right half, the half decided at the middle', () => {
		expect(besidePassive(notableAt(600, 400), tree, CARD, WINDOW).left).toBe(580 - 12 - 320);
		expect(besidePassive(notableAt(449, 400), tree, CARD, WINDOW).left).toBe(469 + 12);
		expect(besidePassive(notableAt(450, 400), tree, CARD, WINDOW).left).toBe(430 - 12 - 320);
	});

	it('stays 8 pixels inside the top and the bottom of the tree', () => {
		expect(besidePassive(notableAt(300, 120), tree, CARD, WINDOW).top).toBe(108);
		expect(besidePassive(notableAt(300, 690), tree, CARD, WINDOW).top).toBe(700 - 150 - 8);
	});

	it('stays inside the window, past the edge of a tree that goes out of it', () => {
		const wide = box(-200, -50, 1700, 900);
		expect(besidePassive(notableAt(1260, 0), wide, CARD, WINDOW)).toEqual({
			left: 1240 - 12 - 320,
			top: 8
		});
		expect(besidePassive(notableAt(-100, 790), wide, CARD, WINDOW)).toEqual({
			left: 8,
			top: 800 - 150 - 8
		});
	});
});
