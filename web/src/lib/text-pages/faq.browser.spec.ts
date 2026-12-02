// The FAQ in a real browser (specs.md, Window layout: the FAQ): its title, the way to ask on
// Discord, its questions folded, the one the address names open, the anchor of a question written
// in the address as it opens and taken away as it closes, the way back to the home page under them.

import { flushSync } from 'svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { page as browserPage, userEvent } from 'vitest/browser';
import { goto } from '$app/navigation';
import '#lib/style/tokens.css';
import '#lib/style/base.css';
import { mountForTest, unmountEveryComponent } from '#lib/mounted-components.test-helper.ts';
import { resetPageState } from '#lib/page/page-state.test-helper.ts';
import Faq from './Faq.svelte';

vi.mock('$app/navigation', () => ({ goto: vi.fn(async () => {}) }));
/** The page as SvelteKit gives it, its address set by each test. */
const sveltePage = vi.hoisted(() => ({ url: new URL('http://localhost/faq'), state: {} }));
vi.mock('$app/state', () => ({ page: sveltePage }));

/** The address the page opens at, as SvelteKit gives it, and as the browser shows it. */
function openAt(hash: string): void {
	sveltePage.url = new URL(`http://localhost/faq${hash}`);
	history.replaceState(history.state, '', hash === '' ? location.pathname : hash);
	mountForTest(Faq, { target: document.body });
	flushSync();
}

beforeEach(async () => {
	await browserPage.viewport(1280, 900);
});

afterEach(async () => {
	unmountEveryComponent();
	await resetPageState();
	history.replaceState(history.state, '', location.pathname);
	vi.mocked(goto).mockClear();
});

const faq = browserPage.getByRole('article');

/** Each question, by its words, and whether it is open. */
function questions(): [string | undefined, boolean][] {
	return [...faq.element().querySelectorAll('details')].map((question) => [
		question.querySelector('h2')?.textContent,
		question.open
	]);
}

/** The question of an anchor. */
function question(id: string): HTMLDetailsElement {
	const found = document.getElementById(id);
	if (!(found instanceof HTMLDetailsElement)) {
		throw new Error(`no question #${id}`);
	}
	return found;
}

/** Opens or closes a question by a click on its words, once the browser says so. */
async function toggle(id: string, words: string): Promise<void> {
	const done = toggled(id);
	await userEvent.click(faq.getByText(words));
	await done;
}

/** Waits for the toggle of a question, which the browser fires after its change. */
async function toggled(id: string): Promise<void> {
	await new Promise((resolve) => {
		question(id).addEventListener('toggle', resolve, { once: true });
	});
}

describe('the FAQ', () => {
	it('says its title, the way to ask on Discord in a new tab, its three questions closed and the way home', async () => {
		openAt('');
		const discord = faq.getByRole('link', { name: 'Discord, in #pw-help (opens in a new tab)' });

		await expect.element(faq.getByRole('heading', { level: 1 })).toHaveTextContent('Questions');
		await expect
			.element(discord.element().parentElement)
			.toHaveTextContent("Yours isn't here? Ask on Discord, in #pw-help.");
		await expect.element(discord).toHaveAttribute('href', 'https://discord.gg/Jau2K9Fu8C');
		await expect.element(discord).toHaveAttribute('target', '_blank');
		expect(questions()).toEqual([
			['Where do I find a .build file?', false],
			['How do I get a .build file into the game?', false],
			['Is my build sent anywhere?', false]
		]);
		await expect
			.element(faq.getByRole('link', { name: 'Back to the home page' }))
			.toHaveAttribute('href', '/');
	});

	it('opens the question the address names, the others closed, without writing the address again', async () => {
		openAt('#build-in-game');
		await toggled('build-in-game');

		expect(questions()).toEqual([
			['Where do I find a .build file?', false],
			['How do I get a .build file into the game?', true],
			['Is my build sent anywhere?', false]
		]);
		expect(vi.mocked(goto)).not.toHaveBeenCalled();
	});

	it('opens no question at a broken address, which it never decodes', () => {
		openAt('#%E0');

		expect(questions().filter(([, isOpen]) => isOpen)).toEqual([]);
	});

	it('says its answers, the two sentences of the last on two lines', async () => {
		openAt('');

		await userEvent.click(faq.getByText('Where do I find a .build file?'));
		await userEvent.click(faq.getByText('Is my build sent anywhere?'));

		expect(
			[...question('where-build-file').querySelectorAll('p')].map((said) => said.textContent)
		).toEqual([
			'A .build file holds a build for the Build Planner of Path of Exile 2: its passive tree, its skills and its gear, level by level.',
			'The sites of guides export them beside their builds: Mobalytics, Maxroll, poe.ninja. Some offer to copy its JSON instead.'
		]);
		expect(question('sent-anywhere').querySelector('p')?.innerText).toBe(
			'No. Pathweaver reads your files in your browser, and your builds stay there.\nIt has no account, no form and no statistics.'
		);
	});

	it('writes the anchor of a question opened in the address, in its place', async () => {
		openAt('');

		await toggle('sent-anywhere', 'Is my build sent anywhere?');

		expect(vi.mocked(goto).mock.calls).toEqual([
			['/faq#sent-anywhere', { state: {}, shallow: true, replace: true }]
		]);
	});

	it('takes the anchor away from the address as the question it names closes', async () => {
		openAt('#build-in-game');
		await toggled('build-in-game');

		await toggle('build-in-game', 'How do I get a .build file into the game?');

		expect(vi.mocked(goto).mock.calls).toEqual([
			['/faq', { state: {}, shallow: true, replace: true }]
		]);
	});

	it('leaves the address as it is as another question closes', async () => {
		openAt('#build-in-game');
		question('sent-anywhere').open = true;
		await toggled('sent-anywhere');
		vi.mocked(goto).mockClear();

		await toggle('sent-anywhere', 'Is my build sent anywhere?');

		expect(vi.mocked(goto)).not.toHaveBeenCalled();
	});
});
