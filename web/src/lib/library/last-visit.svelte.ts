// The next visit (specs.md, Library): the open builds of the last visit opened again, once a page
// lifetime, then kept as they change; until they are, the page shows neither the first visit nor
// a build, so that the first visit doesn't flash before the builds that come back.

import { type OpenBuilds, openBuilds } from '#lib/page/open-builds.svelte.ts';
import { type Opening, opening } from '#lib/page/opening.svelte.ts';
import { keepOpenBuildsAsTheyChange } from './stored-open-builds.svelte.ts';
import { type Library, library } from './library.ts';

/** The open builds of the last visit, opened again from the library. */
export class LastVisit {
	readonly #library: Library;
	readonly #opening: Opening;
	readonly #openBuilds: OpenBuilds;
	/** True until the open builds of the last visit are open, or known to be none. */
	#isReopening = $state(true);
	/** The builds of the last visit opening again, none before the first call. */
	#reopened: Promise<void> | undefined;
	/** Stops keeping the open builds as they change; none until they are kept. */
	#stopKeeping: (() => void) | undefined;

	constructor(library: Library, opening: Opening, openBuilds: OpenBuilds) {
		this.#library = library;
		this.#opening = opening;
		this.#openBuilds = openBuilds;
	}

	/** Whether the open builds of the last visit are still opening again. */
	get isReopening(): boolean {
		return this.#isReopening;
	}

	/**
	 * Opens again the open builds of the last visit, at the first call of the page's lifetime;
	 * then keeps the open builds as they change, never before, so that the page, empty until then,
	 * never writes over those it opens again; and never when they couldn't be read or opened
	 * again, so that the next visit may still open them. Never rejected.
	 */
	reopenOnce(): Promise<void> {
		this.#reopened ??= this.#reopen();
		return this.#reopened;
	}

	/** Stops keeping the open builds as they change, as at the end of a test. */
	stopKeeping(): void {
		this.#stopKeeping?.();
		this.#stopKeeping = undefined;
	}

	async #reopen(): Promise<void> {
		const isReopened = await this.#opening.reopen(this.#library.lastVisitOpenBuilds());
		this.#isReopening = false;
		if (isReopened) {
			this.#stopKeeping = keepOpenBuildsAsTheyChange(this.#openBuilds, this.#library);
		}
	}
}

/** The last visit of the page. */
export const lastVisit = new LastVisit(library, opening, openBuilds);
