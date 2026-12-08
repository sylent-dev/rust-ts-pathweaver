// The home page in a real browser: Paste JSON turns the drop zone into a field and back, the two
// drawn alike, Open a sample build beside it, the library given once every build is closed, the
// two bands of the page of a build and the notice of the files refused between them, the foot of
// the site under the first visit only, the status bar under the page of a build.

import { flushSync } from 'svelte';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import '#lib/style/tokens.css';
import '#lib/style/base.css';
import { lastVisit } from '#lib/library/last-visit.svelte.ts';
import { clearIndexedDbStorage } from '#lib/library/library-storage.ts';
import { fileDrop } from '#lib/page/file-drop.svelte.ts';
import { openBuilds } from '#lib/page/open-builds.svelte.ts';
import { shownTab } from '#lib/page/build-tab.svelte.ts';
import { opening } from '#lib/page/opening.svelte.ts';
import { filesTransfer, NOT_TEXT_FILE, pasteEvent } from '#lib/page/dropped-files.test-helper.ts';
import { resetPageState } from '#lib/page/page-state.test-helper.ts';
import { tokenColour } from '#lib/style/token-colour.test-helper.ts';
import { mountForTest, unmountEveryComponent } from '#lib/mounted-components.test-helper.ts';
import Page from './+page.svelte';

beforeEach(async () => {
	await page.viewport(1280, 900);
	// As the layout does, which isn't mounted here: the library is empty, nothing opens again.
	await clearIndexedDbStorage();
	await lastVisit.reopenOnce();
	mountForTest(Page, { target: document.body });
	// The first visit once the page has read the library, empty.
	await expect.element(page.getByRole('button', { name: /Add your first build/ })).toBeVisible();
});

afterEach(async () => {
	unmountEveryComponent();
	await resetPageState();
});

/** The status bar at the bottom of the page of a build and of the library. */
const statusBar = page.getByRole('contentinfo', { name: 'Status bar' });

/** Files dropped on the page, as the system drops them, opened as the layout opens them. */
function drop(files: File[]): void {
	const event = new DragEvent('drop', { dataTransfer: filesTransfer(files), cancelable: true });
	window.dispatchEvent(event);
	fileDrop.drop(event);
}

describe('Paste JSON', () => {
	it('turns the zone into the field, and Drop a file instead gives it back', async () => {
		await page.getByRole('button', { name: 'Paste JSON' }).click();

		await expect.element(page.getByRole('textbox', { name: 'The JSON of a build' })).toBeVisible();

		await page.getByRole('button', { name: 'Drop a file instead' }).click();

		await expect.element(page.getByRole('textbox')).not.toBeInTheDocument();
		await expect.element(page.getByRole('button', { name: /Add your first build/ })).toBeVisible();
	});

	it.each([
		[960, 560],
		[900, 500]
	])(
		'draws the field in the place and the size of the zone, at %i pixels %i by 260',
		async (windowWidth, zoneWidth) => {
			await page.viewport(windowWidth, 900);
			const zoneBox = page
				.getByRole('button', { name: /Add your first build/ })
				.element()
				.getBoundingClientRect();

			await page.getByRole('button', { name: 'Paste JSON' }).click();

			const fieldBox = page.getByRole('textbox').element().getBoundingClientRect();
			expect([fieldBox.toJSON(), zoneBox.width, zoneBox.height]).toEqual([
				zoneBox.toJSON(),
				zoneWidth,
				260
			]);
		}
	);

	it('gives the zone back on Esc, the keyboard on Paste JSON', async () => {
		await page.getByRole('button', { name: 'Paste JSON' }).click();

		await userEvent.keyboard('{Escape}');

		await expect.element(page.getByRole('textbox')).not.toBeInTheDocument();
		expect(document.activeElement).toBe(page.getByRole('button', { name: 'Paste JSON' }).element());
	});

	it('gives the zone back to files dropped, which says why none of them opens', async () => {
		await page.getByRole('button', { name: 'Paste JSON' }).click();

		drop([NOT_TEXT_FILE]);
		await opening.open([]);

		await expect.element(page.getByRole('textbox')).not.toBeInTheDocument();
		await expect
			.element(page.getByRole('alert'))
			.toHaveTextContent("That isn't a .build file passive-tree.png isn't a text file");
	});

	it('shows a build pasted without the files refused before it', async () => {
		await opening.open([NOT_TEXT_FILE]);
		await page.getByRole('button', { name: 'Paste JSON' }).click();

		page.getByRole('textbox').element().dispatchEvent(pasteEvent('{ "name": "Pasted" }'));
		await opening.open([]);

		await expect.element(page.getByRole('heading', { name: 'Pasted' })).toBeVisible();
		await expect.element(page.getByRole('alert')).not.toBeInTheDocument();
	});

	it('gives the library and its strip, not the field, once the build pasted is closed', async () => {
		await page.getByRole('button', { name: 'Paste JSON' }).click();
		page.getByRole('textbox').element().dispatchEvent(pasteEvent('{ "name": "Pasted" }'));
		await opening.open([]);

		await page.getByRole('button', { name: 'Close Pasted' }).click();

		await expect.element(page.getByRole('heading', { name: 'My library', level: 1 })).toBeVisible();
		await expect.element(page.getByRole('button', { name: /Add a build/ })).toBeVisible();
		await expect.element(page.getByRole('textbox')).not.toBeInTheDocument();
	});
});

