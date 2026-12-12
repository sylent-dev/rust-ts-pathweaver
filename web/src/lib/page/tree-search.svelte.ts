// The text searched in the passive tree (specs.md, Passive tree: the search; 9a, the owner,
// 2026-12-12): one for the page, as the weapon set, kept from the Overview to the Tree tab, at
// every level and for every build shown.

/** The text typed in the field of the search, the same whichever build is shown. */
export class TreeSearch {
	#typed = $state('');

	/** The text typed: empty until one is typed. */
	get typed(): string {
		return this.#typed;
	}

	/** Searches a text, or none once it is empty. */
	search(typed: string): void {
		this.#typed = typed;
	}
}

/** The text the page searches in the tree, the Overview and the Tree tab alike. */
export const treeSearch = new TreeSearch();
