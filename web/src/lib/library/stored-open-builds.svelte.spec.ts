import { flushSync } from 'svelte';
import { describe, expect, it } from 'vitest';
import { OpenBuilds } from '#lib/page/open-builds.svelte.ts';
import { openedBuild } from '#lib/page/opened-build.test-helper.ts';
import { keepOpenBuildsAsTheyChange, storedOpenBuildsOf } from './stored-open-builds.svelte.ts';
import { Library } from './library.ts';
import { countedStorage } from './memory-storage.test-helper.ts';

/** The open builds, once each build of these keys is opened in turn. */
function opened(...contentKeys: string[]): OpenBuilds {
	const openBuilds = new OpenBuilds();
	for (const contentKey of contentKeys) {
		openBuilds.open(openedBuild(contentKey));
	}
	return openBuilds;
}

describe('the open builds as they are kept', () => {
	it('are none and none shown while no build is open', () => {
		expect(storedOpenBuildsOf(new OpenBuilds())).toEqual({ builds: [], shownKey: undefined });
	});

	it('are in the order of the band, each at its level, with the one shown', () => {
		const openBuilds = opened('a', 'b', 'c');
		openBuilds.show('a');
		openBuilds.showLevel(12);
		openBuilds.show('b');
		openBuilds.showLevel(40);

		expect(storedOpenBuildsOf(openBuilds)).toEqual({
			builds: [
				{ contentKey: 'a', level: 12 },
				{ contentKey: 'b', level: 40 },
				{ contentKey: 'c', level: 100 }
			],
			shownKey: 'b'
		});
	});

	it('say that none is shown, while the library is', () => {
		const openBuilds = opened('a');
		openBuilds.showNone();

		expect(storedOpenBuildsOf(openBuilds)).toEqual({
			builds: [{ contentKey: 'a', level: 100 }],
			shownKey: undefined
		});
	});
});

describe('the open builds kept as they change', () => {
	it('are kept at once, then at each change: a level, another shown, a build closed', async () => {
		const storage = countedStorage();
		const library = new Library(() => Promise.resolve(storage));
		const openBuilds = opened('a', 'b');
		const stop = keepOpenBuildsAsTheyChange(openBuilds, library);
		/** The open builds once stored, after a change. */
		const storedAfter = async (change: () => void): Promise<unknown> => {
			change();
			flushSync();
			await library.written();
			return storage.openBuildsWritten.at(-1);
		};

		expect(await storedAfter(() => {})).toEqual({
			builds: [
				{ contentKey: 'a', level: 100 },
				{ contentKey: 'b', level: 100 }
			],
			shownKey: 'b'
		});
		expect(await storedAfter(() => openBuilds.showLevel(30))).toEqual({
			builds: [
				{ contentKey: 'a', level: 100 },
				{ contentKey: 'b', level: 30 }
			],
			shownKey: 'b'
		});
		expect(await storedAfter(() => openBuilds.show('a'))).toEqual({
			builds: [
				{ contentKey: 'a', level: 100 },
				{ contentKey: 'b', level: 30 }
			],
			shownKey: 'a'
		});
		expect(await storedAfter(() => openBuilds.close('a'))).toEqual({
			builds: [{ contentKey: 'b', level: 30 }],
			shownKey: 'b'
		});
		stop();
	});

	it('are no longer kept once stopped', async () => {
		const storage = countedStorage();
		const library = new Library(() => Promise.resolve(storage));
		const openBuilds = opened('a');
		const stop = keepOpenBuildsAsTheyChange(openBuilds, library);
		flushSync();
		await library.written();
		stop();
		openBuilds.showLevel(30);
		flushSync();
		await library.written();

		expect(storage.openBuildsWritten).toEqual([
			{ builds: [{ contentKey: 'a', level: 100 }], shownKey: 'a' }
		]);
	});
});