describe('Open a sample build', () => {
	it('opens the sample of the website beside Paste JSON, as a file dropped, and shows it', async () => {
		await page.getByRole('button', { name: 'Open a sample build' }).click();

		await expect.poll(() => openBuilds.current?.name).toBe('Sample · Ice Shot Deadeye');
		expect(opening.refused).toEqual([]);
	});

	it('is gone while the zone is the field, and back with the zone', async () => {
		await page.getByRole('button', { name: 'Paste JSON' }).click();

		await expect
			.element(page.getByRole('button', { name: 'Open a sample build' }))
			.not.toBeInTheDocument();

		await page.getByRole('button', { name: 'Drop a file instead' }).click();

		await expect.element(page.getByRole('button', { name: 'Open a sample build' })).toBeVisible();
	});
});

describe('the drop zone and the field of Paste JSON', () => {
	/** These properties of the computed style of an element. */
	function styleOf(element: Element, properties: readonly string[]): Record<string, string> {
		const style = getComputedStyle(element);
		return Object.fromEntries(properties.map((name) => [name, style.getPropertyValue(name)]));
	}

	const TITLE_PROPERTIES = ['font-size', 'font-weight', 'letter-spacing'];
	const CALL_PROPERTIES = ['color', 'font-size'];
	/** The thin line in the red around a refusal. */
	const REFUSED_RING = {
		'box-shadow': 'color(srgb 0.937255 0.266667 0.266667 / 0.7) 0px 0px 0px 1.5px inset'
	};

	it('draw their titles, their calls and the ring of a refusal alike', async () => {
		const zoneTitle = styleOf(page.getByText('Add your first build').element(), TITLE_PROPERTIES);
		const zoneCall = styleOf(
			page.getByText(/^Drop a \.build file here/).element(),
			CALL_PROPERTIES
		);
		drop([NOT_TEXT_FILE]);
		await opening.open([]);
		const refusalTitle = styleOf(
			page.getByText("That isn't a .build file").element(),
			TITLE_PROPERTIES
		);
		const zoneButton = page.getByRole('button', { name: /^Drop a \.build file here/ }).element();
		// Once its ring has come in.
		await expect.poll(() => styleOf(zoneButton, ['box-shadow'])).toEqual(REFUSED_RING);
		const zoneRing = styleOf(zoneButton, ['box-shadow']);
		await page.getByRole('button', { name: 'Paste JSON' }).click();
		const fieldTitle = styleOf(
			page.getByText('Paste the JSON of a build').element(),
			TITLE_PROPERTIES
		);
		const fieldCall = styleOf(page.getByText(/^Ctrl\+V/).element(), CALL_PROPERTIES);
		const field = page.getByRole('textbox').element();
		field.dispatchEvent(pasteEvent('{ not json'));
		await expect.element(page.getByRole('alert')).toBeVisible();
		const fieldRing = styleOf(field.parentElement ?? field, ['box-shadow']);

		const titleLooks = { 'font-size': '22px', 'font-weight': '600', 'letter-spacing': '-0.22px' };
		const callLooks = { color: 'rgb(131, 147, 173)', 'font-size': '13.5px' };
		expect({
			titles: [zoneTitle, refusalTitle, fieldTitle],
			calls: [zoneCall, fieldCall],
			rings: [zoneRing, fieldRing]
		}).toEqual({
			titles: [titleLooks, titleLooks, titleLooks],
			calls: [callLooks, callLooks],
			rings: [REFUSED_RING, REFUSED_RING]
		});
	});
});

