// The copy of a folder of the game, in the FAQ and in the box of Download .build (specs.md, Window
// layout: the FAQ; Downloading a build): one word rising at a time, over the icon of the folder
// copied last, and what a screen reader hears of it.

import { tick } from 'svelte';
import { t } from '#lib/i18n.ts';

/** The word rising over the icon of a folder: whether the copy was taken, by its click. */
export interface CopyWord {
	folder: string;
	isCopied: boolean;
	/** The number of the click that drew it, so that a new click draws it again. */
	clickNumber: number;
}

/**
 * Whether the browser takes a text in its clipboard: it refuses it without the permission, or has
 * no clipboard at all outside a secure page.
 */
async function isWrittenToClipboard(text: string): Promise<boolean> {
	try {
		await navigator.clipboard.writeText(text);
		return true;
	} catch {
		return false;
	}
}

/** The last copy of a folder, its word and what a screen reader hears. */
export class FolderCopy {
	#word = $state<CopyWord>();
	#heard = $state('');
	#clickCount = 0;

	/** The word rising, none once it has faded. */
	get word(): CopyWord | undefined {
		return this.#word;
	}

	/** What a screen reader hears of the last copy. */
	get heard(): string {
		return this.#heard;
	}

	/** Copies a folder, its word replacing any other, and says it to a screen reader. */
	async copy(folder: string): Promise<void> {
		const isCopied = await isWrittenToClipboard(folder);
		this.#clickCount += 1;
		this.#word = { folder, isCopied, clickNumber: this.#clickCount };
		// Emptied first, so that a second copy is heard again.
		this.#heard = '';
		await tick();
		this.#heard = t(isCopied ? 'game-folder-copied-heard' : 'game-folder-copy-failed');
	}

	/** Takes the word of this click away: it has faded, or its folder is no longer drawn. */
	takeWordAway(clickNumber: number): void {
		if (this.#word?.clickNumber === clickNumber) {
			this.#word = undefined;
		}
	}
}

/** The copy of a folder of the page. */
export const folderCopy = new FolderCopy();
