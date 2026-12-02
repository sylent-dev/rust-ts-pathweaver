<!-- A question of the FAQ, folded (specs.md, Window layout: the FAQ; the owner, 2026-12-01, « N1
     Rows »): a row on a shade, a shade darker under the pointer, its sign at its right, « + » in the
     weak grey whose upright lies down into a « − » of the blue as it opens; its answer under it.
     Opening it writes its anchor in the address, the link to paste in #pw-help, in place of the
     address shown (Back leaves the page, never goes back through the questions); closing the
     question the address names takes its anchor away, so that a link copied never opens a question
     closed (the owner, 2026-12-02). It opens with its answer sliding down in 260 ms as it fades in,
     coming down 6 pixels, and closes with it fading out in 120 ms as it slides up in 180 ms
     (« Slide & fade »), its sign raised again as soon as it starts closing; at once when the system
     asks for less motion. -->
<script lang="ts">
	import { untrack, type Snippet } from 'svelte';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { tokenAt } from '#lib/overview/flash.ts';
	import { asksForLessMotion } from '#lib/page/less-motion.svelte.ts';

	interface Props {
		/** Its anchor in the address: /faq#id. */
		id: string;
		question: string;
		/** Whether it opens with the page: the question of the anchor in the address. */
		isOpenFirst: boolean;
		/** Its answer: its paragraphs, or blocks of their own. */
		children: Snippet;
	}

	let { id, question, isOpenFirst, children }: Props = $props();

	/** How its answer slides: in milliseconds, and the curve of the motion. */
	const OPENING = { milliseconds: 260, curve: '--ease-out-soft' };
	const CLOSING = { milliseconds: 180, curve: 'ease-in' };
	/** How long its answer takes to fade out as it closes, in milliseconds. */
	const FADING_OUT = 120;

	let details: HTMLDetailsElement | undefined = $state();
	let answer: HTMLDivElement | undefined = $state();
	let said: HTMLDivElement | undefined = $state();
	/** Whether it is closing, still open while its answer slides up. */
	let isClosing = $state(false);
	/** Whether its answer slides, its height that of the motion, its text cut at its edge. */
	let isSliding = $state(false);

	/**
	 * Opens it with the page when the address names it, once: an attribute `open` would be set again
	 * each time its other attributes change, closing it as it slides.
	 */
	function openFirst(question: HTMLDetailsElement): void {
		question.open = untrack(() => isOpenFirst);
	}

	/** Opens or closes it, its answer moving, but when the system asks for less motion. */
	function toggleMoving(event: MouseEvent): void {
		if (asksForLessMotion.current || !details || !answer || !said) {
			return;
		}
		event.preventDefault();
		if (details.open && !isClosing) {
			close(details, answer, said);
		} else {
			open(details, answer, said);
		}
	}

	/** Opens it, its answer sliding down from where it is, from nothing or from half closed. */
	function open(question: HTMLDetailsElement, body: HTMLDivElement, text: HTMLDivElement): void {
		const from = isClosing ? body.getBoundingClientRect().height : 0;
		isClosing = false;
		stop(body);
		stop(text);
		question.open = true;
		const to = body.getBoundingClientRect().height;
		slide(body, from, to, OPENING);
		text.animate(
			[
				{ opacity: 0, translate: '0 -6px' },
				{ opacity: 1, translate: '0 0' }
			],
			{
				duration: OPENING.milliseconds,
				easing: 'ease-out'
			}
		);
	}

	/** Closes it once its answer has faded out and slid up. */
	function close(question: HTMLDetailsElement, body: HTMLDivElement, text: HTMLDivElement): void {
		isClosing = true;
		text.animate([{ opacity: 1 }, { opacity: 0 }], { duration: FADING_OUT, fill: 'forwards' });
		slide(body, body.getBoundingClientRect().height, 0, CLOSING).onfinish = () => {
			isClosing = false;
			question.open = false;
			stop(text);
		};
	}

	/** Slides the answer from one height to another, the motion stopped before. */
	function slide(
		body: HTMLDivElement,
		from: number,
		to: number,
		{ milliseconds, curve }: { milliseconds: number; curve: string }
	): Animation {
		stop(body);
		isSliding = true;
		const motion = body.animate([{ height: `${from}px` }, { height: `${to}px` }], {
			duration: milliseconds,
			easing: curve.startsWith('--') ? tokenAt(body, curve) : curve
		});
		motion.addEventListener('finish', () => {
			isSliding = false;
		});
		return motion;
	}

	/** Stops the motions of an element where they are, without their end. */
	function stop(element: HTMLElement): void {
		for (const motion of element.getAnimations()) {
			motion.cancel();
		}
	}

	/** A new address in place of the one shown, the page, its scroll and its focus kept. */
	function inPlace(): { state: App.PageState; shallow: true; replace: true } {
		return { state: page.state, shallow: true, replace: true };
	}

	/** Writes the anchor of the question opened in the address, or takes it away once closed. */
	function writeAddress(event: ToggleEvent): void {
		const anchor = `#${id}`;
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
	class:is-closing={isClosing}
	{id}
	{@attach openFirst}
	ontoggle={writeAddress}
>
	<summary onclick={toggleMoving}>
		<h2>{question}</h2>
		<span class="sign" aria-hidden="true"></span>
	</summary>
	<div bind:this={answer} class="answer" class:is-sliding={isSliding}>
		<div bind:this={said}>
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
</style>
