import { flushSync } from 'svelte';
import { describe, expect, it } from 'vitest';
import { OpenBuilds, type LevelStep, type OpenBuild } from './open-builds.svelte.ts';
import { keptInTests } from './opened-build.test-helper.ts';

/** A build as the core reads it, from level 1 to 100, with its markers. */
function build(contentKey: string, markers: number[] = []): OpenBuild {
	return {
		contentKey,
		levels: { lowest: 1, highest: 100, markers, changeCounts: [], isSnapshot: false },
		kept: keptInTests()
	};
}

/** A guide of the maps, from level 65 to the highest level given. */
function mapsGuide(highest = 100): OpenBuild {
	return {
		contentKey: 'maps',
		levels: { lowest: 65, highest, markers: [], changeCounts: [], isSnapshot: false },
		kept: keptInTests()
	};
}

/**
 * A build whose keeping in the core is watched: each one let go writes its name in `freed`, and
 * throws when let go twice, as wasm-bindgen does.
 */
function watched(contentKey: string, name: string, freed: string[]): OpenBuild {
	const kept = keptInTests();
	return {
		...build(contentKey),
		kept: {
			free: () => {
				kept.free();
				freed.push(name);
			}
		}
	};
}

/** The open builds, once each of the builds given is opened in turn. */
function opened(...builds: OpenBuild[]): OpenBuilds {
	const openBuilds = new OpenBuilds();
	for (const read of builds) {
		openBuilds.open(read);
	}
	return openBuilds;
}

/** The keys of the open builds, in their order. */
function keys(openBuilds: OpenBuilds): string[] {
	return openBuilds.all.map((open) => open.contentKey);
}

describe('opening a build', () => {
	it('shows nothing while no build is open', () => {
		const openBuilds = new OpenBuilds();
		expect(openBuilds.all).toEqual([]);
		expect(openBuilds.current).toBeUndefined();
	});

	it('adds it to the list and shows it at the highest level it covers', () => {
		const maps = mapsGuide(90);
		const openBuilds = opened(build('a'), maps);
		expect(keys(openBuilds)).toEqual(['a', 'maps']);
		expect(openBuilds.current).toBe(maps);
		expect(openBuilds.level).toBe(90);
	});

	it('shows the build already open rather than adding the same content again', () => {
		const openBuilds = opened(build('a'), build('b'));
		openBuilds.show('a');
		openBuilds.showLevel(20);
		openBuilds.show('b');
		openBuilds.open(build('a'));
		expect(keys(openBuilds)).toEqual(['a', 'b']);
		expect(openBuilds.current?.contentKey).toBe('a');
		expect(openBuilds.level).toBe(20);
	});
});

