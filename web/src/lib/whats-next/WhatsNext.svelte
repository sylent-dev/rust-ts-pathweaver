<!-- What's next (specs.md, Window layout: the band of the site, the foot of the site): the link
     that opens the box of what the next versions bring, a link in words in the band of the site and
     at the top of the pages on the paper of the site (PaperPage), a link of the foot in the foot of
     the site; a second click on it, ×, Esc or a click outside closes it, the keyboard back on the
     link. A page may hold two, at its top and in its foot, the box a window of its own for each
     (popup.svelte.ts), so that the link that opened it draws it and takes the keyboard back. One
     box at a time over the page with the other windows and menus. -->
<script lang="ts">
	import { t } from '#lib/i18n.ts';
	import { popup, popupArea } from '#lib/page/popup.svelte.ts';
	import FootLink from '#lib/site/FootLink.svelte';
	import SiteLink from '#lib/site/SiteLink.svelte';
	import NextBox from './NextBox.svelte';

	interface Props {
		/** The link drawn: a link in words of the band of the site, or a link of the foot. */
		link?: 'site-link' | 'foot-link';
	}

	let { link = 'site-link' }: Props = $props();

	let trigger: SiteLink | FootLink | undefined = $state();

	const popupName = $derived(link === 'site-link' ? 'whats-next' : 'whats-next-from-foot');
	const isOpen = $derived(popup.isOpen(popupName));

	/**
	 * Closed, the keyboard goes back to the link, however it was closed: the box took it with
	 * it, and the page would give it to no element.
	 */
	let wasOpen = false;
	$effect(() => {
		if (wasOpen && !isOpen) {
			trigger?.focus();
		}
		wasOpen = isOpen;
	});
</script>

<!-- The link and its box one area, so that a click in either doesn't close it (page-events.ts). -->
<div class="whats-next" class:is-in-band={link === 'site-link'} {...popupArea(popupName)}>
	{#if link === 'site-link'}
		<SiteLink
			bind:this={trigger}
			label={t('site-whats-next')}
			isExpanded={isOpen}
			onclick={() => popup.toggle(popupName)}
		/>
	{:else}
		<FootLink
			bind:this={trigger}
			label={t('site-whats-next')}
			isExpanded={isOpen}
			onclick={() => popup.toggle(popupName)}
		/>
	{/if}
	{#if isOpen}
		<NextBox onclose={() => popup.close()} />
	{/if}
</div>

<style>
	.whats-next {
		display: flex;
	}

	/* The full height of the row of the links it is in. */
	.is-in-band {
		height: 100%;
	}
</style>