describe('the bands of the page of a build', () => {
	it('draws none at the first visit', async () => {
		await expect.element(page.getByRole('banner')).not.toBeInTheDocument();
		await expect
			.element(page.getByRole('navigation', { name: 'Open builds' }))
			.not.toBeInTheDocument();
	});

	it('draws the foot of the site under the first visit, and the status bar in its place under the page of a build', async () => {
		const footHeading = page.getByRole('heading', { name: 'Help' });
		await expect.element(footHeading).toBeInTheDocument();
		await expect.element(statusBar).not.toBeInTheDocument();

		await opening.open([new File(['{ "name": "Ember" }'], 'ember.build')]);

		await expect.element(page.getByRole('banner')).toBeVisible();
		await expect.element(footHeading).not.toBeInTheDocument();
		await expect.element(statusBar).toBeVisible();
	});

	it('draws the band of the site over the band of the open builds once a build opens', async () => {
		await opening.open([new File(['{ "name": "Ember" }'], 'ember.build')]);

		const site = page.getByRole('banner').element();
		const builds = page.getByRole('navigation', { name: 'Open builds' }).element();
		expect(site.compareDocumentPosition(builds) & Node.DOCUMENT_POSITION_FOLLOWING).not.toBe(0);
	});

	it("gives the band of the site the brand, the FAQ, Report a bug, which opens a new issue in a new tab, and What's next", async () => {
		await opening.open([new File(['{ "name": "Ember" }'], 'ember.build')]);

		const band = page.getByRole('banner');
		await expect.element(band.getByText('Pathweaver')).toBeVisible();
		const faq = band.getByRole('link', { name: 'FAQ', exact: true });
		await expect.element(faq).toHaveAttribute('href', '/faq');
		await expect.element(faq).not.toHaveAttribute('aria-current');
		const report = band.getByRole('link', { name: 'Report a bug (opens in a new tab)' });
		await expect
			.element(report)
			.toHaveAttribute('href', 'https://github.com/sylent-dev/rust-ts-pathweaver/issues/new');
		await expect.element(report).toHaveAttribute('target', '_blank');
		await expect.element(band.getByRole('button', { name: "What's next" })).toBeVisible();
	});

	it('draws the level of each build shown at once, never sliding from the level of another', async () => {
		await opening.open([
			new File(['{ "name": "Ember" }'], 'ember.build'),
			new File(['{ "name": "Frost" }'], 'frost.build')
		]);
		const frost = openBuilds.current?.contentKey;
		const ember = openBuilds.all.find((build) => build.contentKey !== frost)?.contentKey;
		if (frost === undefined || ember === undefined) {
			throw new Error('two builds open');
		}
		const cursor = () => page.getByRole('slider', { name: 'Level' }).element();
		openBuilds.show(ember);
		openBuilds.showLevel(40);
		flushSync();
		// The cursor of Ember slid to 40 and rests there, from where a change of its place would
		// slide again.
		await expect.poll(() => cursor().getAnimations().length).toBe(0);

		openBuilds.show(frost);
		flushSync();

		expect([cursor().getAttribute('aria-valuenow'), cursor().getAnimations().length]).toEqual([
			'100',
			0
		]);
	});
});