describe('opening again the builds of the last visit', () => {
	it('adds them after the open builds, each at the level it was left at, the one shown then shown', () => {
		const openBuilds = opened(build('a'));
		openBuilds.reopenAll([
			{ build: build('b'), level: 12, isShown: false },
			{ build: build('c'), level: 40, isShown: true },
			{ build: build('d'), level: 70, isShown: false }
		]);
		expect(keys(openBuilds)).toEqual(['a', 'b', 'c', 'd']);
		expect([openBuilds.current?.contentKey, openBuilds.level]).toEqual(['c', 40]);
		expect(openBuilds.all.map((open) => openBuilds.levelOf(open))).toEqual([100, 12, 40, 70]);
	});

	it('brings a level among those the build covers now, a whole level', () => {
		const openBuilds = new OpenBuilds();
		openBuilds.reopenAll([
			{ build: mapsGuide(90), level: 95, isShown: false },
			{ build: build('b'), level: 0, isShown: false },
			{ build: build('c'), level: 20.4, isShown: true }
		]);
		expect(openBuilds.all.map((open) => openBuilds.levelOf(open))).toEqual([90, 1, 20]);
	});

	it('opens at its highest level a build whose level isn’t a number, as a build opened', () => {
		const openBuilds = new OpenBuilds();
		openBuilds.reopenAll([
			{ build: mapsGuide(90), level: Number.NaN, isShown: false },
			{ build: build('b'), level: Number.POSITIVE_INFINITY, isShown: true }
		]);
		expect(openBuilds.all.map((open) => openBuilds.levelOf(open))).toEqual([90, 100]);
	});

	it('shows none when none was shown, or the one shown can no longer be read', () => {
		const openBuilds = new OpenBuilds();
		openBuilds.reopenAll([
			{ build: build('a'), level: 12, isShown: false },
			{ build: build('b'), level: 40, isShown: false }
		]);
		expect([keys(openBuilds), openBuilds.current]).toEqual([['a', 'b'], undefined]);
	});

	it('keeps the build shown when none of them was', () => {
		const openBuilds = opened(build('a'));
		openBuilds.reopenAll([{ build: build('b'), level: 40, isShown: false }]);
		expect([keys(openBuilds), openBuilds.current?.contentKey]).toEqual([['a', 'b'], 'a']);
	});

	it('shows the build already open of the same content, at its level, the one given let go', () => {
		const freed: string[] = [];
		const openBuilds = opened(build('a'), build('b'));
		openBuilds.show('a');
		openBuilds.showLevel(20);
		openBuilds.show('b');
		openBuilds.reopenAll([{ build: watched('a', 'again', freed), level: 60, isShown: true }]);
		expect(keys(openBuilds)).toEqual(['a', 'b']);
		expect([openBuilds.current?.contentKey, openBuilds.level, freed]).toEqual(['a', 20, ['again']]);
	});

	it('changes nothing when none is given', () => {
		const openBuilds = opened(build('a'), build('b'));
		openBuilds.show('a');
		openBuilds.reopenAll([]);
		expect(keys(openBuilds)).toEqual(['a', 'b']);
		expect(openBuilds.current?.contentKey).toBe('a');
	});
});

describe('showing an open build', () => {
	it('gives the level of a build, the one it was left at, its highest when it is not open', () => {
		const openBuilds = new OpenBuilds();
		const [guide, other] = [mapsGuide(90), build('other')];
		openBuilds.open(guide);
		openBuilds.showLevel(70);
		openBuilds.open(other);
		openBuilds.showLevel(20);

		expect([
			openBuilds.levelOf(guide),
			openBuilds.levelOf(other),
			openBuilds.levelOf(build('closed'))
		]).toEqual([70, 20, 100]);
	});

	it('keeps the level of each build', () => {
		const openBuilds = opened(build('a'), build('b'));
		openBuilds.showLevel(30);
		openBuilds.show('a');
		expect(openBuilds.level).toBe(100);
		openBuilds.show('b');
		expect(openBuilds.level).toBe(30);
	});

	it('changes nothing for a key of no open build', () => {
		const openBuilds = opened(build('a'), build('b'));
		openBuilds.show('c');
		expect(openBuilds.current?.contentKey).toBe('b');
	});
});

describe('showing no build, for the library', () => {
	it('keeps the builds open', () => {
		const openBuilds = opened(build('a'), build('b'));
		openBuilds.showNone();
		expect(keys(openBuilds)).toEqual(['a', 'b']);
		expect(openBuilds.current).toBeUndefined();
		expect(openBuilds.level).toBeUndefined();
	});

	it('leaves the levels alone: no build is there to move', () => {
		const openBuilds = opened(build('a', [12]));
		openBuilds.showLevel(30);
		openBuilds.showNone();
		openBuilds.showLevel(50);
		openBuilds.showStep('previous');
		expect(openBuilds.stepBeside('previous')).toBeUndefined();
		openBuilds.show('a');
		expect(openBuilds.level).toBe(30);
	});

	it("stays when a build that wasn't shown is closed", () => {
		const openBuilds = opened(build('a'), build('b'));
		openBuilds.showNone();
		openBuilds.close('b');
		expect(keys(openBuilds)).toEqual(['a']);
		expect(openBuilds.current).toBeUndefined();
	});
});

