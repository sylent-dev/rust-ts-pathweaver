// The rows of the library (specs.md, Library and Window layout): what the home page lists of each
// build of the library, the last opened first. Its builds are read again by the core once, when
// the page first needs them, each let go at once; then the rows follow the builds opened, without
// reading them again. The one way the page adds a build to the library or removes one, so that
// its rows and the builds it stores always go together (the open builds are stored apart, without
// a row: stored-open-builds.svelte.ts).

import type { ReadBuild, ShownBuild } from '#lib/core.ts';
import { readStoredBytes } from '#lib/page/read-files.ts';
import { type Library, library, libraryBuildOf } from './library.ts';

/** What a row of the library shows of a build, and when it was opened last. */
export interface LibraryRow extends Pick<
	ShownBuild,
	'contentKey' | 'name' | 'author' | 'ascendancy'
> {
	readonly levels: Pick<ShownBuild['levels'], 'lowest' | 'highest' | 'isSnapshot'>;
	/** When it was opened last, in milliseconds since 1970 (`Date.now()`). */
	readonly openedAtMs: number;
}

/** The row of a build the core has read, opened last at this time. */
export function libraryRowOf(build: ShownBuild, openedAtMs: number): LibraryRow {
	const { contentKey, name, author, ascendancy, levels } = build;
	const { lowest, highest, isSnapshot } = levels;
	return {
		contentKey,
		name,
		author,
		ascendancy,
		levels: { lowest, highest, isSnapshot },
		openedAtMs
	};
}

/** The rows of the library, read once, then kept up to date as builds open or are removed. */
export class LibraryRows {
	readonly #library: Library;
	/** The rows, the last opened first. */
	#rows = $state.raw<readonly LibraryRow[]>([]);
	#isRead = $state(false);
	/** The builds of the library being read again, none before the first call. */
	#reading: Promise<void> | undefined;
	/**
	 * The keys of the builds removed, whose rows the library being read would otherwise bring back;
	 * a row placed again is later than the one read, which can't take its place.
	 */
	// eslint-disable-next-line svelte/prefer-svelte-reactivity -- read by the rows' rules only, never drawn.
	readonly #removedKeys = new Set<string>();

	constructor(library: Library) {
		this.#library = library;
	}

	/** The rows, the last opened first: those read and those of the builds opened since. */
	get rows(): readonly LibraryRow[] {
		return this.#rows;
	}

	/**
	 * How many builds the library lists: none until it is read, so that the page never takes a
	 * library it hasn't read for an empty one.
	 */
	get count(): number | undefined {
		return this.#isRead ? this.#rows.length : undefined;
	}

	/**
	 * Whether the library holds builds: as soon as one has a row, a build opened or opened again;
	 * none while it is unknown, until the library is read.
	 */
	get holdsBuilds(): boolean | undefined {
		return this.#rows.length > 0 ? true : this.#isRead ? false : undefined;
	}

	/**
	 * Reads the builds of the library again, at the first call of the page's lifetime, each by
	 * the core, then let go: a build it can no longer read has no row, its file left in the
	 * storage (specs.md, Library). The builds opened meanwhile keep their row, and those removed
	 * meanwhile get none. Never rejected: when the core can't load, which the page already says,
	 * the rows are those of the builds opened.
	 */
	readOnce(): Promise<void> {
		this.#reading ??= this.#readAll();
		return this.#reading;
	}

	/**
	 * Keeps a build opened in the library, at this time, and places its row: the first of the
	 * library.
	 */
	keepOpened(build: ReadBuild, openedAtMs: number): void {
		this.#library.keepOpened(libraryBuildOf(build, openedAtMs));
		this.place(libraryRowOf(build, openedAtMs));
	}

	/**
	 * Places the row of a build at its time, in place of the row of its content when it was opened
	 * later: a build opened, or one opened again at the next visit, which the library holds already
	 * at the time it was opened.
	 */
	place(row: LibraryRow): void {
		this.#rows = withRow(this.#rows, row);
	}

	/** Removes a build from the library for good, and its row, the library read or not. */
	remove(contentKey: string): void {
		this.#library.remove(contentKey);
		this.#removedKeys.add(contentKey);
		this.#rows = this.#rows.filter((row) => row.contentKey !== contentKey);
	}

	/**
	 * Forgets the rows and that the library was read, as a fresh page, at the end of a test, once
	 * the library being read is read, which would give its rows after.
	 */
	async forget(): Promise<void> {
		await this.#reading;
		this.#rows = [];
		this.#isRead = false;
		this.#reading = undefined;
		this.#removedKeys.clear();
	}

	async #readAll(): Promise<void> {
		let rowsRead: LibraryRow[] = [];
		try {
			rowsRead = await rowsOf(await this.#library.storedBuilds());
		} catch (error) {
			console.error('library: the stored builds could not be read again', error);
		}
		this.#rows = rowsRead
			.filter((row) => !this.#removedKeys.has(row.contentKey))
			.reduce(withRow, this.#rows);
		this.#isRead = true;
	}
}

/** The rows of the builds of the library the core reads, each build let go once its row is made. */
async function rowsOf(
	builds: readonly { bytes: Uint8Array; openedAtMs: number }[]
): Promise<LibraryRow[]> {
	const rows: LibraryRow[] = [];
	for (const { bytes, openedAtMs } of builds) {
		const readBuild = await readStoredBytes(bytes);
		if (readBuild.kind === 'build') {
			rows.push(libraryRowOf(readBuild.build, openedAtMs));
			readBuild.build.kept.free();
		}
	}
	return rows;
}

/**
 * The rows with this one in place of the row of its content, the later opened of the two kept;
 * the last opened first, two opened at the same time in the order of their keys.
 */
function withRow(rows: readonly LibraryRow[], row: LibraryRow): readonly LibraryRow[] {
	const rowOfSameContent = rows.find((other) => other.contentKey === row.contentKey);
	if (rowOfSameContent !== undefined && rowOfSameContent.openedAtMs >= row.openedAtMs) {
		return rows;
	}
	return [...rows.filter((other) => other.contentKey !== row.contentKey), row].sort(
		(one, other) =>
			other.openedAtMs - one.openedAtMs || (one.contentKey < other.contentKey ? -1 : 1)
	);
}

/** The rows of the library of the page. */
export const libraryRows = new LibraryRows(library);
