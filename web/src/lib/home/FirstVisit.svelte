<!-- The home page at the first visit (specs.md, Window layout; the owner's E1b, 2026-11-18): on the
     graph paper of the whole window, without the band of the site, the brand floating at its top
     left, Report a bug and What's next at its top right; in the middle, the title, then the drop
     zone with the notes of what a build shows around it, and under it that nothing leaves the
     browser; the mark of the brand in a watermark behind; over the graph paper, a fluid under the
     pointer; the foot of the site under the page, at the bottom of its scroll, the paper and the
     fluid running on over its top as the page fades into it. My library would lead here. -->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import Brand from '#lib/brand/Brand.svelte';
	import LogoMark from '#lib/brand/LogoMark.svelte';
	import { t } from '#lib/i18n.ts';
	import { fileDrop } from '#lib/page/file-drop.svelte.ts';
	import SiteFoot from '#lib/site/SiteFoot.svelte';
	import SiteLink from '#lib/site/SiteLink.svelte';
	import { REPORT_BUG_URL } from '#lib/site/site-links.ts';
	import WhatsNext from '#lib/whats-next/WhatsNext.svelte';
	import FirstVisitTitle from './FirstVisitTitle.svelte';
	import GridFluid from './GridFluid.svelte';
	import PlanNotes from './PlanNotes.svelte';

	interface Props {
		/** The drop zone, which the notes are drawn around. */
		zone: Snippet;
		/** What is under the zone: Paste JSON, and the core that can't load. */
		below?: Snippet;
	}

	let { zone, below }: Props = $props();

	/**
	 * Where the files are over the page, which the grid is lit around: from the drag alone, since
	 * the grid is lit only under files, and a drag from the system fires no pointermove.
	 */
	let pointer = $state({ x: '50%', y: '40%' });

	function follow(event: DragEvent): void {
		pointer = { x: `${event.clientX}px`, y: `${event.clientY}px` };
	}
</script>

<!-- One layer for the page and its foot, so that the paper and the fluid of the page lie over the
     shade of the foot (SiteFoot.svelte). -->
<div class="first-visit">
	<main
		class="page"
		class:is-over={fileDrop.isOver}
		style:--x={pointer.x}
		style:--y={pointer.y}
		ondragover={follow}
	>
		<div class="watermark" aria-hidden="true"><LogoMark --logo-mark-side="620px" /></div>
		<GridFluid />
		<div class="top">
			<!-- The name larger, a little further from the mark, on its middle (2l, the mock-up). -->
			<Brand
				--brand-mark-size="26px"
				--brand-size="22px"
				--brand-gap="10px"
				--brand-name-offset="0"
			/>
			<nav class="links">
				<SiteLink href={REPORT_BUG_URL} label={t('site-report-bug')} />
				<WhatsNext />
			</nav>
		</div>
		<div class="middle">
			<FirstVisitTitle />
			<div class="stage">
				{@render zone()}
				<PlanNotes />
			</div>
			{@render below?.()}
			<p class="stays">{t('first-visit-stays')}</p>
		</div>
	</main>
	<SiteFoot />
</div>

<style>
	.first-visit {
		isolation: isolate;
	}

	/* The graph paper of the first visit, its own: a tile of 48 px, twice that of the blocks, so that
	   the fluid runs along its main lines (2l, the owner, 2026-11-18); it runs on over the top of the
	   foot, in the phase of its lines, fading out as the page fades into the shade of the foot, and
	   its fluid with it. */
	.page {
		--tile: 48px;
		--grid-fluid-overhang: var(--site-foot-fade);
		position: relative;
		isolation: isolate;
		display: flex;
		flex-direction: column;
		min-height: 100vh;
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

	/* While files are over the page, the whole grid lights up in the accent, from the pointer. */
	.page::after {
		content: '';
		position: absolute;
		inset: 0;
		z-index: -1;
		display: none;
		pointer-events: none;
		background: var(--accent);
		mask-image:
			var(--texture), radial-gradient(circle 1600px at var(--x) var(--y), #000 0%, transparent 100%);
		mask-size:
			var(--tile) var(--tile),
			100% 100%;
		mask-repeat: repeat, no-repeat;
		mask-composite: intersect;
	}

	.is-over::after {
		display: block;
	}

	/* The mark, large, behind the zone, at 3 % (the owner, 2026-11-18), its P in the text. */
	.watermark {
		position: absolute;
		z-index: -1;
		left: 50%;
		top: 50%;
		transform: translate(-50%, -54%);
		opacity: 3%;
		color: var(--text);
		pointer-events: none;
	}

	.top {
		display: flex;
		align-items: center;
		justify-content: space-between;
		height: 64px;
		padding: 0 12px 0 28px;
	}

	.links {
		display: flex;
		height: 44px;
	}

	.middle {
		flex: 1;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 18px;
		padding: 0 40px 64px;
	}

	/* The zone grows a little with its notes while files are over the page, so that their lines
	   still reach its edges. */
	.stage {
		position: relative;
		transition: transform 0.3s var(--ease-overshoot);
	}

	.is-over .stage {
		transform: scale(1.03);
	}

	@media (prefers-reduced-motion: reduce) {
		.stage {
			transition: none;
		}
	}

	/* On the first screen, where the file is dropped and where it reassures (4 bis, the owner,
	   2026-11-30). */
	.stays {
		margin: -6px 0 0;
		color: var(--weak);
		font-size: 12.5px;
	}
</style>