describe('closing a build', () => {
	it('keeps the build shown when another one is closed', () => {
		const openBuilds = opened(build('a'), build('b'), build('c'));
		openBuilds.close('a');
		expect(keys(openBuilds)).toEqual(['b', 'c']);
		expect(openBuilds.current?.contentKey).toBe('c');
	});

	it('shows the build after the one shown', () => {
		const openBuilds = opened(build('a'), build('b'), build('c'));
		openBuilds.show('b');
		openBuilds.close('b');
		expect(keys(openBuilds)).toEqual(['a', 'c']);
		expect(openBuilds.current?.contentKey).toBe('c');
	});

	it('shows the build before the one shown when it was the last', () => {
		const openBuilds = opened(build('a'), build('b'), build('c'));
		openBuilds.close('c');
		expect(openBuilds.current?.contentKey).toBe('b');
	});

	it('shows nothing once the only build is closed', () => {
		const openBuilds = opened(build('a'));
		openBuilds.close('a');
		expect(openBuilds.all).toEqual([]);
		expect(openBuilds.current).toBeUndefined();
	});

	it('changes nothing for a key of no open build', () => {
		const openBuilds = opened(build('a'), build('b'));
		openBuilds.close('c');
		expect(keys(openBuilds)).toEqual(['a', 'b']);
		expect(openBuilds.current?.contentKey).toBe('b');
	});
});

describe('the builds kept in the core', () => {
	it('are let go once closed, each once, and kept while open', () => {
		const freed: string[] = [];
		const openBuilds = opened(watched('a', 'a', freed), watched('b', 'b', freed));
		openBuilds.close('a');
		openBuilds.close('a');
		expect(freed).toEqual(['a']);
		openBuilds.showNone();
		expect(freed).toEqual(['a']);
	});

	it('are let go when their content is open already, the build open kept', () => {
		const freed: string[] = [];
		const openBuilds = opened(watched('a', 'first', freed));
		openBuilds.open(watched('a', 'again', freed));
		openBuilds.openAll([watched('b', 'b', freed), watched('b', 'b twice', freed)]);
		expect(freed).toEqual(['again', 'b twice']);
		expect(keys(openBuilds)).toEqual(['a', 'b']);
		openBuilds.close('a');
		expect(freed).toEqual(['again', 'b twice', 'first']);
	});
});

describe('the level of the build shown', () => {
	it('is brought back into the levels the build covers', () => {
		const openBuilds = opened(mapsGuide());
		openBuilds.showLevel(12);
		expect(openBuilds.level).toBe(65);
		openBuilds.showLevel(250);
		expect(openBuilds.level).toBe(100);
	});

	it('is a whole level', () => {
		const openBuilds = opened(build('a'));
		openBuilds.showLevel(42.4);
		expect(openBuilds.level).toBe(42);
		openBuilds.showLevel(42.6);
		expect(openBuilds.level).toBe(43);
	});

	it('stays when the level asked for is not a number', () => {
		const openBuilds = opened(build('a'));
		openBuilds.showLevel(42);
		openBuilds.showLevel(Number.NaN);
		openBuilds.showLevel(Number.POSITIVE_INFINITY);
		expect(openBuilds.level).toBe(42);
	});

	it('changes the build shown only', () => {
		const openBuilds = opened(build('a'), build('b'));
		openBuilds.showLevel(7);
		expect(openBuilds.level).toBe(7);
		openBuilds.show('a');
		expect(openBuilds.level).toBe(100);
	});

	it('is asked of no build without a word', () => {
		const openBuilds = new OpenBuilds();
		openBuilds.showLevel(7);
		openBuilds.showStep('next');
		expect(openBuilds.current).toBeUndefined();
		expect(openBuilds.level).toBeUndefined();
	});
});

