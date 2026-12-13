// The panel of the stats of the passives over the tree (specs.md, Passive tree: the stats; 10b,
// the owner, 2026-12-13): one for the page, as the search, open on the Overview and on the Tree
// tab alike; closed until Stats opens it, and again when a build opens. It hangs from no trigger
// and isn't a window of popup.svelte.ts: a click on the tree, which drags it, or on the switch of
// the weapon set, which the panel follows, leaves it open.

/** Whether the panel of the stats is open, the same whichever build is shown. */
export class StatsPanel {
	#isOpen = $state(false);

	/** Whether it is open: closed until it is opened. */
	get isOpen(): boolean {
		return this.#isOpen;
	}

	/** What Stats in the bar of the tree does: opens it, or closes it. */
	toggle(): void {
		this.#isOpen = !this.#isOpen;
	}

	/** Closes it: its cross, Esc, or a build that opens. */
	close(): void {
		this.#isOpen = false;
	}
}

/** The panel of the stats of the passives, the Overview and the Tree tab alike. */
export const statsPanel = new StatsPanel();
