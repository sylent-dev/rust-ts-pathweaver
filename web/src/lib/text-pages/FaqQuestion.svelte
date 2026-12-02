<!-- A question of the FAQ, folded (specs.md, Window layout: the FAQ; the owner, 2026-12-01, « N1
     Rows »): a row on a shade, a shade darker under the pointer, its sign at its right, « + » in the
     weak grey whose upright lies down into a « − » of the blue as it opens; its answer under it.
     Opening it writes its anchor in the address, the link to paste in #pw-help, in place of the
     address shown (Back leaves the page, never goes back through the questions); closing the
     question the address names takes its anchor away, so that a link copied never opens a question
     closed (the owner, 2026-12-02); open as the page opens when the address names it, Back included. It opens with its answer sliding down in 260 ms as it fades in,
     coming down 6 pixels, and closes with it fading out in 120 ms as it slides up in 180 ms
     (« Slide & fade »), its sign raised again as soon as it starts closing; at once when the system
     asks for less motion. -->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { asksForLessMotion } from '#lib/page/less-motion.svelte.ts';
	import { tokenAt } from '#lib/style/tokens.ts';

	interface Props {
		/** Its anchor in the address: /faq#id. */
		id: string;
		/** Its words, the title of its row. */
		words: string;
		/** Its answer: its paragraphs, or blocks of their own. */
		children: Snippet;
	}

	let { id, words, children }: Props = $props();

	/** Its anchor as the address writes it: compared as written, never decoded (/faq#%E0 throws). */
	const anchor = $derived(`#${id}`);

	/** How long its answer slides, in milliseconds, opening and closing. */
	const OPENING_MILLISECONDS = 260;
	const CLOSING_MILLISECONDS = 180;
	/** How long its answer takes to fade out as it closes, in milliseconds. */
	const FADING_OUT_MILLISECONDS = 120;

	let details: HTMLDetailsElement | undefined = $state();
	/** The answer, which slides, and its text inside it, which fades. */
	let answer: HTMLDivElement | undefined = $state();
	let answerText: HTMLDivElement | undefined = $state();
	/** How its answer moves: still, or sliding down as it opens, or up as it closes, still open. */
	let motion: 'still' | 'opening' | 'closing' = $state('still');

	/**
	 * Opens it with the page when the address the browser shows names it: once, as an attribute
	 * `open` would be set again each time its other attributes change, closing it as it slides; in
	 * the address of the browser, where its anchor is written, since SvelteKit gives back on Back the
	 * address of the page before the anchor was written.
	 */
	function openFirst(element: HTMLDetailsElement): void {
		element.open = location.hash === `#${element.id}`;
	}

	/** Opens or closes it, its answer moving, but when the system asks for less motion. */
	function toggleMoving(event: MouseEvent): void {
		if (asksForLessMotion.current || !details || !answer || !answerText) {
			return;
		}
		event.preventDefault();
		if (details.open && motion !== 'closing') {
			close(details, answer, answerText);
		} else {
			open(details, answer, answerText);
		}
	}

	/** Opens it, its answer sliding down from where it is, from nothing or from half closed. */
	function open(
		question: HTMLDetailsElement,
		sliding: HTMLDivElement,
		fading: HTMLDivElement
	): void {
		const from = motion === 'closing' ? sliding.getBoundingClientRect().height : 0;
		stop(sliding);
		stop(fading);
		question.open = true;
		const to = sliding.getBoundingClientRect().height;
		slide(sliding, from, to, OPENING_MILLISECONDS, tokenAt(sliding, '--ease-out-soft'), 'opening');
		fading.animate(
			[
				{ opacity: 0, translate: '0 -6px' },
				{ opacity: 1, translate: '0 0' }
			],
			{ duration: OPENING_MILLISECONDS, easing: 'ease-out' }
		);
	}

	/** Closes it once its answer has faded out and slid up. */
	function close(
		question: HTMLDetailsElement,
		sliding: HTMLDivElement,
		fading: HTMLDivElement
	): void {
		fading.animate([{ opacity: 1 }, { opacity: 0 }], {
			duration: FADING_OUT_MILLISECONDS,
			fill: 'forwards'
		});
		const height = sliding.getBoundingClientRect().height;
		slide(sliding, height, 0, CLOSING_MILLISECONDS, 'ease-in', 'closing').onfinish = () => {
			question.open = false;
			stop(fading);
		};
	}

	/**
	 * Slides the answer from one height to another, the motion before it stopped, and says it still
	 * once it ends.
	 */
	function slide(
		sliding: HTMLDivElement,
		from: number,
		to: number,
		milliseconds: number,
		easing: string,
		way: 'opening' | 'closing'
	): Animation {
		stop(sliding);
		motion = way;
		const animation = sliding.animate([{ height: `${from}px` }, { height: `${to}px` }], {
			duration: milliseconds,
			easing
		});
		animation.addEventListener('finish', () => {
			motion = 'still';
		});
		return animation;
	}

	/** Stops the motions of an element where they are, without their end. */
	function stop(element: HTMLElement): void {
		for (const animation of element.getAnimations()) {
			animation.cancel();
		}
	}

	/** A new address in place of the one shown, the page, its scroll and its focus kept. */
	function inPlace(): { state: App.PageState; shallow: true; replace: true } {
		return { state: page.state, shallow: true, replace: true };
	}

	/** Writes the anchor of the question opened in the address, or takes it away once closed. */
	function writeAddress(event: ToggleEvent): void {
		if (event.newState === 'open') {
			if (location.hash !== anchor) {
				// eslint-disable-next-line svelte/no-navigation-without-resolve -- resolved, its anchor after it
				void goto(`${resolve('/faq')}${anchor}`, inPlace());
			}
		} else if (location.hash === anchor) {
			void goto(resolve('/faq'), inPlace());
		}
	}
