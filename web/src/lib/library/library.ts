// The library of the page (specs.md, Library): every build opened in this browser, and the open
// builds, kept as they change, in the storage of the browser. Its writes go one after the other,
// in the order they were asked for; a browser that refuses the storage keeps nothing, and the page
// goes on without a library.

import type { ReadBuild } from '#lib/core.ts';
import { buildFileName } from '#lib/download/build-file.ts';
import {
	type KeptOpenBuilds,
	type LibraryBuild,
	type LibraryStorage,
	openIndexedDbStorage
} from './library-storage.ts';

/** A build opened, as the library keeps it: its file as it was opened, opened at that time. */
export function libraryBuildOf(build: ReadBuild, openedAtMs: number): LibraryBuild {
	// Copied out of the core, which keeps the bytes of the file (1 MB at most).
	const bytes = new Uint8Array(build.kept.fileBytes());
	return { contentKey: build.contentKey, bytes, fileName: buildFileName(build.kept), openedAtMs };
}

/** The library, kept in the storage the page opens at its first write. */
export class Library {
	readonly #openStorage: () => Promise<LibraryStorage>;
	/** The storage opened, none when the browser refused it; none before the first write. */
	#storage: Promise<LibraryStorage | undefined> | undefined;
	/** The writes asked for, one after the other. Never rejected. */
	#writes: Promise<void> = Promise.resolve();
	/** The open builds to write once the write under way is done, the last asked for. */
	#openBuildsWaiting: KeptOpenBuilds | undefined;

	constructor(openStorage: () => Promise<LibraryStorage>) {
		this.#openStorage = openStorage;
	}

	/**
	 * Keeps a build opened (specs.md, Library): a new one with its file; the same content already
	 * kept, its time changed only, its file the one first kept.
	 */
	keepOpened(build: LibraryBuild): void {
		this.#write('a build opened could not be kept', async (storage) => {
			const kept = await storage.readBuild(build.contentKey);
			await storage.writeBuild(
				kept === undefined ? build : { ...kept, openedAtMs: build.openedAtMs }
			);
		});
	}

	/**
	 * Keeps the open builds, in place of those kept before. Asked for at each change (a level
	 * dragged changes them at each frame): while a write is under way, only the last asked for
	 * waits, written once it is done.
	 */
	keepOpenBuilds(openBuilds: KeptOpenBuilds): void {
		const isWriteAsked = this.#openBuildsWaiting !== undefined;
		this.#openBuildsWaiting = openBuilds;
		if (isWriteAsked) {
			return;
		}
		this.#write('the open builds could not be kept', async (storage) => {
			const last = this.#openBuildsWaiting;
			this.#openBuildsWaiting = undefined;
			if (last !== undefined) {
				await storage.writeOpenBuilds(last);
			}
		});
	}

	/** Settles once every write asked for so far, and those they asked for, is done. */
	async written(): Promise<void> {
		let writes: Promise<void>;
		do {
			writes = this.#writes;
			await writes;
		} while (writes !== this.#writes);
	}

	/**
	 * Writes after the writes asked for before, in the storage, once opened; a failure is written
	 * to the console with what was being kept, and the writes after it go on.
	 */
	#write(whatFails: string, write: (storage: LibraryStorage) => Promise<void>): void {
		this.#writes = this.#writes.then(async () => {
			const storage = await this.#opened();
			try {
				if (storage !== undefined) {
					await write(storage);
				}
			} catch (error) {
				console.error(`library: ${whatFails}`, error);
			}
		});
	}

	/** The storage, opened at the first call; none when the browser refuses it, said once. */
	#opened(): Promise<LibraryStorage | undefined> {
		this.#storage ??= this.#openStorage().catch((error: unknown) => {
			console.warn('library: the browser keeps nothing, the page goes on without a library', error);
			return undefined;
		});
		return this.#storage;
	}
}

/** The library of the page, in the IndexedDB of the browser. */
export const library = new Library(openIndexedDbStorage);
