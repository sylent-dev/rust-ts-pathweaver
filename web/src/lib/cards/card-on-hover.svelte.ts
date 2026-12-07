// A card on hover and what it shows (specs.md, Window layout, « The cards on hover »; cardCloser
// of js/hover-card.js of the mock-up): every card but that of a passive on the tree
// (PinnedCard.svelte, takesThePointer) stays open while the pointer is on it, for the tooltip of a
// cut subtitle and the text of a note (the owner, 2026-11-21). Leaving what carries
// it, the pointer has a moment to reach the card across the gap between them, the delay started
// once, so that a pointer that keeps moving off it doesn't hold it open; leaving the card, it
// closes the same way.

import { untrack } from 'svelte';
import type { CardPosition, Size } from './card-placement.ts';

/** How long the pointer has to reach a card, or to come back to what carries it (the mock-up). */
export const CARD_GRACE_MS = 200;

/** What lies under a card: rows, which it hides, or the tree, which shows through it. */
export type CoveredByCard = 'rows' | 'tree';

/** What a card shows: its position, given its size once drawn, and what it says. */
export interface ContentOfCard {
	/** Where the card lies, from its size, measured once it is drawn, and that of the window. */
	readonly position: (card: Size, window: Size) => CardPosition;
}

/** A card on hover of the page, one for what it shows, the last shown kept while it fades out. */
export class CardOnHover<Content extends ContentOfCard> {
	#content = $state.raw<Content>();
	#isOpen = $state(false);
	#closing: ReturnType<typeof setTimeout> | undefined;

	/** What it shows, or showed last while it fades out; none before it first opens. */
	get content(): Content | undefined {
		return this.#content;
	}

	/** Whether it is open. */
	get isOpen(): boolean {
		return this.#isOpen;
	}

	/** Opens it on what it shows, at once, from another card as from none. */
	open(content: Content): void {
		this.stay();
		this.#content = content;
		this.#isOpen = true;
	}

	/** Keeps it open, the closing under way stopped: the pointer reached the card, or came back. */
	stay(): void {
		clearTimeout(this.#closing);
		this.#closing = undefined;
	}

	/** Closes it once the pointer has had its moment to reach the card: it left what carries it. */
	closeSoon(): void {
		if (!this.#isOpen || this.#closing !== undefined) return;
		this.#closing = setTimeout(() => {
			this.#closing = undefined;
			this.#isOpen = false;
		}, CARD_GRACE_MS);
	}

	/** Closes it at once: the page scrolled, or what carries it changed. */
	close(): void {
		this.stay();
		this.#isOpen = false;
	}

	/**
	 * Closes it whenever `carriers` gives others: what carried it may now be another thing, or
	 * gone, as when the level moves or the game data come. To call while a component is set up,
	 * which the effect lives as long as.
	 */
	closeWhenChanged(carriers: () => unknown): void {
		$effect(() => {
			carriers();
			untrack(() => this.close());
		});
	}
}
