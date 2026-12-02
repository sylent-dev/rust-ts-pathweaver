// The FAQ in a real browser (specs.md, Window layout: the FAQ): its title, the way to ask on
// Discord, its questions folded, the one the address names open, the anchor of a question written
// in the address as it opens and taken away as it closes, its answer sliding as it opens and closes,
// at once when the system asks for less motion; the way back to the home page under them.

import { flushSync } from 'svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { commands, page as browserPage, userEvent } from 'vitest/browser';
import { goto } from '$app/navigation';
import '#lib/style/tokens.css';
import '#lib/style/base.css';
import { mountForTest, unmountEveryComponent } from '#lib/mounted-components.test-helper.ts';
import { resetPageState } from '#lib/page/page-state.test-helper.ts';
import Faq from './Faq.svelte';

vi.mock('$app/navigation', () => ({ goto: vi.fn(async () => {}) }));
vi.mock('$app/state', () => ({ page: { state: {} } }));

/**
 * Opens the page at an address the browser shows, once the question it names is open: the browser
 * says so after the page is drawn.
 */
async function openAt(hash: string): Promise<void> {
	history.replaceState(history.state, '', hash === '' ? location.pathname : hash);
	mountForTest(Faq, { target: document.body });
	flushSync();
	const named = document.getElementById(hash.slice(1));
	if (named instanceof HTMLDetailsElement) {
		await toggled(named.id);
	}
}

