// The open builds of the last visit opened again, in a real browser, read by the real core.

import { flushSync } from 'svelte';
import { afterEach, describe, expect, it } from 'vitest';
import { openBuilds } from '#lib/page/open-builds.svelte.ts';
import { Opening } from '#lib/page/opening.svelte.ts';
import { resetPageState } from '#lib/page/page-state.test-helper.ts';
import { LastVisit } from './last-visit.svelte.ts';
import { Library } from './library.ts';
import type { LibraryBuild } from './library-storage.ts';
import { type MemoryStorage, memoryStorage } from './memory-storage.test-helper.ts';

afterEach(async () => {
	await resetPageState();
});

/** A build of the library, from the text of its file. */
function libraryBuild(contentKey: string, text: string): LibraryBuild {
	return {
		contentKey,
		bytes: new TextEncoder().encode(text),
		fileName: `${contentKey}.build`,
		openedAtMs: 1_000
	};
}

/** The last visit of a page whose library is kept in this storage, and that library. */
function lastVisitOf(storage: MemoryStorage): { lastVisit: LastVisit; library: Library } {
	const library = new Library(() => Promise.resolve(storage));
	return { lastVisit: new LastVisit(library, new Opening(), openBuilds), library };
}

describe('the next visit', () => {
	it('opens again the open builds kept, the page waiting until they are open', async () => {
		const storage = memoryStorage({
			builds: [libraryBuild('a', '{ "name": "A" }'), libraryBuild('b', '{ "name": "B" }')],
			openBuilds: {
				builds: [
					{ contentKey: 'a', level: 12 },
					{ contentKey: 'b', level: 30 }
				],
				shownKey: 'a'
			}
		});
		const { lastVisit } = lastVisitOf(storage);

		const before = lastVisit.isReopening;
		await lastVisit.reopenOnce();

		expect([before, lastVisit.isReopening]).toEqual([true, false]);
		expect(openBuilds.all.map((build) => [build.name, openBuilds.levelOf(build)])).toEqual([
			['A', 12],
			['B', 30]
		]);
		expect(openBuilds.current?.name).toBe('A');
	});

	it('waits for nothing when no build was open', async () => {
		const { lastVisit } = lastVisitOf(memoryStorage());

		await lastVisit.reopenOnce();

		expect([lastVisit.isReopening, openBuilds.all]).toEqual([false, []]);
	});

	it('keeps the open builds as they change once they are open again, not before', async () => {
		const storage = memoryStorage({
			builds: [libraryBuild('a', '{ "name": "A" }')],
			openBuilds: { builds: [{ contentKey: 'a', level: 12 }], shownKey: 'a' }
		});
		const { lastVisit, library } = lastVisitOf(storage);

		const reopened = lastVisit.reopenOnce();
		flushSync();
		const keptWhileReopening = [...storage.openBuildsWritten];
		await reopened;
		flushSync();
		await library.written();
		const keptOnceOpen = storage.openBuildsWritten.at(-1);
		openBuilds.showLevel(40);
		flushSync();
		await library.written();

		const contentKey = openBuilds.current?.contentKey ?? '';
		expect([keptWhileReopening, keptOnceOpen, storage.openBuildsWritten.at(-1)]).toEqual([
			[],
			{ builds: [{ contentKey, level: 12 }], shownKey: contentKey },
			{ builds: [{ contentKey, level: 40 }], shownKey: contentKey }
		]);
	});

	it('opens them again once in the lifetime of the page', async () => {
		const storage = memoryStorage({
			builds: [libraryBuild('a', '{ "name": "A" }')],
			openBuilds: { builds: [{ contentKey: 'a', level: 12 }], shownKey: 'a' }
		});
		const { lastVisit } = lastVisitOf(storage);
		await lastVisit.reopenOnce();
		openBuilds.close(openBuilds.current?.contentKey ?? '');

		await lastVisit.reopenOnce();

		expect(openBuilds.all).toEqual([]);
	});
});
