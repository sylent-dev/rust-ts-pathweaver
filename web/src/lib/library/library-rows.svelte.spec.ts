import { describe, expect, it, vi } from 'vitest';
import { openedBuild } from '#lib/page/opened-build.test-helper.ts';
import { readStoredBytes } from '#lib/page/read-files.ts';
import { Library } from './library.ts';
import { type LibraryRow, LibraryRows, libraryRowOf } from './library-rows.svelte.ts';
import type { LibraryBuild } from './library-storage.ts';
import { type CountedStorage, countedStorage } from './memory-storage.test-helper.ts';

/** A build of the library whose file is this JSON, opened at this time. */
function libraryBuild(contentKey: string, json: string, openedAtMs: number): LibraryBuild {
	return {
		contentKey,
		bytes: new TextEncoder().encode(json),
		fileName: `${contentKey}.build`,
		openedAtMs
	};
}

/** The rows of a library holding these builds, its storage in memory. */
function rowsOf(builds: LibraryBuild[] = []): LibraryRows {
	return storedRowsOf(builds).rows;
}

/** The rows of a library holding these builds, its library and its storage in memory. */
function storedRowsOf(builds: LibraryBuild[] = []): {
	rows: LibraryRows;
	library: Library;
	storage: CountedStorage;
} {
	const storage = countedStorage({ builds });
	const library = new Library(() => Promise.resolve(storage));
	return { rows: new LibraryRows(library), library, storage };
}

/** A row of a build of the tests, named after its key, from level 1 to 100, opened at this time. */
function rowOf(contentKey: string, openedAtMs: number): LibraryRow {
	return libraryRowOf(openedBuild(contentKey), openedAtMs);
}

describe('the row of a build', () => {
	it('holds its name, its author, its ascendancy, its levels and when it was opened', () => {
		const build = {
			...openedBuild('a'),
			author: 'Someone',
			ascendancy: 'Warrior1',
			levels: { lowest: 4, highest: 60, markers: [12], changeCounts: [], isSnapshot: false }
		};

		expect(libraryRowOf(build, 5_000)).toEqual({
			contentKey: 'a',
			name: 'a',
			author: 'Someone',
			ascendancy: 'Warrior1',
			levels: { lowest: 4, highest: 60, isSnapshot: false },
			openedAtMs: 5_000
		});
	});
});

describe('the rows of the library', () => {
	it('are none, and their number unknown, until the library is read', () => {
		const rows = rowsOf([libraryBuild('a', '{ "name": "A" }', 1_000)]);

		expect(rows.rows).toEqual([]);
		expect(rows.count).toBeUndefined();
	});

	it('are read again by the core, the last opened first', async () => {
		const rows = rowsOf([
			libraryBuild('a', '{ "name": "Older" }', 1_000),
			libraryBuild(
				'b',
				JSON.stringify({
					name: 'Newer',
					author: 'Someone',
					ascendancy: 'Mercenary3',
					skills: [
						{ id: 'Metadata/Items/Gems/SkillGemIceShot', level_interval: [4, 60] },
						{ id: 'Metadata/Items/Gems/SkillGemFreezingSalvo', level_interval: [30, 60] }
					]
				}),
				2_000
			)
		]);
		await rows.readOnce();

		// Their keys as the core computes them.
		expect(rows.rows).toEqual([
			{
				contentKey: expect.any(String),
				name: 'Newer',
				author: 'Someone',
				ascendancy: 'Mercenary3',
				levels: { lowest: 4, highest: 60, isSnapshot: false },
				openedAtMs: 2_000
			},
			{
				contentKey: expect.any(String),
				name: 'Older',
				author: undefined,
				ascendancy: undefined,
				levels: { lowest: 1, highest: 100, isSnapshot: true },
				openedAtMs: 1_000
			}
		]);
		expect(rows.count).toBe(2);
	});

	it('leave out a build the core can no longer read', async () => {
		const rows = rowsOf([
			libraryBuild('a', '{ "name": "Read" }', 1_000),
			libraryBuild('b', '{ "name": ', 2_000)
		]);
		await rows.readOnce();

		expect(rows.rows.map((row) => row.name)).toEqual(['Read']);
		expect(rows.count).toBe(1);
	});

	it('are read once, whatever the number of calls', async () => {
		const storage = countedStorage({ builds: [libraryBuild('a', '{ "name": "A" }', 1_000)] });
		const readBuilds = vi.spyOn(storage, 'readBuilds');
		const rows = new LibraryRows(new Library(() => Promise.resolve(storage)));
		await Promise.all([rows.readOnce(), rows.readOnce()]);
		await rows.readOnce();

		expect(readBuilds).toHaveBeenCalledOnce();
	});

	it('are none, their number known, in a library that holds none', async () => {
		const rows = rowsOf();
		await rows.readOnce();

		expect(rows.rows).toEqual([]);
		expect(rows.count).toBe(0);
	});

	it('of two builds opened at the same time are in the order of their keys', async () => {
		const rows = rowsOf();
		rows.place(rowOf('b', 1_000));
		rows.place(rowOf('a', 1_000));
		rows.place(rowOf('c', 1_000));

		expect(rows.rows.map((row) => row.contentKey)).toEqual(['a', 'b', 'c']);
	});
});

