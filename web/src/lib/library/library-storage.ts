// Where the library is kept in the browser (specs.md, Library): IndexedDB, written by hand
// (docs/technical-choices.md, Library and What a browser keeps). The page reads it through
// `LibraryStorage`, the seam that the tests in Node replace by a storage in memory.

/** A build of the library as it is stored: its file as it was opened, and when it was opened last. */
export interface LibraryBuild {
	/** The key of its content, which names it (specs.md, Opening builds). */
	readonly contentKey: string;
	/** The bytes of its file as it was opened, which it is read again from and downloads as. */
	readonly bytes: Uint8Array;
	/** The name of the file it downloads as, which names it when it can no longer be read. */
	readonly fileName: string;
	/** When it was opened last, in milliseconds since 1970 (`Date.now()`). */
	readonly openedAtMs: number;
}

/** An open build as it is stored: the key of its content and the level it is shown at. */
export interface StoredOpenBuild {
	readonly contentKey: string;
	readonly level: number;
}

/** The open builds of the page as they are stored, to open again at the next visit. */
export interface StoredOpenBuilds {
	/** In the order of their band. */
	readonly builds: readonly StoredOpenBuild[];
	/** The key of the build shown, none when no build is shown. */
	readonly shownKey: string | undefined;
}

/** What the page keeps in the browser and reads again at the next visit. */
export interface LibraryStorage {
	/** The build of the library of a content key, none when the library doesn't hold it. */
	readBuild(contentKey: string): Promise<LibraryBuild | undefined>;
	/** Every build of the library, in no order; a record that isn't a build left out. */
	readBuilds(): Promise<LibraryBuild[]>;
	/** Keeps a build in the library, in place of the one of its content key. */
	writeBuild(build: LibraryBuild): Promise<void>;
	/** Takes the build of a content key out of the library, for good; nothing when it holds none. */
	removeBuild(contentKey: string): Promise<void>;
	/** The open builds stored last, none when none were. */
	readOpenBuilds(): Promise<StoredOpenBuilds | undefined>;
	/** Stores the open builds, in place of those stored before. */
	writeOpenBuilds(openBuilds: StoredOpenBuilds): Promise<void>;
}

/** The database of Pathweaver in the browser, and its version, raised when its stores change. */
const DATABASE_NAME = 'pathweaver';
const DATABASE_VERSION = 1;
/** The builds of the library, by the key of their content. */
const BUILDS_STORE = 'builds';
/** The open builds, one record under `OPEN_BUILDS_KEY`. */
const OPEN_BUILDS_STORE = 'open-builds';
const OPEN_BUILDS_KEY = 'open-builds';

/**
 * Opens the library kept in IndexedDB, creating its stores at the first visit. Rejects when the
 * browser refuses to keep anything (its settings block the data of sites): the one sign of it
 * (docs/technical-choices.md, What a browser keeps).
 */
export async function openIndexedDbStorage(): Promise<LibraryStorage> {
	const database = await openDatabase();
	return {
		readBuild: async (contentKey) =>
			libraryBuildFrom(await readRecord(database, BUILDS_STORE, contentKey)),
		readBuilds: async () =>
			(await readRecords(database, BUILDS_STORE)).flatMap((record) => {
				const build = libraryBuildFrom(record);
				return build === undefined ? [] : [build];
			}),
		writeBuild: (build) => writeRecord(database, BUILDS_STORE, build),
		removeBuild: (contentKey) => removeRecord(database, BUILDS_STORE, contentKey),
		readOpenBuilds: async () =>
			storedOpenBuildsFrom(await readRecord(database, OPEN_BUILDS_STORE, OPEN_BUILDS_KEY)),
		writeOpenBuilds: (openBuilds) =>
			writeRecord(database, OPEN_BUILDS_STORE, openBuilds, OPEN_BUILDS_KEY)
	};
}

/**
 * Empties the stores of the library, for the tests, which start each from an empty library;
 * rather than deleting the database, which the library of the page keeps open.
 */
export async function clearIndexedDbStorage(): Promise<void> {
	const database = await openDatabase();
	await new Promise<void>((resolve, reject) => {
		const transaction = database.transaction([BUILDS_STORE, OPEN_BUILDS_STORE], 'readwrite');
		transaction.objectStore(BUILDS_STORE).clear();
		transaction.objectStore(OPEN_BUILDS_STORE).clear();
		transaction.oncomplete = () => {
			resolve();
		};
		transaction.onabort = () => {
			reject(transaction.error ?? new Error('the library could not be emptied'));
		};
	});
	database.close();
}