describe('where ◀ and ▶ go', () => {
	const markers = [12, 34, 59];

	/** Where ◀ and ▶ go from a level of a build that covers 1 to 100 or 65 to 100. */
	function beside(level: number, lowest = 1): (LevelStep | undefined)[] {
		const covering = build('a', markers);
		const openBuilds = opened({ ...covering, levels: { ...covering.levels, lowest } });
		openBuilds.showLevel(level);
		return [openBuilds.stepBeside('previous'), openBuilds.stepBeside('next')];
	}

	const marker = (level: number): LevelStep => ({ level, isEnd: false });
	const end = (level: number): LevelStep => ({ level, isEnd: true });

	it('are the nearest markers on each side, the level itself left out', () => {
		expect(beside(34)).toEqual([marker(12), marker(59)]);
		expect(beside(40)).toEqual([marker(34), marker(59)]);
	});

	it('are the ends of the levels the build covers past the first and the last marker', () => {
		expect(beside(12)).toEqual([end(1), marker(34)]);
		expect(beside(60)).toEqual([marker(59), end(100)]);
		expect(beside(5)).toEqual([end(1), marker(12)]);
		expect(beside(5, 3)).toEqual([end(3), marker(12)]);
	});

	it('are none at an end', () => {
		expect(beside(1)).toEqual([undefined, marker(12)]);
		expect(beside(100)).toEqual([marker(59), undefined]);
	});

	it('are the ends for a build without a marker that is no snapshot', () => {
		const withoutMarker = opened(build('a'));
		withoutMarker.showLevel(50);
		expect([withoutMarker.stepBeside('previous'), withoutMarker.stepBeside('next')]).toEqual([
			end(1),
			end(100)
		]);
	});

	it('are none for a snapshot, the same at every level, and while no build is open', () => {
		const covering = build('a');
		const snapshot = opened({ ...covering, levels: { ...covering.levels, isSnapshot: true } });
		snapshot.showLevel(50);
		expect([snapshot.stepBeside('previous'), snapshot.stepBeside('next')]).toEqual([
			undefined,
			undefined
		]);
		expect(new OpenBuilds().stepBeside('next')).toBeUndefined();
	});

	it('are where ◀ and ▶ go, the level staying at an end', () => {
		const openBuilds = opened(build('a', markers));
		openBuilds.showStep('previous');
		expect(openBuilds.level).toBe(59);
		openBuilds.showStep('previous');
		expect(openBuilds.level).toBe(34);
		openBuilds.showStep('next');
		openBuilds.showStep('next');
		expect(openBuilds.level).toBe(100);
		openBuilds.showStep('next');
		expect(openBuilds.level).toBe(100);
	});
});

// What a component reads in its markup is read here in an effect: the state must tell it.
describe('whoever reads the open builds', () => {
	/** What an effect sees of the open builds, each time they tell it. */
	function seenBy<T>(openBuilds: OpenBuilds, read: (openBuilds: OpenBuilds) => T): T[] {
		const seen: T[] = [];
		$effect.root(() => {
			$effect(() => {
				seen.push(read(openBuilds));
			});
		});
		flushSync();
		return seen;
	}

	it('is told when the level changes', () => {
		const openBuilds = opened(build('a'));
		const seen = seenBy(openBuilds, (builds) => builds.level);
		openBuilds.showLevel(20);
		flushSync();
		expect(seen).toEqual([100, 20]);
	});

	it('is told when another build is shown, or none', () => {
		const openBuilds = opened(build('a'), build('b'));
		const seen = seenBy(openBuilds, (builds) => builds.current?.contentKey);
		openBuilds.show('a');
		flushSync();
		openBuilds.showNone();
		flushSync();
		expect(seen).toEqual(['b', 'a', undefined]);
	});

	it('is told when a build opens or closes', () => {
		const openBuilds = opened(build('a'));
		const seen = seenBy(openBuilds, keys);
		openBuilds.open(build('b'));
		flushSync();
		openBuilds.close('a');
		flushSync();
		expect(seen).toEqual([['a'], ['a', 'b'], ['b']]);
	});
});

