<!-- A question of the FAQ, folded (specs.md, Window layout: the FAQ; the owner, 2026-12-01, « N1
     Rows »): a row on a shade, a shade darker under the pointer, its sign at its right, « + » in the
     weak grey whose upright lies down into a « − » of the blue as it opens; its answer under it.
     Opening it writes its anchor in the address, the link to paste in #pw-help, in place of the
     address shown (Back leaves the page, never goes back through the questions); closing the
     question the address names takes its anchor away, so that a link copied never opens a question
     closed (the owner, 2026-12-02). -->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';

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

<details class="question" {id} open={isOpenFirst} ontoggle={writeAddress}>
	<summary>
		<h2>{question}</h2>
		<span class="sign" aria-hidden="true"></span>
	</summary>
	<div class="answer">
		{@render children()}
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

	.answer :global(p) {
		margin: 0 0 10px;
		color: color-mix(in srgb, var(--text) 82%, var(--weak));
	}

	/* Two strokes, the upright one laid flat as the question opens, the blue while it is open. */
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

	.question[open] .sign::before,
	.question[open] .sign::after {
		background: var(--accent);
	}

	.question[open] .sign::after {
		rotate: 0deg;
	}
</style>
