import { describe, expect, it } from 'vitest';
import { homeView } from './home-view.ts';

describe('the view of the home page', () => {
	it('is the build shown, whatever else is opening again or the library holds', () => {
		expect([
			homeView({ hasShownBuild: true, isReopening: false, libraryHoldsBuilds: true }),
			homeView({ hasShownBuild: true, isReopening: true, libraryHoldsBuilds: undefined })
		]).toEqual(['build', 'build']);
	});

	it('is nothing while the open builds of the last visit open again, whatever the library holds', () => {
		expect([
			homeView({ hasShownBuild: false, isReopening: true, libraryHoldsBuilds: undefined }),
			homeView({ hasShownBuild: false, isReopening: true, libraryHoldsBuilds: true })
		]).toEqual(['reopening', 'reopening']);
	});

	it('is the library when no build is shown and it holds builds', () => {
		expect(homeView({ hasShownBuild: false, isReopening: false, libraryHoldsBuilds: true })).toBe(
			'library'
		);
	});

	it('is nothing while the library is read, no build shown', () => {
		expect(
			homeView({ hasShownBuild: false, isReopening: false, libraryHoldsBuilds: undefined })
		).toBe('reading-library');
	});

	it('is the first visit once the library is read and holds no build', () => {
		expect(homeView({ hasShownBuild: false, isReopening: false, libraryHoldsBuilds: false })).toBe(
			'first-visit'
		);
	});
});