describe('a build opened', () => {
	it('is kept in the library with its row, at its time', async () => {
		const { rows, library, storage } = storedRowsOf();
		rows.keepOpened(openedBuild('a'), 1_000);
		await library.written();

		expect(storage.builds.get('a')?.openedAtMs).toBe(1_000);
		expect(rows.rows).toEqual([rowOf('a', 1_000)]);
	});

	it('gets its row first, before the library is read', () => {
		const rows = rowsOf();
		rows.place(rowOf('a', 1_000));
		rows.place(rowOf('b', 2_000));

		expect(rows.rows).toEqual([rowOf('b', 2_000), rowOf('a', 1_000)]);
		expect(rows.count).toBeUndefined();
	});

	it('again moves its row first, its time changed', () => {
		const rows = rowsOf();
		rows.place(rowOf('a', 1_000));
		rows.place(rowOf('b', 2_000));
		rows.place(rowOf('a', 3_000));

		expect(rows.rows).toEqual([rowOf('a', 3_000), rowOf('b', 2_000)]);
	});

	it('while the library is read keeps its row, later than the one read', async () => {
		const json = '{ "name": "A" }';
		const contentKey = await contentKeyOf(json);
		const rows = rowsOf([libraryBuild(contentKey, json, 1_000)]);
		const read = rows.readOnce();
		rows.place({ ...rowOf(contentKey, 5_000), name: 'A' });
		await read;

		expect(rows.rows.map((row) => [row.name, row.openedAtMs])).toEqual([['A', 5_000]]);
		expect(rows.count).toBe(1);
	});

	it('after the library is read counts among its rows', async () => {
		const rows = rowsOf([libraryBuild('a', '{ "name": "A" }', 1_000)]);
		await rows.readOnce();
		rows.place(rowOf('b', 2_000));

		expect(rows.rows.map((row) => row.name)).toEqual(['b', 'A']);
		expect(rows.count).toBe(2);
	});
});

describe('a build removed', () => {
	it('leaves the library with its row', async () => {
		const { rows, library, storage } = storedRowsOf([libraryBuild('a', '{ "name": "A" }', 1_000)]);
		rows.place(rowOf('a', 1_000));
		rows.remove('a');
		await library.written();

		expect([...storage.builds.keys()]).toEqual([]);
		expect(rows.rows).toEqual([]);
	});

	it('loses its row, the others in their order', async () => {
		const rows = rowsOf([libraryBuild('a', '{ "name": "A" }', 1_000)]);
		await rows.readOnce();
		rows.place(rowOf('b', 2_000));
		rows.place(rowOf('c', 3_000));
		rows.remove('b');

		expect(rows.rows.map((row) => row.name)).toEqual(['c', 'A']);
		expect(rows.count).toBe(2);
	});

	it('while the library is read gets no row back from it', async () => {
		const json = '{ "name": "A" }';
		const contentKey = await contentKeyOf(json);
		const rows = rowsOf([libraryBuild(contentKey, json, 1_000)]);
		rows.place({ ...rowOf(contentKey, 1_000), name: 'A' });
		const read = rows.readOnce();
		rows.remove(contentKey);
		await read;

		expect(rows.rows).toEqual([]);
		expect(rows.count).toBe(0);
	});

	it('opened again gets its row back, the library read or not', async () => {
		const json = '{ "name": "A" }';
		const contentKey = await contentKeyOf(json);
		const rows = rowsOf([libraryBuild(contentKey, json, 1_000)]);
		const read = rows.readOnce();
		rows.remove(contentKey);
		rows.place({ ...rowOf(contentKey, 5_000), name: 'A' });
		await read;

		expect(rows.rows.map((row) => [row.name, row.openedAtMs])).toEqual([['A', 5_000]]);
	});
});

/** The key of the content of a build of this JSON, as the core computes it. */
async function contentKeyOf(json: string): Promise<string> {
	const read = await readStoredBytes(new TextEncoder().encode(json));
	if (read.kind !== 'build') {
		throw new Error('not a build');
	}
	read.build.kept.free();
	return read.build.contentKey;
}
