import { afterEach, describe, expect, it, vi } from 'vitest';
import { keptInTests, openedBuild } from '#lib/page/opened-build.test-helper.ts';
import { fileOfStoredBuild, Library, libraryBuildOf, STORAGE_WAIT_MS } from './library.ts';
import type { StoredOpenBuilds, LibraryBuild } from './library-storage.ts';
import { countedStorage } from './memory-storage.test-helper.ts';

/** A build of the library, opened at this time. */
function libraryBuild(contentKey: string, openedAtMs: number, byte = 1): LibraryBuild {
	return {
		contentKey,
		bytes: Uint8Array.of(byte),
		fileName: `${contentKey}.build`,
		openedAtMs
	};
}

/** Open builds of these keys, each at level 10, the last shown. */
function openBuildsOf(...contentKeys: string[]): StoredOpenBuilds {
	return {
		builds: contentKeys.map((contentKey) => ({ contentKey, level: 10 })),
		shownKey: contentKeys.at(-1)
	};
}

describe('a build opened', () => {
	it('is kept with its file as it was opened, the name it downloads as and the time', () => {
		const build = {
			...openedBuild('a'),
			kept: keptInTests({
				fileName: () => 'Ice Shot.build',
				fileBytes: () => Uint8Array.of(123, 125)
			})
		};

		expect(libraryBuildOf(build, 5_000)).toEqual({
			contentKey: 'a',
			bytes: Uint8Array.of(123, 125),
			fileName: 'Ice Shot.build',
			openedAtMs: 5_000
		});
	});

	it('joins the library', async () => {
		const storage = countedStorage({ builds: [libraryBuild('a', 1_000)] });
		const library = new Library(() => Promise.resolve(storage));
		library.keepOpened(libraryBuild('b', 2_000));
		await library.written();

		expect([...storage.builds.values()]).toEqual([
			libraryBuild('a', 1_000),
			libraryBuild('b', 2_000)
		]);
	});

	it('of a content already kept changes its time only, its file the one first kept', async () => {
		const storage = countedStorage({ builds: [libraryBuild('a', 1_000, 1)] });
		const library = new Library(() => Promise.resolve(storage));
		library.keepOpened({ ...libraryBuild('a', 2_000, 2), fileName: 'again.build' });
		await library.written();

		expect([...storage.builds.values()]).toEqual([libraryBuild('a', 2_000, 1)]);
	});
});

describe('a build removed', () => {
	it('leaves the library for good, after the writes asked for before', async () => {
		const storage = countedStorage({ builds: [libraryBuild('a', 1_000)] });
		const library = new Library(() => Promise.resolve(storage));
		library.keepOpened(libraryBuild('b', 2_000));
		library.remove('b');
		library.remove('c');
		await library.written();

		expect([...storage.builds.values()]).toEqual([libraryBuild('a', 1_000)]);
	});

	it('is left out of the open builds of the next visit that still name it', async () => {
		const storage = countedStorage({
			builds: [libraryBuild('a', 1_000), libraryBuild('b', 2_000)]
		});
		const library = new Library(() => Promise.resolve(storage));
		library.keepOpenBuilds(openBuildsOf('a', 'b'));
		library.remove('b');

		expect(await library.lastVisitOpenBuilds()).toEqual([
			{ file: libraryBuild('a', 1_000), level: 10, isShown: false }
		]);
	});

	it('that fails is written to the console', async () => {
		const error = vi.spyOn(console, 'error').mockImplementation(() => {});
		const library = new Library(() =>
			Promise.resolve({
				...countedStorage({ builds: [libraryBuild('a', 1_000)] }),
				removeBuild: () => Promise.reject(new Error('disk gone'))
			})
		);
		library.remove('a');
		await library.written();

		expect(error).toHaveBeenCalledExactlyOnceWith(
			'library: the build a could not be removed',
			new Error('disk gone')
		);
	});
});