describe('the build shown in the band', () => {
	/** A band of 900 pixels: four tabs once some builds don't fit (band-layout.ts). */
	const NARROW_PIXELS = 900;

	/** These builds opened, in their order, in a band of 900 pixels, the first shown. */
	function inNarrowBand(...contentKeys: string[]): OpenBuilds {
		const openBuilds = opened(...contentKeys.map((key) => build(key)));
		openBuilds.show(contentKeys[0] ?? '');
		openBuilds.measureBand(NARROW_PIXELS);
		return openBuilds;
	}

	it('moves a build chosen in « +N ▾ » to the place of the last tab, for good', () => {
		const openBuilds = inNarrowBand('a', 'b', 'c', 'd', 'e', 'f');
		openBuilds.show('f');
		openBuilds.show('b');
		expect([keys(openBuilds), openBuilds.bandLayout.tabCount]).toEqual([
			['a', 'b', 'c', 'f', 'd', 'e'],
			4
		]);
	});

	it('gives a tab to a build opened while every tab is taken', () => {
		const openBuilds = inNarrowBand('a', 'b', 'c', 'd');
		openBuilds.open(build('e'));
		expect(keys(openBuilds)).toEqual(['a', 'b', 'c', 'e', 'd']);
	});

	it('gives a tab to a build opened again while in « +N ▾ »', () => {
		const openBuilds = inNarrowBand('a', 'b', 'c', 'd', 'e', 'f');
		openBuilds.open(build('e'));
		expect([keys(openBuilds), openBuilds.current?.contentKey]).toEqual([
			['a', 'b', 'c', 'e', 'd', 'f'],
			'e'
		]);
	});

	it('keeps the build shown in a tab when the band is made narrower, and moves nothing back', () => {
		const openBuilds = opened(...['a', 'b', 'c', 'd', 'e', 'f'].map((key) => build(key)));
		openBuilds.measureBand(1280);
		openBuilds.measureBand(NARROW_PIXELS);
		const narrowed = keys(openBuilds);
		openBuilds.measureBand(1280);
		expect([narrowed, keys(openBuilds)]).toEqual([
			['a', 'b', 'c', 'f', 'd', 'e'],
			['a', 'b', 'c', 'f', 'd', 'e']
		]);
	});

	it('shows the build after the one closed in the order of the band', () => {
		const openBuilds = inNarrowBand('a', 'b', 'c', 'd', 'e', 'f');
		openBuilds.show('f');
		openBuilds.close('f');
		expect(openBuilds.current?.contentKey).toBe('d');
	});

	it('gives every build a tab, moving none, before the band is measured', () => {
		const openBuilds = opened(...['a', 'b', 'c', 'd', 'e', 'f'].map((key) => build(key)));
		expect([keys(openBuilds), openBuilds.bandLayout]).toEqual([
			['a', 'b', 'c', 'd', 'e', 'f'],
			{ tabCount: 6, tabWidthPixels: 184 }
		]);
	});
});

describe('builds opened together', () => {
	/** Builds of these keys. */
	function builds(...contentKeys: string[]): OpenBuild[] {
		return contentKeys.map((key) => build(key));
	}

	it('open in their order, the last shown in the last tab, the others in their order', () => {
		const openBuilds = opened(build('x'));
		openBuilds.measureBand(900);
		openBuilds.openAll(builds('a', 'b', 'c', 'd', 'e', 'f'));
		expect([keys(openBuilds), openBuilds.current?.contentKey]).toEqual([
			['x', 'a', 'b', 'f', 'c', 'd', 'e'],
			'f'
		]);
	});

	it('take the same order whether the band is measured before or after', () => {
		const openBuilds = opened(build('x'));
		openBuilds.openAll(builds('a', 'b', 'c', 'd', 'e', 'f'));
		openBuilds.measureBand(900);
		expect(keys(openBuilds)).toEqual(['x', 'a', 'b', 'f', 'c', 'd', 'e']);
	});

	it('add a content already open once, the last shown, and nothing when there are none', () => {
		const openBuilds = opened(build('a'));
		openBuilds.openAll(builds('b', 'a', 'b'));
		openBuilds.openAll([]);
		expect([keys(openBuilds), openBuilds.current?.contentKey]).toEqual([['a', 'b'], 'b']);
	});
});
