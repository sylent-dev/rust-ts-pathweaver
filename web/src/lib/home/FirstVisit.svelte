<!-- The home page at the first visit (specs.md, Window layout; the owner's E1b, 2026-11-18), a page
     on the paper of the site, its brand the name of the page: in the middle, the title, then the drop
     zone with the notes of what a build shows around it, Paste JSON and Open a sample build under
     it; the mark of the brand in a watermark behind. My library would lead here. -->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import LogoMark from '#lib/brand/LogoMark.svelte';
	import { fileDrop } from '#lib/page/file-drop.svelte.ts';
	import PaperPage from '#lib/site/PaperPage.svelte';
	import FirstVisitTitle from './FirstVisitTitle.svelte';
	import PlanNotes from './PlanNotes.svelte';

	interface Props {
		/** The drop zone, which the notes are drawn around. */
		zone: Snippet;
		/** What is under the zone: Paste JSON, Open a sample build, and the core that can't load. */
		below?: Snippet;
	}

	let { zone, below }: Props = $props();
</script>

<PaperPage brand="home-name">
	<div class="watermark" aria-hidden="true"><LogoMark --logo-mark-side="620px" /></div>
	<div class="middle">
		<FirstVisitTitle />
		<div class="stage" class:is-over={fileDrop.isOver}>
			{@render zone()}
			<PlanNotes />
		</div>
		{@render below?.()}
	</div>
</PaperPage>

<style>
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

	.stage.is-over {
		transform: scale(1.03);
	}

	@media (prefers-reduced-motion: reduce) {
		.stage {
			transition: none;
		}
	}
</style>
