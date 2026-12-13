// The library of the page (specs.md, Library): every build opened in this browser, and the open
// builds, kept as they change, in the storage of the browser. Its writes go one after the other,
// in the order they were asked for; a browser that refuses the storage, or doesn't open it in
// time, gets them kept in the memory of the page, which works the same for the visit and forgets
// them once closed.

import type { ReadBuild } from '#lib/core.ts';
import { buildFileName } from '#lib/download/build-file.ts';
import {
	type StoredOpenBuilds,
	type LibraryBuild,
	type LibraryStorage,
	openIndexedDbStorage
} from './library-storage.ts';
import { memoryStorage } from './memory-storage.ts';

/**
 * How long the page waits for the storage to open before it keeps the builds in its memory, as
 * when the browser refuses it: an opening that never answers (a damaged profile, another page
 * holding the database) would leave the page empty for good. The reads that follow aren't bounded:
 * the slowest opening measured took 7 ms, and the slowest opening and reading of a whole library of
 * 310 builds under 100 ms, twenty times less than this (8d2, 2026-12-08, a throwaway probe in
 * Firefox 161 and Chromium, each just started, Chromium's processor slowed six times included).
 */
export const STORAGE_WAIT_MS = 2_000;

/** An open build of the last visit: its file, the level it was left at, whether it was shown. */
export interface LastVisitOpenBuild {
	readonly file: LibraryBuild;
	readonly level: number;
	readonly isShown: boolean;
}

/** A build opened, as the library keeps it: its file as it was opened, opened at that time. */
export function libraryBuildOf(build: ReadBuild, openedAtMs: number): LibraryBuild {
	// A copy the bridge makes, out of the memory of the core (1 MB at most).
	const bytes = build.kept.fileBytes();
	return { contentKey: build.contentKey, bytes, fileName: buildFileName(build.kept), openedAtMs };
}

/**
 * The file of a build of the library, as it was opened, read again by the rules of a file
 * dropped, its size included; its bytes copied into an `ArrayBuffer` of their own, which `File`
 * takes: the type of the bytes kept allows a shared one.
 */
export function fileOfStoredBuild({ bytes, fileName }: LibraryBuild): File {
	return new File([new Uint8Array(bytes)], fileName);
}

/** The library, kept in the storage the page opens at its first write. */
export class Library {
	readonly #openStorage: () => Promise<LibraryStorage>;
	/** The storage opened, the memory of the page when the browser refused it; none before the first use. */
	#storage: Promise<LibraryStorage> | undefined;
	/** The writes asked for, one after the other. Never rejected. */
	#writes: Promise<void> = Promise.resolve();
	/**
	 * The write of the open builds last in the queue, not started: the open builds asked for
	 * after it take its place, rather than waiting in a write of their own. None once it starts,
	 * or once a build opened is queued after it, which they must be written after.
	 */
	#openBuildsWaiting: { openBuilds: StoredOpenBuilds } | undefined;

	constructor(openStorage: () => Promise<LibraryStorage>) {
		this.#openStorage = openStorage;
	}

