<!-- A link of the foot of the site (specs.md, Window layout): in the accent, Manrope 600, 13 pixels,
     the colour of the text on hover. Given an address, it leads out of the website, in a new tab,
     which its name says to a screen reader (WCAG G201), as SiteLink; given an action of the page,
     it is a button, which may open a box, its words then in the colour of the text while it is
     open. -->
<script lang="ts">
	import { t } from '#lib/i18n.ts';

	type Props = { label: string } & (
		| { href: string; onclick?: never; isExpanded?: never }
		| {
				onclick: () => void;
				/** Whether the box it opens is open; none for a button that opens nothing. */
				isExpanded?: boolean;
				href?: never;
		  }
	);

	let { label, href, onclick, isExpanded }: Props = $props();

	let button: HTMLButtonElement | undefined = $state();

	/** Gives the keyboard to the button of an action, as when the box it opened closes. */
	export function focus(): void {
		button?.focus();
	}
</script>

{#if href !== undefined}
	<!-- eslint-disable svelte/no-navigation-without-resolve -- an address outside the website, which resolve() would put under its path -->
	<a
		class="link"
		{href}
		target="_blank"
		rel="noopener noreferrer"
		aria-label={t('site-link-new-tab', { label })}>{label}</a
	>
	<!-- eslint-enable svelte/no-navigation-without-resolve -->
{:else}
	<button bind:this={button} type="button" class="link" aria-expanded={isExpanded} {onclick}
		>{label}</button
	>
{/if}

<style>
	.link {
		padding: 0;
		border: none;
		background: none;
		color: var(--accent);
		font: inherit;
		font-weight: 600;
		text-decoration: none;
		cursor: pointer;
		transition: color var(--hover-fade);
	}

	.link:is(:hover, :focus-visible),
	.link[aria-expanded='true'] {
		color: var(--text);
	}
</style>
