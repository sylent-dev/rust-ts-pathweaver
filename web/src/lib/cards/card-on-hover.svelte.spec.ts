import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CARD_GRACE_MS, CardOnHover } from './card-on-hover.svelte.ts';

/** What a card shows in these tests: a name, at the top left of the window. */
const shown = (name: string) => ({ name, position: () => ({ left: 0, top: 0 }) });

beforeEach(() => {
	vi.useFakeTimers();
});

afterEach(() => {
	vi.useRealTimers();
});

describe('a card on hover', () => {
	it('opens on what it shows, from another card at once', () => {
		const card = new CardOnHover<ReturnType<typeof shown>>();
		expect([card.isOpen, card.content]).toEqual([false, undefined]);

		card.open(shown('Comet'));
		card.closeSoon();
		card.open(shown('Brutality'));
		vi.advanceTimersByTime(CARD_GRACE_MS);

		expect([card.isOpen, card.content?.name]).toEqual([true, 'Brutality']);
	});

	it('closes 200 ms after the pointer leaves what carries it, keeping what it showed while it fades', () => {
		const card = new CardOnHover<ReturnType<typeof shown>>();
		card.open(shown('Comet'));

		card.closeSoon();
		vi.advanceTimersByTime(CARD_GRACE_MS - 1);
		expect(card.isOpen).toBe(true);
		vi.advanceTimersByTime(1);

		expect([card.isOpen, card.content?.name]).toEqual([false, 'Comet']);
	});

	it('stays open while the pointer is on it, and closes 200 ms after it leaves', () => {
		const card = new CardOnHover<ReturnType<typeof shown>>();
		card.open(shown('Comet'));

		card.closeSoon();
		vi.advanceTimersByTime(CARD_GRACE_MS / 2);
		card.stay();
		vi.advanceTimersByTime(CARD_GRACE_MS * 10);
		expect(card.isOpen).toBe(true);

		card.closeSoon();
		vi.advanceTimersByTime(CARD_GRACE_MS);
		expect(card.isOpen).toBe(false);
	});

	it("starts the delay once, so that a pointer that keeps moving off doesn't hold it open", () => {
		const card = new CardOnHover<ReturnType<typeof shown>>();
		card.open(shown('Comet'));

		card.closeSoon();
		vi.advanceTimersByTime(CARD_GRACE_MS / 2);
		card.closeSoon();
		vi.advanceTimersByTime(CARD_GRACE_MS / 2);

		expect(card.isOpen).toBe(false);
	});

	it('closes at once, and a delay under way changes nothing after', () => {
		const card = new CardOnHover<ReturnType<typeof shown>>();
		card.open(shown('Comet'));
		card.closeSoon();

		card.close();
		expect(card.isOpen).toBe(false);
		card.open(shown('Brutality'));
		vi.advanceTimersByTime(CARD_GRACE_MS);

		expect(card.isOpen).toBe(true);
	});
});
