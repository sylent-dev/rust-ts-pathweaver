// The builds open in the page (see Opening builds in specs.md), the one shown and its level (The
// level), and which of them have a tab in the band of the open builds (Window layout): the one
// source of what the band of the open builds, the level band, the tabs and the tree all read
// (docs/technical-choices.md, State of the interface).

import { type BandLayout, bandLayout, unmeasuredBandLayout } from '#lib/bands/band-layout.ts';
import type { KeptBuild, ShownBuild, ReadBuild } from '#lib/core.ts';

/**
 * A build open in the page: what the state reads of a build the core has read from its file, the
 * key of its content and the levels the page moves among, and the build kept in the core, let go
 * once it closes.
 */
export type OpenBuild = Pick<ShownBuild, 'contentKey' | 'levels'> & {
	readonly kept: Pick<KeptBuild, 'free'>;
};

/** A build open at the last visit, read again, with the level it was left at, and whether it was shown. */
export interface ReopenedBuild<Build extends OpenBuild = OpenBuild> {
	readonly build: Build;
	readonly level: number;
	readonly isShown: boolean;
}

/**
 * A level brought to a whole level among those a build covers; one that isn't a number (a record
 * of the library written by hand) the highest, as for a build opened.
 */
function levelAmong(build: Pick<OpenBuild, 'levels'>, level: number): number {
	const { lowest, highest } = build.levels;
	if (!Number.isFinite(level)) {
		return highest;
	}
	return Math.min(Math.max(Math.round(level), lowest), highest);
}

/** The side of the level ◀ or ▶ goes to. */
export type StepSide = 'previous' | 'next';

/** Where ◀ or ▶ goes: a marker, or an end of the levels the build covers. */
export interface LevelStep {
	readonly level: number;
	/** The lowest or the highest level the build covers, past its first or its last marker. */
	readonly isEnd: boolean;
}

/**
 * The builds open in the page, each as the core gave it (`Build`: the page keeps its name, its
 * author…; the state reads its key and its levels only). A build is named by the key of its
 * content, never by its object nor by its place in the list.
 */
export class OpenBuilds<Build extends OpenBuild = OpenBuild> {
	/**
	 * Replaced whole when a build opens or closes, never changed in place: what the core has read
	 * is handed back as it is, without a proxy around each of its entries.
	 */
	#builds = $state.raw<readonly Build[]>([]);
	/** The level each open build is shown at, by the key of its content. */
	#levels = $state<Record<string, number>>({});
	#currentKey = $state<string>();
	/** The width of the band of the open builds, none until it is measured. */
	#bandWidthPixels = $state<number>();
	/** Called with the key of each build closed: what another module keeps for a build goes with it. */
	#forgetWhenClosed: ((contentKey: string) => void)[] = [];

	/**
	 * The open builds, in the order of the band: the order they were opened, but that the build
	 * shown moves to the last tab when it has none.
	 */
	get all(): readonly Build[] {
		return this.#builds;
	}

	/** The current build, the one shown: none when no build is open, or while the library is shown. */
	get current(): Build | undefined {
		return this.#builds.find((build) => build.contentKey === this.#currentKey);
	}

