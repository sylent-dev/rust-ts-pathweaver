// What the home page shows (specs.md, Library and Window layout), decided apart from the page so
// that its rule is tested without a browser.

/** The views of the home page. */
export type HomeView = 'build' | 'library' | 'reopening' | 'reading-library' | 'first-visit';

/** What the home page reads to choose its view. */
export interface HomeState {
	/** Whether a build is shown. */
	readonly hasShownBuild: boolean;
	/** Whether the open builds of the last visit are still opening again. */
	readonly isReopening: boolean;
	/** Whether the library holds builds, none until it is known (`LibraryRows.holdsBuilds`). */
	readonly libraryHoldsBuilds: boolean | undefined;
}

/**
 * The view of the home page: the build shown; nothing while the open builds of the last visit
 * open again, nor while the library is read, so that the first visit never flashes before the
 * builds that come back or the library; then the library when it holds builds, the first visit
 * otherwise.
 */
export function homeView({ hasShownBuild, isReopening, libraryHoldsBuilds }: HomeState): HomeView {
	if (hasShownBuild) {
		return 'build';
	}
	if (isReopening) {
		return 'reopening';
	}
	switch (libraryHoldsBuilds) {
		case true:
			return 'library';
		case false:
			return 'first-visit';
		case undefined:
			return 'reading-library';
	}
}