/** Opens the database, creating its stores when it is new. */
function openDatabase(): Promise<IDBDatabase> {
	return new Promise((resolve, reject) => {
		// `indexedDB.open` itself throws in a browser that refuses the storage (a `SecurityError`).
		const request = indexedDB.open(DATABASE_NAME, DATABASE_VERSION);
		request.onupgradeneeded = () => {
			const database = request.result;
			database.createObjectStore(BUILDS_STORE, { keyPath: 'contentKey' });
			database.createObjectStore(OPEN_BUILDS_STORE);
		};
		request.onsuccess = () => {
			const database = request.result;
			// A page of a later version, raising the version of the database, waits until this one
			// lets it go: this page then keeps nothing more, rather than blocking the newer one.
			database.onversionchange = () => {
				database.close();
			};
			resolve(database);
		};
		request.onerror = () => {
			reject(request.error ?? new Error('the database could not be opened'));
		};
	});
}

/** The record of a key in a store, as the browser gives it back, none when there is none. */
function readRecord(database: IDBDatabase, store: string, key: string): Promise<unknown> {
	return new Promise((resolve, reject) => {
		const request = database.transaction(store, 'readonly').objectStore(store).get(key);
		request.onsuccess = () => {
			resolve(request.result);
		};
		request.onerror = () => {
			reject(request.error ?? new Error(`the record ${key} of ${store} could not be read`));
		};
	});
}

/** Every record of a store, as the browser gives them back. */
function readRecords(database: IDBDatabase, store: string): Promise<unknown[]> {
	return new Promise((resolve, reject) => {
		const request = database.transaction(store, 'readonly').objectStore(store).getAll();
		request.onsuccess = () => {
			resolve(request.result);
		};
		request.onerror = () => {
			reject(request.error ?? new Error(`the records of ${store} could not be read`));
		};
	});
}

/**
 * Writes a record in a store, under its key (`key`, or the one its store reads in it); settles
 * once the browser has written it.
 */
function writeRecord(
	database: IDBDatabase,
	store: string,
	record: object,
	key?: string
): Promise<void> {
	return changeStore(database, store, `a record of ${store} could not be written`, (objectStore) =>
		objectStore.put(record, key)
	);
}

/** Removes the record of a key from a store; settles once the browser has removed it. */
function removeRecord(database: IDBDatabase, store: string, key: string): Promise<void> {
	return changeStore(
		database,
		store,
		`the record ${key} of ${store} could not be removed`,
		(objectStore) => objectStore.delete(key)
	);
}

/**
 * Changes a store in a transaction of its own; settles once the browser has written the change,
 * rejects with its error, or this one when it gives none.
 */
function changeStore(
	database: IDBDatabase,
	store: string,
	whatFails: string,
	change: (objectStore: IDBObjectStore) => void
): Promise<void> {
	return new Promise((resolve, reject) => {
		const transaction = database.transaction(store, 'readwrite');
		change(transaction.objectStore(store));
		transaction.oncomplete = () => {
			resolve();
		};
		// An error of the request aborts its transaction: `onabort` hears both, the disk full too.
		transaction.onabort = () => {
			reject(transaction.error ?? new Error(whatFails));
		};
	});
}

/** Whether a value read from the storage is an object, whose fields can then be read. */
function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === 'object' && value !== null;
}

/**
 * Whether a value read from the storage is a time a date can hold, in milliseconds since 1970:
 * not `NaN`, nor past the dates of JavaScript, which `Intl.DateTimeFormat` refuses with an error.
 */
function isTimeMs(value: unknown): value is number {
	return typeof value === 'number' && !Number.isNaN(new Date(value).getTime());
}

/**
 * A build of the library read from the storage, none when it isn't one (a record written by
 * another hand, in the tools of the browser).
 */
function libraryBuildFrom(value: unknown): LibraryBuild | undefined {
	if (!isRecord(value)) {
		return undefined;
	}
	const { contentKey, bytes, fileName, openedAtMs } = value;
	return typeof contentKey === 'string' &&
		bytes instanceof Uint8Array &&
		typeof fileName === 'string' &&
		isTimeMs(openedAtMs)
		? { contentKey, bytes, fileName, openedAtMs }
		: undefined;
}

/**
 * The open builds read from the storage, none when they aren't such a record; a level read as it
 * is, `NaN` included, which the page brings among those of its build (`OpenBuilds.reopenAll`).
 */
function storedOpenBuildsFrom(value: unknown): StoredOpenBuilds | undefined {
	if (!isRecord(value) || !Array.isArray(value.builds)) {
		return undefined;
	}
	const builds: StoredOpenBuild[] = [];
	for (const build of value.builds) {
		if (!isRecord(build)) {
			return undefined;
		}
		const { contentKey, level } = build;
		if (typeof contentKey !== 'string' || typeof level !== 'number') {
			return undefined;
		}
		builds.push({ contentKey, level });
	}
	const { shownKey } = value;
	return shownKey === undefined || typeof shownKey === 'string' ? { builds, shownKey } : undefined;
}