describe('the status bar', () => {
	it('names the version of the game on its left, Discord and Support on its right, each in a new tab', async () => {
		await opening.open([new File(['{ "name": "Ember" }'], 'ember.build')]);

		const bar = statusBar.element();
		expect([
			bar.firstElementChild?.textContent,
			[...bar.querySelectorAll('a')].map((link) => [
				link.textContent.trim(),
				link.href,
				link.target,
				link.getAttribute('aria-label')
			])
		]).toEqual([
			'Path of Exile 2 · 0.5.5',
			[
				['Discord', 'https://discord.gg/Jau2K9Fu8C', '_blank', 'Discord (opens in a new tab)'],
				['Support', 'https://ko-fi.com/sylentdev', '_blank', 'Support (opens in a new tab)']
			]
		]);
	});

	it('lies on the colour of the tree and the graph paper of the blocks', async () => {
		await opening.open([new File(['{ "name": "Ember" }'], 'ember.build')]);

		const bar = statusBar.element();
		const paper = getComputedStyle(bar, '::before');
		const tile = getComputedStyle(document.documentElement)
			.getPropertyValue('--texture-size')
			.trim();
		expect([
			getComputedStyle(bar).backgroundColor,
			paper.maskImage === 'none',
			paper.maskSize
		]).toEqual([tokenColour('--tree-surface'), false, `${tile} ${tile}`]);
	});
});

describe('the height of the page of a build', () => {
	/** Where the Overview, its tree and the drawer of its inventory end, and how high the page is. */
	function bottoms(): [overview: number, tree: number, drawer: number, page: number] {
		const bottomOf = (selector: string) =>
			Math.round(document.querySelector(selector)?.getBoundingClientRect().bottom ?? 0);
		return [
			bottomOf('.overview'),
			bottomOf('.tree-panel'),
			bottomOf('.drawer-place'),
			document.documentElement.scrollHeight
		];
	}

	it('gives the tab the whole height the bands and the status bar leave, the drawer of the inventory over the bar', async () => {
		await page.viewport(1280, 1400);
		await opening.open([new File(['{ "name": "Ember" }'], 'ember.build')]);
		flushSync();

		const bar = statusBar.element().getBoundingClientRect();
		expect([...bottoms(), bar.top, bar.bottom]).toEqual([1372, 1372, 1372, 1400, 1372, 1400]);
	});

	it('gives the Skills tab the whole height too, its graph paper down to the status bar', async () => {
		await page.viewport(1280, 1400);
		await opening.open([new File(['{ "name": "Ember" }'], 'ember.build')]);
		shownTab.show('skills');
		flushSync();

		const bottomOf = (selector: string) =>
			Math.round(document.querySelector(selector)?.getBoundingClientRect().bottom ?? 0);
		expect([bottomOf('.skills-tab'), bottomOf('.skills-tab .cards')]).toEqual([1372, 1372]);
	});

	it('keeps the least height of a tab in a low window, the page scrolling', async () => {
		await page.viewport(1280, 600);
		await opening.open([new File(['{ "name": "Ember" }'], 'ember.build')]);
		flushSync();

		const overview = document.querySelector('.overview')?.getBoundingClientRect();
		const [overviewBottom, treeBottom, drawerBottom, pageHeight] = bottoms();
		expect([overview?.height, treeBottom, drawerBottom, pageHeight > 600]).toEqual([
			640,
			overviewBottom,
			overviewBottom,
			true
		]);
	});
});

