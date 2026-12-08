<!-- A page of the site on the graph paper of the first visit (specs.md, Window layout: the home page
     at the first visit and the pages of text, one paper for the pages of the site): over the whole
     window, without the band of the site, under the line « Pathweaver is free. » (The donations),
     the brand floating at its top left, FAQ, Report a bug and What's next at its top right, FAQ in
     the colour of the text while it is shown (`current`); over the paper, a fluid under the pointer; while files are over the page, the whole paper lit around
     them; the foot of the site under the page, the page and its foot filling the window together
     (the foot at the bottom of the window when the page is short, at the bottom of its scroll when
     it is long), the paper and the fluid running on over its top as the page fades into it. The
     brand leads to the home page, the library while builds are open, but on the home page itself
     (`brand`). -->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { resolve } from '$app/paths';
	import Brand from '#lib/brand/Brand.svelte';
	import GridFluid from './GridFluid.svelte';
	import { t } from '#lib/i18n.ts';
	import { fileDrop } from '#lib/page/file-drop.svelte.ts';
	import { showLibraryOnFollow } from '#lib/library/library-link.ts';
	import WhatsNext from '#lib/whats-next/WhatsNext.svelte';
	import SiteFoot from './SiteFoot.svelte';
	import SiteLink from './SiteLink.svelte';
	import SupportLine from './SupportLine.svelte';
	import { REPORT_BUG_URL } from './site-links.ts';

	interface Props {
		/** What the brand at its top is: the name of the home page, or the link back to it. */
		brand: 'home-name' | 'link-home';
		/** The page of the site it is, when one of its links at its top leads to it. */
		current?: 'faq';
		/** The page under its top, in a column that takes the height its top leaves. */
		children: Snippet;
	}

	let { brand, current, children }: Props = $props();

	/**
	 * Where the files are over the page, from its top left corner, which the paper is lit around:
	 * from the drag alone, since the paper is lit only under files, and a drag from the system fires
	 * no pointermove. From the corner of the page, not of the window: the page scrolls to its foot.
	 */
	let pointer = $state({ x: '50%', y: '40%' });

	function follow(event: DragEvent & { currentTarget: HTMLElement }): void {
		const corner = event.currentTarget.getBoundingClientRect();
		pointer = { x: `${event.clientX - corner.left}px`, y: `${event.clientY - corner.top}px` };
	}
</script>

<!-- One layer for the page and its foot, so that the paper and the fluid of the page lie over the
     shade of the foot (SiteFoot.svelte). -->
<div class="paper-page">
	<SupportLine />
	<main
		class="page"
		class:is-over={fileDrop.isOver}
		style:--x={pointer.x}
		style:--y={pointer.y}
		ondragover={follow}
	>
		<div class="top">
			<!-- The name larger, a little further from the mark, on its middle (2l, the mock-up). -->
			{#if brand === 'link-home'}
				<a class="home" href={resolve('/')} onclick={showLibraryOnFollow}>
					{@render brandOfPage()}
				</a>
			{:else}
				{@render brandOfPage()}
			{/if}
			<nav class="links">
				<SiteLink pageHref={resolve('/faq')} isCurrent={current === 'faq'} label={t('site-faq')} />
				<SiteLink href={REPORT_BUG_URL} label={t('site-report-bug')} />
				<WhatsNext />
			</nav>
		</div>
		{@render children()}
		<!-- After the page, so that the fluid lies over what the page draws behind it (the watermark
		     of the first visit). -->
		<GridFluid />
	</main>
	<SiteFoot />
</div>

{#snippet brandOfPage()}
	<Brand --brand-mark-size="26px" --brand-size="22px" --brand-gap="10px" --brand-name-offset="0" />
{/snippet}

<style>
	/* The page takes the height the line above it and its foot leave it in the window, its foot at
	   the bottom of the window when the page is short (4bis6, the owner, 2026-12-01: « comme un sticky footer »). */
	.paper-page {
		isolation: isolate;
		display: flex;
		flex-direction: column;
		min-height: 100vh;
	}

	/* The graph paper of the pages of the site, its own: a tile of 48 px, twice that of the blocks,
	   so that the fluid runs along its main lines (2l, the owner, 2026-11-18); it runs on over the
	   top of the foot, in the phase of its lines, fading out as the page fades into the shade of the
	   foot, and its fluid with it. */
	.page {
		--tile: 48px;
		--grid-fluid-overhang: var(--site-foot-fade);
		position: relative;
		isolation: isolate;
		flex: 1;
		display: flex;
		flex-direction: column;
	}

	.page::before {
		content: '';
		position: absolute;
		inset: 0 0 auto;
		z-index: -1;
		height: calc(100% + var(--site-foot-fade));
		pointer-events: none;
		background: var(--texture-colour);
		opacity: var(--texture-opacity);
		mask-image:
			var(--texture), linear-gradient(#000 calc(100% - var(--site-foot-fade)), transparent);
		mask-size:
			var(--tile) var(--tile),
			100% 100%;
		mask-repeat: repeat, no-repeat;
		mask-composite: intersect;
	}

	/* While files are over the page, the whole paper lights up in the accent, from the pointer,
	   running on over the top of the foot as the paper does. */
	.page::after {
		content: '';
		position: absolute;
		inset: 0 0 auto;
		z-index: -1;
		display: none;
		height: calc(100% + var(--site-foot-fade));
		pointer-events: none;
		background: var(--accent);
		mask-image:
			var(--texture),
			radial-gradient(circle 1600px at var(--x) var(--y), #000 0%, transparent 100%),
			linear-gradient(#000 calc(100% - var(--site-foot-fade)), transparent);
		mask-size:
			var(--tile) var(--tile),
			100% 100%,
			100% 100%;
		mask-repeat: repeat, no-repeat, no-repeat;
		mask-composite: intersect;
	}

	.is-over::after {
		display: block;
	}

	.top {
		display: flex;
		align-items: center;
		justify-content: space-between;
		height: 64px;
		padding: 0 12px 0 28px;
	}

	.home {
		display: flex;
		text-decoration: none;
	}

	.links {
		display: flex;
		height: 44px;
	}
</style>
