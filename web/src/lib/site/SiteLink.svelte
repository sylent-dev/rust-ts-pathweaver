<!-- A link in words, as on the band of the site (specs.md, Window layout): in the colour of the frame
     of the logo, the full height of its row; on hover, its words turn to the colour of the text and
     a line of 2 pixels sweeps under them, never left drawn: in the band of the site and at the top
     of the pages on the paper of the site (the FAQ, Report a bug), under the zone of the first visit
     (Paste JSON, Open a sample build). Its parent may set the colour of its words on hover,
     `--site-link-hover` (the colour of the text by default). Given an address, it leads out of the
     website, in a new tab, so that the builds open stay open, which its name says to a screen
     reader (WCAG G201); given a page of the website (`pageHref`), it opens it in place, its words
     in the colour of the hover while that page is shown, and may do something more as it is
     followed (`onclick`); given an action of the page, it is a button, which may open a box, its
     words then in the colour of the hover while it is open. Compact, 32 pixels high and its words
     almost to its edges: under the zone of the first visit. -->
<script lang="ts">
	import { outsideLink } from './outside-link.ts';

	type Props = {
		label: string;
		/** The height of its row: the band's, or 32 pixels. */
		size?: 'band' | 'compact';
	} & (
		| { href: string; pageHref?: never; isCurrent?: never; onclick?: never; isExpanded?: never }
		| {
				/** The address of a page of the website, resolved under its path (`resolve`). */
				pageHref: string;
				/** Whether that page is the one shown. */
				isCurrent?: boolean;
				/** What the page does besides, as it is clicked (My library shows no build). */
				onclick?: (event: MouseEvent) => void;
				href?: never;
				isExpanded?: never;
		  }
		| {
				onclick: () => void;
				/** Whether the box it opens is open; none for a button that opens nothing. */
				isExpanded?: boolean;
				href?: never;
				pageHref?: never;
				isCurrent?: never;
		  }
	);

	let { label, size = 'band', href, pageHref, isCurrent, onclick, isExpanded }: Props = $props();

	let button: HTMLButtonElement | undefined = $state();

	/** Gives the keyboard to the button of an action, as when the field it opened closes. */
	export function focus(): void {
		button?.focus();
	}
</script>

{#if href !== undefined}
	<a class="link" class:is-compact={size === 'compact'} {...outsideLink(href, label)}>
		<span class="label">{label}</span>
	</a>
{:else if pageHref !== undefined}
	<!-- eslint-disable svelte/no-navigation-without-resolve -- resolved by its parent -->
	<a
		class="link"
		class:is-compact={size === 'compact'}
		href={pageHref}
		aria-current={isCurrent === true ? 'page' : undefined}
		{onclick}
	>
		<span class="label">{label}</span>
	</a>
	<!-- eslint-enable svelte/no-navigation-without-resolve -->
{:else}
	<button
		bind:this={button}
		type="button"
		class="link"
		class:is-compact={size === 'compact'}
		aria-expanded={isExpanded}
		{onclick}
	>
		<span class="label">{label}</span>
	</button>
{/if}

<style>
	.link {
		display: flex;
		align-items: center;
		height: 100%;
		padding: 0 16px;
		border: none;
		background: none;
		color: var(--accent);
		font-family: var(--site-link-font);
		font-weight: var(--site-link-weight);
		font-size: var(--site-link-size);
		text-decoration: none;
		cursor: pointer;
		transition: color var(--hover-fade);
	}

	.is-compact {
		height: 32px;
		padding: 0 4px;
	}

	.link:hover,
	.link[aria-current='page'],
	.link[aria-expanded='true'] {
		color: var(--site-link-hover, var(--text));
	}

	.label {
		position: relative;
		line-height: 1;
	}

	.label::after {
		content: '';
		position: absolute;
		left: 0;
		right: 0;
		bottom: -8px;
		height: 2px;
		background: currentColor;
		transform: scaleX(0);
		transform-origin: 0;
	}

	/* It draws itself from the left, rests a moment and leaves by its other end, in 500 ms (the
	   owner, 2026-11-20); none when the system asks for less motion, the colour alone saying the
	   hover. */
	.link:hover .label::after {
		animation: sweep 500ms both;
	}

	@media (prefers-reduced-motion: reduce) {
		.link:hover .label::after {
			animation: none;
		}
	}

	@keyframes sweep {
		0% {
			transform: scaleX(0);
			transform-origin: 0;
			animation-timing-function: var(--ease-out-soft);
		}
		40% {
			transform: scaleX(1);
			transform-origin: 0;
		}
		60% {
			transform: scaleX(1);
			transform-origin: 100%;
			animation-timing-function: cubic-bezier(0.5, 0, 0.75, 0.3);
		}
		100% {
			transform: scaleX(0);
			transform-origin: 100%;
		}
	}
</style>