	/**
	 * Keeps a build opened (specs.md, Library): a new one with its file; the same content already
	 * kept, its time changed only, its file the one first kept.
	 */
	keepOpened(build: LibraryBuild): void {
		this.#openBuildsWaiting = undefined;
		this.#write('a build opened could not be kept', async (storage) => {
			const stored = await storage.readBuild(build.contentKey);
			await storage.writeBuild(
				stored === undefined ? build : { ...stored, openedAtMs: build.openedAtMs }
			);
		});
	}

	/**
	 * Takes a build out of the library for good (specs.md, Library), after the writes asked for
	 * before. The stored open builds may still name it until they are stored again: the next visit
	 * leaves out an open build whose file the library no longer holds.
	 */
	remove(contentKey: string): void {
		this.#write(`the build ${contentKey} could not be removed`, (storage) =>
			storage.removeBuild(contentKey)
		);
	}

	/**
	 * Keeps the open builds, in place of those kept before, after the builds opened before them,
	 * whose files they name. Asked for at each change (a level dragged changes them at each frame):
	 * while a write is under way, only the last asked for waits, written once it is done.
	 */
	keepOpenBuilds(openBuilds: StoredOpenBuilds): void {
		if (this.#openBuildsWaiting !== undefined) {
			this.#openBuildsWaiting.openBuilds = openBuilds;
			return;
		}
		const waiting = { openBuilds };
		this.#openBuildsWaiting = waiting;
		this.#write('the open builds could not be kept', async (storage) => {
			if (this.#openBuildsWaiting === waiting) {
				this.#openBuildsWaiting = undefined;
			}
			await storage.writeOpenBuilds(waiting.openBuilds);
		});
	}

	/**
	 * The open builds stored last, in their order, each with its file, read once the writes asked
	 * for before are done; none when none were stored. A build whose file the library doesn't
	 * hold is left out. A failure to read is written to the console, and gives undefined: the open
	 * builds may still be there, which must not be written over.
	 */
	async lastVisitOpenBuilds(): Promise<LastVisitOpenBuild[] | undefined> {
		await this.written();
		const storage = await this.#opened();
		try {
			const openBuilds = await storage.readOpenBuilds();
			if (openBuilds === undefined) {
				return [];
			}
			const lastVisitBuilds: LastVisitOpenBuild[] = [];
			for (const { contentKey, level } of openBuilds.builds) {
				const file = await storage.readBuild(contentKey);
				if (file !== undefined) {
					lastVisitBuilds.push({ file, level, isShown: contentKey === openBuilds.shownKey });
				}
			}
			return lastVisitBuilds;
		} catch (error) {
			console.error('library: the stored open builds could not be read', error);
			return undefined;
		}
	}

	/**
	 * The build of the library of a content key, read once the writes asked for before are done;
	 * none when the library doesn't hold it. A failure to read is written to the console, and
	 * gives none.
	 */
	async storedBuild(contentKey: string): Promise<LibraryBuild | undefined> {
		await this.written();
		const storage = await this.#opened();
		try {
			return await storage.readBuild(contentKey);
		} catch (error) {
			console.error(`library: the build ${contentKey} could not be read`, error);
			return undefined;
		}
	}

	/**
	 * Every build of the library, in no order, read once the writes asked for before are done. A
	 * failure to read is written to the console, and gives none: the page goes on with the builds
	 * it opens.
	 */
	async storedBuilds(): Promise<LibraryBuild[]> {
		await this.written();
		const storage = await this.#opened();
		try {
			return await storage.readBuilds();
		} catch (error) {
			console.error('library: the stored builds could not be read', error);
			return [];
		}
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
				await write(storage);
			} catch (error) {
				console.error(`library: ${whatFails}`, error);
			}
		});
	}

	/**
	 * The storage, opened at the first call; the memory of the page when the browser refuses it or
	 * doesn't open it within `STORAGE_WAIT_MS`, said once.
	 */
	#opened(): Promise<LibraryStorage> {
		this.#storage ??= openedInTime(this.#openStorage()).catch((error: unknown) => {
			console.warn('library: the browser keeps nothing, the builds are kept for this visit', error);
			return memoryStorage();
		});
		return this.#storage;
	}
}

/**
 * The storage opening, or a rejection once `STORAGE_WAIT_MS` have passed without it. A storage
 * that opens later is left aside, never written to: the builds the page keeps in its memory
 * meanwhile would otherwise write over those it couldn't read.
 */
function openedInTime(opening: Promise<LibraryStorage>): Promise<LibraryStorage> {
	let timer: ReturnType<typeof setTimeout> | undefined;
	const timeout = new Promise<never>((_resolve, reject) => {
		timer = setTimeout(() => {
			reject(new Error(`the storage didn't open within ${String(STORAGE_WAIT_MS)} ms`));
		}, STORAGE_WAIT_MS);
	});
	return Promise.race([opening, timeout]).finally(() => {
		clearTimeout(timer);
	});
}

/** The library of the page, in the IndexedDB of the browser. */
export const library = new Library(openIndexedDbStorage);