describe('the notice of the files refused', () => {
	it('names the files refused with a build opened, between the two bands', async () => {
		drop([NOT_TEXT_FILE, new File(['{ "name": "Ember" }'], 'ember.build')]);
		await opening.open([]);

		await expect.element(page.getByRole('heading', { name: 'Ember' })).toBeVisible();
		const notice = page.getByRole('alert').element();
		const site = page.getByRole('banner').element();
		const builds = page.getByRole('navigation', { name: 'Open builds' }).element();
		expect([
			notice.textContent.trim(),
			site.nextElementSibling === notice,
			notice.nextElementSibling === builds
		]).toEqual(["passive-tree.png isn't a text file", true, true]);
	});

	it('names the files of a drop all refused on the page of a build', async () => {
		await opening.open([new File(['{ "name": "Ember" }'], 'ember.build')]);

		drop([NOT_TEXT_FILE]);
		await opening.open([]);

		await expect
			.element(page.getByRole('alert'))
			.toHaveTextContent("passive-tree.png isn't a text file");
	});

	it('stays over the library once the last build is closed, until it is closed itself', async () => {
		await opening.open([new File(['{ "name": "Ember" }'], 'ember.build')]);
		drop([NOT_TEXT_FILE]);
		await opening.open([]);

		await page.getByRole('button', { name: 'Close Ember' }).click();

		await expect.element(page.getByRole('heading', { name: 'My library', level: 1 })).toBeVisible();
		await expect
			.element(page.getByRole('alert'))
			.toHaveTextContent("passive-tree.png isn't a text file");
		expect(opening.refusedOnFirstVisit).toEqual([]);
	});

	it('is the zone’s to say on a first visit, the library holding no build', async () => {
		drop([NOT_TEXT_FILE]);
		await opening.open([]);

		await expect.element(page.getByText("That isn't a .build file")).toBeVisible();
		// No notice, which comes under the band of the site.
		await expect.element(page.getByRole('banner')).not.toBeInTheDocument();
	});

	it('closes, the keyboard on the tab of the build shown', async () => {
		drop([NOT_TEXT_FILE, new File(['{ "name": "Ember" }'], 'ember.build')]);
		await opening.open([]);

		await page.getByRole('button', { name: 'Close', exact: true }).click();

		await expect.element(page.getByRole('alert')).not.toBeInTheDocument();
		await expect.element(page.getByRole('button', { name: 'Ember', exact: true })).toHaveFocus();
	});

	it('lets the build shown go while its window of « N changes » is open, the next build shown', async () => {
		/** A build that takes a skill at 100, the level it opens at. */
		const changingAt100 = (name: string): File =>
			new File(
				[
					`{ "name": "${name}", "skills": ["Spark", { "id": "Comet", "level_interval": [100, 100] }] }`
				],
				`${name}.build`
			);
		await opening.open([changingAt100('Ember'), changingAt100('Frost')]);
		await page.getByRole('button', { name: '1 change' }).click();
		await expect.element(page.getByRole('dialog')).toHaveTextContent(/1 change at 100/i);

		// Closed by the state, as the close button would without its click outside the band.
		openBuilds.close(openBuilds.current?.contentKey ?? '');
		flushSync();

		expect(openBuilds.current?.name).toBe('Ember');
		await expect.element(page.getByRole('dialog')).not.toBeInTheDocument();
	});

	it('leaves once the next files open without a refusal', async () => {
		drop([NOT_TEXT_FILE, new File(['{ "name": "Ember" }'], 'ember.build')]);
		await opening.open([]);

		drop([new File(['{ "name": "Frost" }'], 'frost.build')]);
		await opening.open([]);

		await expect.element(page.getByRole('heading', { name: 'Frost' })).toBeVisible();
		await expect.element(page.getByRole('alert')).not.toBeInTheDocument();
	});
});
