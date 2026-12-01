<!-- What's next (specs.md, Window layout: the band of the site, the foot of the site): the link
     that opens the box of what the next versions bring, a link in words in the band of the site
     and over the first visit, a link of the foot in the foot of the site; a second click on it, ×,
     Esc or a click outside closes it, the keyboard back on the link. A page may hold two (over the
     first visit and in its foot): only the one that opened the box draws it and takes the
     keyboard back. One box at a time over the page with the other windows and menus
     (popup.svelte.ts). -->
<script lang="ts">
	import { t } from '#lib/i18n.ts';
	import { popup, popupArea } from '#lib/page/popup.svelte.ts';
	import FootLink from '#lib/site/FootLink.svelte';
	import SiteLink from '#lib/site/SiteLink.svelte';
	import NextBox from './NextBox.svelte';

	interface Props {
		/** Where its link is: in the band of the site (or over the first visit), or in the foot. */
		place?: 'band' | 'foot';
	}

	let { place = 'band' }: Props = $props();

	let link: SiteLink | FootLink | undefined = $state();

	/** Whether this link opened the box, set back once the box is closed. */
	let hasOpenedBox = $state(false);

	const isOpen = $derived(hasOpenedBox && popup.isOpen('whats-next'));

	function toggle(): void {
		hasOpenedBox = true;
		popup.toggle('whats-next');
	}

	/**
	 * Closed, the keyboard goes back to the link, however it was closed: the box took it with
	 * it, and the page would give it to no element.
	 */
	let wasOpen = false;
	$effect(() => {
		if (wasOpen && !isOpen) {
			hasOpenedBox = false;
			link?.focus();
		}
		wasOpen = isOpen;
	});
</script>

<!-- The link and its box one area, so that a click in either doesn't close it (page-events.ts). -->
<div class="whats-next" class:is-in-band={place === 'band'} {...popupArea('whats-next')}>
	{#if place === 'band'}
		<SiteLink bind:this={link} label={t('site-whats-next')} isExpanded={isOpen} onclick={toggle} />
	{:else}
		<FootLink bind:this={link} label={t('site-whats-next')} isExpanded={isOpen} onclick={toggle} />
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
