// What the home page shows (specs.md, Library and Window layout), decided apart from the page so
// that its rule is tested without a browser.

/** The views of the home page. */
export type HomeView = 'build' | 'library' | 'reopening' | 'first-visit';

/** What the home page reads to choose its view. */
export interface HomeState {
	/** Whether a build is shown. */
	readonly hasShownBuild: boolean;
	readonly openBuildCount: number;
	/** Whether the open builds of the last visit are still opening again. */
	readonly isReopening: boolean;
}

/**
 * The view of the home page: the build shown; the library while builds are open and none is
 * shown; nothing while the open builds of the last visit open again, so that the first visit
 * never flashes before them; the first visit otherwise.
 */
export function homeView({ hasShownBuild, openBuildCount, isReopening }: HomeState): HomeView {
	if (hasShownBuild) {
		return 'build';
	}
	if (openBuildCount > 0) {
		return 'library';
	}
	return isReopening ? 'reopening' : 'first-visit';
}