describe('the open builds', () => {
	it('are kept in place of those kept before', async () => {
		const storage = countedStorage({ openBuilds: openBuildsOf('a') });
		const library = new Library(() => Promise.resolve(storage));
		library.keepOpenBuilds(openBuildsOf('a', 'b'));
		await library.written();

		expect(await storage.readOpenBuilds()).toEqual(openBuildsOf('a', 'b'));
	});

	it('asked for during a write are written once it is done, the last asked for only', async () => {
		const writesGoOn: (() => void)[] = [];
		const storage = countedStorage({
			openBuildsWrite: () =>
				new Promise((resolve) => {
					writesGoOn.push(resolve);
				})
		});
		const library = new Library(() => Promise.resolve(storage));
		library.keepOpenBuilds(openBuildsOf('a'));
		await vi.waitFor(() => {
			expect(writesGoOn).toHaveLength(1);
		});
		library.keepOpenBuilds(openBuildsOf('a', 'b'));
		library.keepOpenBuilds(openBuildsOf('a', 'b', 'c'));
		writesGoOn[0]?.();
		await vi.waitFor(() => {
			expect(writesGoOn).toHaveLength(2);
		});
		writesGoOn[1]?.();
		await library.written();

		expect(storage.openBuildsWritten).toEqual([openBuildsOf('a'), openBuildsOf('a', 'b', 'c')]);
	});

	it('are written after the builds opened before them', async () => {
		const written: string[] = [];
		const storage = countedStorage();
		const library = new Library(() =>
			Promise.resolve({
				...storage,
				writeBuild: async (build) => {
					await storage.writeBuild(build);
					written.push(`build ${build.contentKey}`);
				},
				writeOpenBuilds: async (openBuilds) => {
					await storage.writeOpenBuilds(openBuilds);
					written.push('open builds');
				}
			})
		);
		library.keepOpened(libraryBuild('a', 1_000));
		library.keepOpenBuilds(openBuildsOf('a'));
		library.keepOpened(libraryBuild('b', 2_000));
		await library.written();

		expect(written).toEqual(['build a', 'open builds', 'build b']);
	});

	it('naming a build opened while others wait are written after its file', async () => {
		const written: string[] = [];
		const storage = countedStorage();
		const library = new Library(() =>
			Promise.resolve({
				...storage,
				writeBuild: async (build) => {
					await storage.writeBuild(build);
					written.push(`build ${build.contentKey}`);
				},
				writeOpenBuilds: async (openBuilds) => {
					await storage.writeOpenBuilds(openBuilds);
					written.push(`open builds ${openBuilds.builds.map((open) => open.contentKey).join(' ')}`);
				}
			})
		);
		library.keepOpened(libraryBuild('a', 1_000));
		library.keepOpenBuilds(openBuildsOf('a'));
		library.keepOpened(libraryBuild('b', 2_000));
		library.keepOpenBuilds(openBuildsOf('a', 'b'));
		await library.written();

		expect(written).toEqual(['build a', 'open builds a', 'build b', 'open builds a b']);
	});
});

