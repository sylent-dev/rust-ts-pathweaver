import { describe, expect, it, vi } from 'vitest';
import { keptInTests, openedBuild } from '#lib/page/opened-build.test-helper.ts';
import { Library, libraryBuildOf } from './library.ts';
import type { KeptOpenBuilds, LibraryBuild } from './library-storage.ts';
import { memoryStorage } from './memory-storage.test-helper.ts';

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
function openBuildsOf(...contentKeys: string[]): KeptOpenBuilds {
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
		const storage = memoryStorage({ builds: [libraryBuild('a', 1_000)] });
		const library = new Library(() => Promise.resolve(storage));
		library.keepOpened(libraryBuild('b', 2_000));
		await library.written();

		expect([...storage.builds.values()]).toEqual([
			libraryBuild('a', 1_000),
			libraryBuild('b', 2_000)
		]);
	});

	it('of a content already kept changes its time only, its file the one first kept', async () => {
		const storage = memoryStorage({ builds: [libraryBuild('a', 1_000, 1)] });
		const library = new Library(() => Promise.resolve(storage));
		library.keepOpened({ ...libraryBuild('a', 2_000, 2), fileName: 'again.build' });
		await library.written();

		expect([...storage.builds.values()]).toEqual([libraryBuild('a', 2_000, 1)]);
	});
});

describe('the open builds', () => {
	it('are kept in place of those kept before', async () => {
		const storage = memoryStorage({ openBuilds: openBuildsOf('a') });
		const library = new Library(() => Promise.resolve(storage));
		library.keepOpenBuilds(openBuildsOf('a', 'b'));
		await library.written();

		expect(await storage.readOpenBuilds()).toEqual(openBuildsOf('a', 'b'));
	});

	it('asked for during a write are written once it is done, the last asked for only', async () => {
		const writesGoOn: (() => void)[] = [];
		const storage = memoryStorage({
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
		const storage = memoryStorage();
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
});

describe('a write that fails', () => {
	it('is written to the console, and the writes after it go on', async () => {
		const error = vi.spyOn(console, 'error').mockImplementation(() => {});
		const storage = memoryStorage();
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
	it('keeps nothing, said once to the console, and the page goes on', async () => {
		const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
		const refusal = new Error('The operation is insecure.');
		const library = new Library(() => Promise.reject(refusal));
		library.keepOpened(libraryBuild('a', 1_000));
		library.keepOpenBuilds(openBuildsOf('a'));
		await library.written();

		expect(warn).toHaveBeenCalledExactlyOnceWith(
			'library: the browser keeps nothing, the page goes on without a library',
			refusal
		);
	});
});