</script>

<details
	bind:this={details}
	class="question"
	class:is-closing={motion === 'closing'}
	{id}
	{@attach openFirst}
	ontoggle={writeAddress}
>
	<summary onclick={toggleMoving}>
		<h2>{words}</h2>
		<span class="sign" aria-hidden="true"></span>
	</summary>
	<div bind:this={answer} class="answer" class:is-sliding={motion !== 'still'}>
		<div bind:this={answerText}>
			{@render children()}
		</div>
	</div>
</details>

<style>
	.question {
		scroll-margin-top: 24px;
		background: var(--inset);
	}

	summary {
		display: flex;
		align-items: center;
		gap: 16px;
		padding: 14px 20px;
		cursor: pointer;
		list-style: none;
		transition: background var(--hover-fade);
	}

	summary::-webkit-details-marker {
		display: none;
	}

	summary:hover {
		background: var(--inset);
	}

	h2 {
		flex: 1;
		margin: 0;
		color: var(--text);
		font-size: 1.07em;
		font-weight: 700;
		line-height: 1.35;
	}

	.answer {
		padding: 0 20px 6px;
	}

	.is-sliding {
		box-sizing: border-box;
		overflow: hidden;
	}

	.answer :global(p) {
		margin: 0 0 10px;
		color: color-mix(in srgb, var(--text) 82%, var(--weak));
	}

	/* Two strokes, the upright one laid flat as the question opens, the blue while it is open, both
	   raised again as soon as it starts closing. */
	.sign {
		position: relative;
		flex: none;
		width: 12px;
		height: 12px;
	}

	.sign::before,
	.sign::after {
		content: '';
		position: absolute;
		top: 5px;
		left: 0;
		width: 12px;
		height: 2px;
		background: var(--weak);
		transition:
			rotate 0.25s var(--ease-out-soft),
			background 0.25s;
	}

	.sign::after {
		rotate: 90deg;
	}

	.question[open]:not(.is-closing) .sign::before,
	.question[open]:not(.is-closing) .sign::after {
		background: var(--accent);
	}

	.question[open]:not(.is-closing) .sign::after {
		rotate: 0deg;
	}

	/* At once when the system asks for less motion, as its answer. */
	@media (prefers-reduced-motion: reduce) {
		.sign::before,
		.sign::after {
			transition: none;
		}
	}
</style>