describe('the stored open builds of the last visit', () => {
	it('are read in their order, each with its file and its level, the one shown said', async () => {
		const storage = countedStorage({
			builds: [libraryBuild('a', 1_000), libraryBuild('b', 2_000), libraryBuild('c', 3_000)],
			openBuilds: {
				builds: [
					{ contentKey: 'c', level: 12 },
					{ contentKey: 'a', level: 40 }
				],
				shownKey: 'a'
			}
		});
		const library = new Library(() => Promise.resolve(storage));

		expect(await library.lastVisitOpenBuilds()).toEqual([
			{ file: libraryBuild('c', 3_000), level: 12, isShown: false },
			{ file: libraryBuild('a', 1_000), level: 40, isShown: true }
		]);
	});

	it('leave out a build whose file the library doesn’t hold', async () => {
		const storage = countedStorage({
			builds: [libraryBuild('a', 1_000)],
			openBuilds: openBuildsOf('gone', 'a')
		});
		const library = new Library(() => Promise.resolve(storage));

		expect(await library.lastVisitOpenBuilds()).toEqual([
			{ file: libraryBuild('a', 1_000), level: 10, isShown: true }
		]);
	});

	it('are none when none were stored', async () => {
		const library = new Library(() => Promise.resolve(countedStorage()));

		expect(await library.lastVisitOpenBuilds()).toEqual([]);
	});

	it('are read once the writes asked for before are done', async () => {
		const storage = countedStorage({ builds: [libraryBuild('a', 1_000)] });
		const library = new Library(() => Promise.resolve(storage));
		library.keepOpenBuilds(openBuildsOf('a'));

		expect(await library.lastVisitOpenBuilds()).toEqual([
			{ file: libraryBuild('a', 1_000), level: 10, isShown: true }
		]);
	});

	it('are undefined, written to the console, when they can’t be read', async () => {
		const error = vi.spyOn(console, 'error').mockImplementation(() => {});
		const library = new Library(() =>
			Promise.resolve({
				...countedStorage(),
				readOpenBuilds: () => Promise.reject(new Error('disk gone'))
			})
		);

		expect(await library.lastVisitOpenBuilds()).toBeUndefined();
		expect(error).toHaveBeenCalledExactlyOnceWith(
			'library: the stored open builds could not be read',
			new Error('disk gone')
		);
	});
});

describe('a stored build', () => {
	it('is read by its key once the writes asked for before are done, none when not held', async () => {
		const library = new Library(() => Promise.resolve(countedStorage()));
		library.keepOpened(libraryBuild('a', 1_000));

		expect(await library.storedBuild('a')).toEqual(libraryBuild('a', 1_000));
		expect(await library.storedBuild('b')).toBeUndefined();
	});

	it('is none, written to the console, when it can’t be read', async () => {
		const error = vi.spyOn(console, 'error').mockImplementation(() => {});
		const library = new Library(() =>
			Promise.resolve({
				...countedStorage({ builds: [libraryBuild('a', 1_000)] }),
				readBuild: () => Promise.reject(new Error('disk gone'))
			})
		);

		expect(await library.storedBuild('a')).toBeUndefined();
		expect(error).toHaveBeenCalledExactlyOnceWith(
			'library: the build a could not be read',
			new Error('disk gone')
		);
	});

	it('gives its file as it was opened, under the name it downloads as', async () => {
		const file = fileOfStoredBuild({ ...libraryBuild('a', 1_000), bytes: Uint8Array.of(123, 125) });

		expect([file.name, new Uint8Array(await file.arrayBuffer())]).toEqual([
			'a.build',
			Uint8Array.of(123, 125)
		]);
	});
});

describe('the stored builds', () => {
	it('are every build of the library, read once the writes asked for before are done', async () => {
		const storage = countedStorage({ builds: [libraryBuild('a', 1_000)] });
		const library = new Library(() => Promise.resolve(storage));
		library.keepOpened(libraryBuild('b', 2_000));

		expect(await library.storedBuilds()).toEqual([
			libraryBuild('a', 1_000),
			libraryBuild('b', 2_000)
		]);
	});

	it('are none, written to the console, when they can’t be read', async () => {
		const error = vi.spyOn(console, 'error').mockImplementation(() => {});
		const library = new Library(() =>
			Promise.resolve({
				...countedStorage({ builds: [libraryBuild('a', 1_000)] }),
				readBuilds: () => Promise.reject(new Error('disk gone'))
			})
		);

		expect(await library.storedBuilds()).toEqual([]);
		expect(error).toHaveBeenCalledExactlyOnceWith(
			'library: the stored builds could not be read',
			new Error('disk gone')
		);
	});
});

