// The library kept in the IndexedDB of a real browser.

import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
	clearIndexedDbStorage,
	type LibraryBuild,
	openIndexedDbStorage
} from './library-storage.ts';

beforeEach(async () => {
	await clearIndexedDbStorage();
});

/** A build of the library, its bytes every value a byte can have. */
function libraryBuild(contentKey: string, openedAtMs: number): LibraryBuild {
	const bytes = Uint8Array.from({ length: 256 }, (_, index) => index);
	return { contentKey, bytes, fileName: `${contentKey}.build`, openedAtMs };
}

/** Writes a record in a store of the database of Pathweaver, as another hand would. */
async function writeByHand(store: string, record: object, key?: string): Promise<void> {
	const database = await new Promise<IDBDatabase>((resolve, reject) => {
		const request = indexedDB.open('pathweaver');
		request.onsuccess = () => {
			resolve(request.result);
		};
		request.onerror = () => {
			reject(new Error('not opened'));
		};
	});
	await new Promise<void>((resolve, reject) => {
		const transaction = database.transaction(store, 'readwrite');
		transaction.objectStore(store).put(record, key);
		transaction.oncomplete = () => {
			resolve();
		};
		transaction.onabort = () => {
			reject(new Error('not written'));
		};
	});
	database.close();
}

describe('the builds of the library', () => {
	it('are read again as they were written, their bytes byte for byte, by their key', async () => {
		const storage = await openIndexedDbStorage();
		const first = libraryBuild('first', 1_000);
		const second = libraryBuild('second', 2_000);
		await storage.writeBuild(first);
		await storage.writeBuild(second);

		expect(await storage.readBuild('first')).toEqual(first);
		expect(await storage.readBuild('second')).toEqual(second);
		expect(await storage.readBuild('third')).toBeUndefined();
	});

	it('are written in place of the one of their key', async () => {
		const storage = await openIndexedDbStorage();
		await storage.writeBuild(libraryBuild('first', 1_000));
		const again = { ...libraryBuild('first', 5_000), fileName: 'again.build' };
		await storage.writeBuild(again);

		expect(await storage.readBuild('first')).toEqual(again);
	});

	it('are kept for the next opening of the database, as at the next visit', async () => {
		const build = libraryBuild('first', 1_000);
		await (await openIndexedDbStorage()).writeBuild(build);

		expect(await (await openIndexedDbStorage()).readBuild('first')).toEqual(build);
	});

	it('read as none when their record isn’t one', async () => {
		const storage = await openIndexedDbStorage();
		await writeByHand('builds', { ...libraryBuild('first', 1_000), bytes: 'text' });

		expect(await storage.readBuild('first')).toBeUndefined();
	});

	it('read as none when the time they were opened isn’t one a date can hold', async () => {
		const storage = await openIndexedDbStorage();
		await writeByHand('builds', { ...libraryBuild('first', 1_000), openedAtMs: Number.NaN });
		await writeByHand('builds', { ...libraryBuild('second', 1_000), openedAtMs: 1e20 });

		expect(await storage.readBuild('first')).toBeUndefined();
		expect(await storage.readBuild('second')).toBeUndefined();
	});

	it('are read all at once, those whose record isn’t one left out', async () => {
		const storage = await openIndexedDbStorage();
		const first = libraryBuild('first', 1_000);
		const third = libraryBuild('third', 3_000);
		await storage.writeBuild(first);
		await writeByHand('builds', { ...libraryBuild('second', 2_000), bytes: 'text' });
		await storage.writeBuild(third);

		const builds = await storage.readBuilds();
		builds.sort((one, other) => one.openedAtMs - other.openedAtMs);
		expect(builds).toEqual([first, third]);
	});

	it('are removed for good by their key, the others kept', async () => {
		const storage = await openIndexedDbStorage();
		const first = libraryBuild('first', 1_000);
		await storage.writeBuild(first);
		await storage.writeBuild(libraryBuild('second', 2_000));
		await storage.removeBuild('second');
		await storage.removeBuild('third');

		expect(await (await openIndexedDbStorage()).readBuilds()).toEqual([first]);
	});

	it('are none at once before any is kept', async () => {
		expect(await (await openIndexedDbStorage()).readBuilds()).toEqual([]);
	});
});

describe('the open builds', () => {
	it('are none before they are kept', async () => {
		const storage = await openIndexedDbStorage();

		expect(await storage.readOpenBuilds()).toBeUndefined();
	});

	it('are read again as they were last stored, for the next visit', async () => {
		const storage = await openIndexedDbStorage();
		await storage.writeOpenBuilds({
			builds: [{ contentKey: 'first', level: 12 }],
			shownKey: 'first'
		});
		const last = {
			builds: [
				{ contentKey: 'second', level: 40 },
				{ contentKey: 'first', level: 12 }
			],
			shownKey: 'second'
		};
		await storage.writeOpenBuilds(last);

		expect(await (await openIndexedDbStorage()).readOpenBuilds()).toEqual(last);
	});

	it('keep that no build was shown', async () => {
		const storage = await openIndexedDbStorage();
		const none = { builds: [{ contentKey: 'first', level: 12 }], shownKey: undefined };
		await storage.writeOpenBuilds(none);

		expect(await storage.readOpenBuilds()).toEqual(none);
	});

	it('read as none when their record isn’t one', async () => {
		const storage = await openIndexedDbStorage();
		await writeByHand(
			'open-builds',
			{ builds: [{ contentKey: 'first', level: '12' }], shownKey: 'first' },
			'open-builds'
		);

		expect(await storage.readOpenBuilds()).toBeUndefined();
	});

	it('read with a level that isn’t a number as it is, the page bringing it among its levels', async () => {
		const storage = await openIndexedDbStorage();
		const written = {
			builds: [
				{ contentKey: 'first', level: Number.NaN },
				{ contentKey: 'second', level: 20 }
			],
			shownKey: 'first'
		};
		await writeByHand('open-builds', written, 'open-builds');

		expect(await storage.readOpenBuilds()).toEqual(written);
	});
});

describe('a browser that refuses the storage', () => {
	it('rejects the opening of the library', async () => {
		vi.spyOn(indexedDB, 'open').mockImplementation(() => {
			throw new DOMException('The operation is insecure.', 'SecurityError');
		});

		await expect(openIndexedDbStorage()).rejects.toThrow('insecure');
	});
});