	/**
	 * How the open builds share the band: the first of the list have a tab, the others are in
	 * « +N ▾ »; each with a tab until the band is measured.
	 */
	get bandLayout(): BandLayout {
		return this.#bandWidthPixels === undefined
			? unmeasuredBandLayout(this.#builds.length)
			: bandLayout(this.#builds.length, this.#bandWidthPixels);
	}

	/** The level of the character the build shown is shown at, among those it covers. */
	get level(): number | undefined {
		return this.#currentKey === undefined ? undefined : this.#levels[this.#currentKey];
	}

	/**
	 * The level a build is shown at: the one it was left at among the open builds, the highest it
	 * covers when it isn't open (a view drawn alone, as in the tests of a component).
	 */
	levelOf(build: Pick<OpenBuild, 'contentKey' | 'levels'>): number {
		return this.#levels[build.contentKey] ?? build.levels.highest;
	}

	/**
	 * Opens a build and shows it, at the highest level it covers. The same content already open
	 * isn't added again: the build already open is shown, at the level it was left at, and the one
	 * given is let go in the core.
	 */
	open(build: Build): void {
		this.openAll([build]);
	}

	/**
	 * Opens builds, dropped or chosen together, in their order, each at the highest level it
	 * covers, and shows the last; the same content already open isn't added again, and the build
	 * given is let go in the core. Only the build shown moves to a tab, once: the others keep their
	 * order, whether the band is measured or not.
	 */
	openAll(builds: readonly Build[]): void {
		const last = builds.at(-1);
		if (last === undefined) {
			return;
		}
		this.#add(builds.map((build) => ({ build, level: build.levels.highest })));
		this.#currentKey = last.contentKey;
		this.#keepCurrentInTabs();
	}

	/**
	 * Opens again the builds open at the last visit (specs.md, Library), in their order, each at
	 * the level it was left at, brought among those it covers, and shows the one shown then. When
	 * none was, or that one can no longer be read, which the notice of the files refused says, the
	 * build shown stays: none at the start of a visit, the library then. The same content already
	 * open isn't added again, and the build given is let go in the core.
	 */
	reopenAll(builds: readonly ReopenedBuild<Build>[]): void {
		this.#add(builds);
		const shown = builds.find((reopened) => reopened.isShown);
		if (shown !== undefined) {
			this.#currentKey = shown.build.contentKey;
			this.#keepCurrentInTabs();
		}
	}

	/**
	 * Adds builds after the open builds, each at a level brought among those it covers; the same
	 * content already open isn't added again, and the build given is let go in the core.
	 */
	#add(builds: readonly { build: Build; level: number }[]): void {
		const added = [...this.#builds];
		for (const { build, level } of builds) {
			if (added.some((open) => open.contentKey === build.contentKey)) {
				build.kept.free();
			} else {
				added.push(build);
				this.#levels[build.contentKey] = levelAmong(build, level);
			}
		}
		this.#builds = added;
	}

	/** Shows a build already open, at the level it was left at; a key of no open build changes nothing. */
	show(contentKey: string): void {
		if (this.#builds.some((build) => build.contentKey === contentKey)) {
			this.#currentKey = contentKey;
			this.#keepCurrentInTabs();
		}
	}

	/**
	 * Takes the width of the band of the open builds, measured, and keeps the build shown in a
	 * tab: a band made narrower moves it, one made wider moves nothing back.
	 */
	measureBand(widthPixels: number): void {
		this.#bandWidthPixels = widthPixels;
		this.#keepCurrentInTabs();
	}

	/**
	 * The build shown always has a tab (specs.md, Window layout): when it has none, it moves to the
	 * place of the last tab, whose build goes to « +N ▾ », and keeps that place in the list.
	 */
	#keepCurrentInTabs(): void {
		const { tabCount } = this.bandLayout;
		const index = this.#builds.findIndex((build) => build.contentKey === this.#currentKey);
		const current = this.#builds[index];
		if (current === undefined || index < tabCount) {
			return;
		}
		this.#builds = this.#builds.toSpliced(index, 1).toSpliced(tabCount - 1, 0, current);
	}

	/** Shows no build, for the library: the open builds stay open, each at its level. */
	showNone(): void {
		this.#currentKey = undefined;
	}

	/**
	 * Takes a build off the list and lets it go in the core. When it was the one shown, the build
	 * after it in the list is shown, the one before it when it was the last, none when it was the
	 * only one: a tab then, since a build closed frees the place of a tab.
	 */
	close(contentKey: string): void {
		const index = this.#builds.findIndex((build) => build.contentKey === contentKey);
		const closed = this.#builds[index];
		if (closed === undefined) {
			return;
		}
		closed.kept.free();
		this.#builds = this.#builds.toSpliced(index, 1);
		delete this.#levels[contentKey];
		if (this.#currentKey === contentKey) {
			this.#currentKey = (this.#builds[index] ?? this.#builds.at(-1))?.contentKey;
		}
		for (const forget of this.#forgetWhenClosed) {
			forget(contentKey);
		}
	}

	/**
	 * Calls a function with the key of each build closed, so that what a module keeps for a build
	 * (the hint chosen in it) is forgotten with its level: a build opened again starts afresh.
	 */
	whenClosed(forget: (contentKey: string) => void): void {
		this.#forgetWhenClosed.push(forget);
	}

	/**
	 * Shows the build shown at a level, brought back to a whole level among those it covers. A
	 * level that isn't a number (a track measured while it has no width) changes nothing.
	 */
	showLevel(level: number): void {
		const build = this.current;
		if (build === undefined || !Number.isFinite(level)) {
			return;
		}
		this.#levels[build.contentKey] = levelAmong(build, level);
	}

	/**
	 * Where ◀ or ▶ goes from the level shown (specs.md, The level): the marker nearest on its side,
	 * or past the first or the last, the lowest or the highest level the build covers; none at that
	 * end, for a snapshot, the same at every level (the owner, 2026-12-07), nor while no build is
	 * shown.
	 */
	stepBeside(side: StepSide): LevelStep | undefined {
		const { current, level } = this;
		if (current === undefined || level === undefined || current.levels.isSnapshot) {
			return undefined;
		}
		const { markers, lowest, highest } = current.levels;
		const marker =
			side === 'previous'
				? markers.findLast((candidate) => candidate < level)
				: markers.find((candidate) => candidate > level);
		if (marker !== undefined) {
			return { level: marker, isEnd: false };
		}
		const end = side === 'previous' ? lowest : highest;
		return end === level ? undefined : { level: end, isEnd: true };
	}

	/** Goes where ◀ or ▶ goes on a side; stays at its end. */
	showStep(side: StepSide): void {
		const step = this.stepBeside(side);
		if (step !== undefined) {
			this.showLevel(step.level);
		}
	}
}

/** The builds open in the page. */
export const openBuilds = new OpenBuilds<ReadBuild>();