describe('a write that fails', () => {
	it('is written to the console, and the writes after it go on', async () => {
		const error = vi.spyOn(console, 'error').mockImplementation(() => {});
		const storage = countedStorage();
		const library = new Library(() =>
			Promise.resolve({
				...storage,
				writeBuild: (build) =>
					build.contentKey === 'a'
						? Promise.reject(new Error('disk full'))
						: storage.writeBuild(build)
			})
		);
		library.keepOpened(libraryBuild('a', 1_000));
		library.keepOpened(libraryBuild('b', 2_000));
		await library.written();

		expect([...storage.builds.keys()]).toEqual(['b']);
		expect(error).toHaveBeenCalledExactlyOnceWith(
			'library: a build opened could not be kept',
			new Error('disk full')
		);
	});
});

describe('a browser that refuses the storage', () => {
	it('gets its builds kept in the memory of the page for the visit, said once to the console', async () => {
		const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
		const refusal = new Error('The operation is insecure.');
		const library = new Library(() => Promise.reject(refusal));
		library.keepOpened(libraryBuild('a', 1_000));
		library.keepOpenBuilds(openBuildsOf('a'));

		expect(await library.storedBuild('a')).toEqual(libraryBuild('a', 1_000));
		expect(await library.storedBuilds()).toEqual([libraryBuild('a', 1_000)]);
		expect(await library.lastVisitOpenBuilds()).toEqual([
			{ file: libraryBuild('a', 1_000), level: 10, isShown: true }
		]);
		expect(warn).toHaveBeenCalledExactlyOnceWith(
			'library: the browser keeps nothing, the builds are kept for this visit',
			refusal
		);
	});
});

describe('a storage that opens slowly', () => {
	afterEach(() => {
		vi.useRealTimers();
	});

	it('is used when it opens just within the wait', async () => {
		vi.useFakeTimers();
		const storage = countedStorage({ builds: [libraryBuild('a', 1_000)] });
		const library = new Library(
			() =>
				new Promise((resolve) => {
					setTimeout(() => {
						resolve(storage);
					}, STORAGE_WAIT_MS - 1);
				})
		);
		const builds = library.storedBuilds();

		await vi.advanceTimersByTimeAsync(STORAGE_WAIT_MS);

		expect(await builds).toEqual([libraryBuild('a', 1_000)]);
	});

	it('that never opens is given up after the wait, the builds kept in the memory of the page, said once', async () => {
		vi.useFakeTimers();
		const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
		const library = new Library(() => new Promise(() => {}));
		library.keepOpened(libraryBuild('a', 1_000));
		let builds: LibraryBuild[] | undefined;
		void library.storedBuilds().then((stored) => {
			builds = stored;
		});

		await vi.advanceTimersByTimeAsync(STORAGE_WAIT_MS - 1);
		expect(builds).toBeUndefined();
		await vi.advanceTimersByTimeAsync(1);

		expect(builds).toEqual([libraryBuild('a', 1_000)]);
		expect(await library.lastVisitOpenBuilds()).toEqual([]);
		expect(warn).toHaveBeenCalledExactlyOnceWith(
			'library: the browser keeps nothing, the builds are kept for this visit',
			new Error(`the storage didn't open within ${String(STORAGE_WAIT_MS)} ms`)
		);
	});

	it('that opens after the wait is left aside, never written to', async () => {
		vi.useFakeTimers();
		vi.spyOn(console, 'warn').mockImplementation(() => {});
		const late = countedStorage();
		const library = new Library(
			() =>
				new Promise((resolve) => {
					setTimeout(() => {
						resolve(late);
					}, STORAGE_WAIT_MS + 1);
				})
		);
		library.keepOpened(libraryBuild('a', 1_000));
		library.keepOpenBuilds(openBuildsOf('a'));

		await vi.advanceTimersByTimeAsync(STORAGE_WAIT_MS + 1);
		await library.written();

		expect([...late.builds.values()]).toEqual([]);
		expect(late.openBuildsWritten).toEqual([]);
		expect(await library.storedBuilds()).toEqual([libraryBuild('a', 1_000)]);
	});
});
