import { describe, expect, it } from 'vitest';
import { homeView } from './home-view.ts';

describe('the view of the home page', () => {
	it('is the build shown, whatever else is open or opening again', () => {
		expect([
			homeView({ hasShownBuild: true, openBuildCount: 2, isReopening: false }),
			homeView({ hasShownBuild: true, openBuildCount: 1, isReopening: true })
		]).toEqual(['build', 'build']);
	});

	it('is the library while builds are open and none is shown', () => {
		expect(homeView({ hasShownBuild: false, openBuildCount: 1, isReopening: false })).toBe(
			'library'
		);
	});

	it('is nothing while the open builds of the last visit open again, none open yet', () => {
		expect(homeView({ hasShownBuild: false, openBuildCount: 0, isReopening: true })).toBe(
			'reopening'
		);
	});

	it('is the first visit once nothing is open nor opening again', () => {
		expect(homeView({ hasShownBuild: false, openBuildCount: 0, isReopening: false })).toBe(
			'first-visit'
		);
	});
});