beforeEach(async () => {
	await browserPage.viewport(1280, 900);
	await commands.setMotion('no-preference');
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

/** The answer of a question, which slides. */
function answerOf(id: string): HTMLElement {
	const answer = question(id).querySelector('summary + div');
	if (!(answer instanceof HTMLElement)) {
		throw new Error(`no answer to #${id}`);
	}
	return answer;
}

/** The sign of a question, « + » or « − ». */
function signOf(id: string): Element {
	const sign = question(id).querySelector('summary [aria-hidden="true"]');
	if (sign === null) {
		throw new Error(`no sign to #${id}`);
	}
	return sign;
}

/**
 * The motions of an element: how long each lasts, and the heights it slides between, or else the
 * opacities it fades between.
 */
function motionsOf(element: Element | null): [number, number[]][] {
	return (element?.getAnimations() ?? []).map((motion) => {
		const frames = motion.effect instanceof KeyframeEffect ? motion.effect.getKeyframes() : [];
		return [
			Number(motion.effect?.getTiming().duration),
			frames.map((frame) => Number.parseFloat(String(frame['height'] ?? frame['opacity'])))
		];
	});
}

/** Waits for the motions of an element to end. */
async function finished(element: Element): Promise<void> {
	await Promise.all(element.getAnimations().map((motion) => motion.finished));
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
		await openAt('');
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

	it('opens the question the address the browser shows names, as on Back, the others closed, without writing the address again', async () => {
		await openAt('#build-in-game');

		expect(questions()).toEqual([
			['Where do I find a .build file?', false],
			['How do I get a .build file into the game?', true],
			['Is my build sent anywhere?', false]
		]);
		expect(vi.mocked(goto)).not.toHaveBeenCalled();
	});

	it('opens no question at a broken address, which it never decodes', async () => {
		await openAt('#%E0');

		expect(questions().filter(([, isOpen]) => isOpen)).toEqual([]);
	});

	it('says its answers, the two sentences of the last on two lines', async () => {
		await openAt('');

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

	it('gives the folders of the game between the two sentences of their answer', async () => {
		await openAt('#build-in-game');

		expect(
			[...(answerOf('build-in-game').firstElementChild?.children ?? [])].map((part) =>
				part.tagName === 'P' ? part.textContent : part.tagName
			)
		).toEqual([
			'Put it in the folder where Path of Exile 2 reads the builds of its Build Planner:',
			'UL',
			'DIV',
			'The game watches this folder: a file put there shows in its Build Planner.'
		]);
	});

	it('writes the anchor of a question opened in the address, in its place', async () => {
		await openAt('');

		await toggle('sent-anywhere', 'Is my build sent anywhere?');

		expect(vi.mocked(goto).mock.calls).toEqual([
			['/faq#sent-anywhere', { state: {}, shallow: true, replace: true }]
		]);
	});

	it('takes the anchor away from the address as the question it names closes', async () => {
		await openAt('#build-in-game');

		await toggle('build-in-game', 'How do I get a .build file into the game?');

		expect(vi.mocked(goto).mock.calls).toEqual([
			['/faq', { state: {}, shallow: true, replace: true }]
		]);
	});

	it('leaves the address as it is as another question closes', async () => {
		await openAt('#build-in-game');
		question('sent-anywhere').open = true;
		await toggled('sent-anywhere');
		vi.mocked(goto).mockClear();

		await toggle('sent-anywhere', 'Is my build sent anywhere?');

		expect(vi.mocked(goto)).not.toHaveBeenCalled();
	});

	it('slides the answer of a question down as it opens, its text fading in as it comes down', async () => {
		await openAt('');

		await userEvent.click(faq.getByText('Is my build sent anywhere?'));
		const answer = answerOf('sent-anywhere');
		const motions = [motionsOf(answer), motionsOf(answer.firstElementChild)];
		await finished(answer);

		expect([question('sent-anywhere').open, motions]).toEqual([
			true,
			[[[260, [0, expect.closeTo(answer.getBoundingClientRect().height, 2)]]], [[260, [0, 1]]]]
		]);
	});

	it('keeps a question open while its answer fades and slides up, its sign raised, then closes it', async () => {
		await openAt('#sent-anywhere');
		const closing = question('sent-anywhere');
		const answer = answerOf('sent-anywhere');
		const height = answer.getBoundingClientRect().height;

		await userEvent.click(faq.getByText('Is my build sent anywhere?'));
		const motions = [motionsOf(answer), motionsOf(answer.firstElementChild)];
		for (const motion of answer.getAnimations()) {
			motion.pause();
		}
		// The sign turns as a transition of its style, the motions of the answer stopped meanwhile.
		await Promise.all(
			document
				.getAnimations()
				.filter((motion) => motion instanceof CSSTransition)
				.map((motion) => motion.finished)
		);
		const whileClosing = [
			closing.open,
			getComputedStyle(signOf('sent-anywhere'), '::after').rotate,
			motions
		];
		const closed = toggled('sent-anywhere');
		for (const motion of answer.getAnimations()) {
			motion.play();
		}
		await closed;

		expect([whileClosing, closing.open]).toEqual([
			[true, '90deg', [[[180, [expect.closeTo(height, 2), 0]]], [[120, [1, 0]]]]],
			false
		]);
	});

	it('opens a question again from where its answer is, as it closes', async () => {
		await openAt('#sent-anywhere');
		const answer = answerOf('sent-anywhere');
		await userEvent.click(faq.getByText('Is my build sent anywhere?'));
		const [closingMotion] = answer.getAnimations();
		closingMotion?.pause();
		if (closingMotion) {
			closingMotion.currentTime = 90;
		}
		const halfClosed = answer.getBoundingClientRect().height;

		await userEvent.click(faq.getByText('Is my build sent anywhere?'));
		const [from] = motionsOf(answer)[0]?.[1] ?? [];
		await finished(answer);

		expect([question('sent-anywhere').open, from]).toEqual([true, expect.closeTo(halfClosed, 2)]);
	});

	it('opens and closes a question at once when the system asks for less motion', async () => {
		await commands.setMotion('reduce');
		await openAt('');

		await toggle('sent-anywhere', 'Is my build sent anywhere?');
		const opened = [
			question('sent-anywhere').open,
			motionsOf(answerOf('sent-anywhere')),
			// The sign, a transition of its style, turned at once too.
			document
				.getAnimations()
				.filter(
					(animation) =>
						animation instanceof CSSTransition && animation.transitionProperty === 'rotate'
				)
		];
		await toggle('sent-anywhere', 'Is my build sent anywhere?');

		expect([opened, question('sent-anywhere').open]).toEqual([[true, [], []], false]);
	});
});
