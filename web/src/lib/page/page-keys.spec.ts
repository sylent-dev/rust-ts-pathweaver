import { describe, expect, it } from 'vitest';
import { commandOf, type KeyPress } from './page-keys.ts';

/** A key pressed on the page, outside a field, no box over it and no key held unless said. */
function press(key: string, where: Partial<KeyPress> = {}): KeyPress {
	return {
		key,
		isModified: false,
		isInField: false,
		isUnderBox: false,
		isPopupOpen: false,
		...where
	};
}

describe('commandOf', () => {
	it('goes where ◀ and ▶ go with ← and →', () => {
		expect(commandOf(press('ArrowLeft'))).toEqual({ kind: 'show-step', side: 'previous' });
		expect(commandOf(press('ArrowRight'))).toEqual({ kind: 'show-step', side: 'next' });
	});

	it('leaves the arrows to the caret in a field', () => {
		expect(commandOf(press('ArrowLeft', { isInField: true }))).toBeUndefined();
		expect(commandOf(press('ArrowRight', { isInField: true }))).toBeUndefined();
	});

	it('leaves the level as it is under a box over the page', () => {
		expect(commandOf(press('ArrowLeft', { isUnderBox: true }))).toBeUndefined();
		expect(commandOf(press('ArrowRight', { isUnderBox: true }))).toBeUndefined();
	});

	it('leaves the arrows to the browser with a key held', () => {
		expect(commandOf(press('ArrowLeft', { isModified: true }))).toBeUndefined();
		expect(commandOf(press('ArrowRight', { isModified: true }))).toBeUndefined();
	});

	it('closes the window, the menu or the box open with Esc, in a field and under a box too', () => {
		const open = { isPopupOpen: true };
		expect(commandOf(press('Escape', open))).toEqual({ kind: 'close-popup' });
		expect(commandOf(press('Escape', { ...open, isInField: true }))).toEqual({
			kind: 'close-popup'
		});
		expect(commandOf(press('Escape', { ...open, isUnderBox: true }))).toEqual({
			kind: 'close-popup'
		});
	});

	it('closes the panel of the stats with Esc once no window is open, but in a field', () => {
		expect(commandOf(press('Escape'))).toEqual({ kind: 'close-stats' });
		expect(commandOf(press('Escape', { isInField: true }))).toBeUndefined();
	});

	it('asks nothing for the other keys', () => {
		expect(['ArrowUp', 'ArrowDown', 'Enter', 'a', ' '].map((key) => commandOf(press(key)))).toEqual(
			[undefined, undefined, undefined, undefined, undefined]
		);
	});
});
