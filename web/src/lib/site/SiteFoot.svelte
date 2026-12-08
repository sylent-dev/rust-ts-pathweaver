<!-- The foot of the site (specs.md, Window layout; the mock-up, js/site-foot.js, is its reference),
     under the first visit and the pages of text, at the bottom of the window when the page is short,
     of its scroll when it is long (PaperPage.svelte); none under the page of a build nor the
     library, which take the status bar (StatusBar.svelte). On a shade darker than the page, which
     the page fades into: its links under four
     headings on blades, then the notice of Grinding Gear Games on one line, and on its right the
     name of the site over « by Sylent »; under them, its own paper of triangles at the 60° of the
     mark, and the mark in a watermark cut by the bottom edge, laid on the lines of the paper
     (foot-mark.ts). -->
<script lang="ts">
	import { resolve } from '$app/paths';
	import LogoMark from '#lib/brand/LogoMark.svelte';
	import { t } from '#lib/i18n.ts';
	import WhatsNext from '#lib/whats-next/WhatsNext.svelte';
	import FootHeading from './FootHeading.svelte';
	import FootLink from './FootLink.svelte';
	import { outsideLink } from './outside-link.ts';
	import {
		markPlaceOnPaper,
		PAPER_LEFT_PIXELS,
		PAPER_ROW_PIXELS,
		PAPER_TRIANGLE_PIXELS
	} from './foot-mark.ts';
	import {
		DISCORD_URL,
		EXILE_MARKET_URL,
		LICENSE_URL,
		REPORT_BUG_URL,
		REPOSITORY_URL,
		SYLENT_URL
	} from './site-links.ts';

	/** The size of the foot, measured once drawn and again when it changes. */
	let footWidth = $state(0);
	let footHeight = $state(0);

	/** Where the mark lies, none until the foot is measured. */
	const markPlace = $derived(
		footWidth === 0
			? undefined
			: markPlaceOnPaper({ widthPixels: footWidth, heightPixels: footHeight })
	);
</script>

<footer
	class="site-foot"
	bind:clientWidth={footWidth}
	bind:clientHeight={footHeight}
	style:--paper-triangle="{PAPER_TRIANGLE_PIXELS}px"
	style:--paper-row="{PAPER_ROW_PIXELS}px"
	style:--paper-left="{PAPER_LEFT_PIXELS}px"
>
	{#if markPlace !== undefined}
		<div
			class="mark"
			aria-hidden="true"
			style:left="{markPlace.leftPixels}px"
			style:top="{markPlace.topPixels}px"
		>
			<LogoMark --logo-mark-side="{markPlace.sidePixels}px" --logo-mark-frame="currentColor" />
		</div>
	{/if}
	<div class="columns">
		<div class="column">
			<FootHeading label={t('foot-help')} />
			<ul>
				<li><FootLink pageHref={resolve('/faq')} label={t('site-faq')} /></li>
				<li><FootLink href={REPORT_BUG_URL} label={t('site-report-bug')} /></li>
				<li><FootLink href={DISCORD_URL} label={t('foot-discord')} /></li>
			</ul>
		</div>
		<div class="column">
			<FootHeading label={t('foot-legal')} />
			<ul>
				<li><FootLink pageHref={resolve('/legal')} label={t('legal-title')} /></li>
				<li><FootLink href={LICENSE_URL} label={t('foot-license')} /></li>
			</ul>
		</div>
		<div class="column">
			<FootHeading label={t('foot-project')} />
			<ul>
				<li><FootLink href={REPOSITORY_URL} label={t('foot-source-code')} /></li>
				<li><WhatsNext link="foot-link" /></li>
			</ul>
		</div>
		<div class="column">
			<FootHeading label={t('foot-other-tools')} />
			<ul>
				<li><FootLink href={EXILE_MARKET_URL} label={t('foot-exile-market')} /></li>
			</ul>
		</div>
	</div>
	<p class="brand">
		<span class="name">{t('app-name')}</span>
		<a class="by" {...outsideLink(SYLENT_URL, t('foot-by-sylent'))}>{t('foot-by-sylent')}</a>
	</p>
	<p class="notice">{t('foot-notice')}</p>
</footer>

<style>
	/* Not a layer of its own: its shade, its mark and its paper lie under the page above, which runs
	   its paper and its fluid on over its top (PaperPage.svelte), in the layers of its parent, which
	   isolates them from the window. No isolation, z-index, opacity, transform, filter nor
	   container-type here (the mock-up's foot is a container): each would make it a layer of its
	   own, its shade over the paper of the page. */
	.site-foot {
		position: relative;
		overflow: hidden;
		display: grid;
		grid-template-columns: 1fr auto;
		column-gap: 24px;
		padding: 32px 28px 24px;
		color: var(--weak);
		font-size: var(--size-body);
	}

	/* The shade, which the page fades into over --site-foot-fade, eased at both ends so that the
	   fade reads diffuse (the owner, 2026-11-30: no sharp edge). */
	.site-foot::after {
		content: '';
		position: absolute;
		inset: 0;
		z-index: -4;
		background: linear-gradient(
			var(--page),
			color-mix(in srgb, var(--site-foot) 10%, var(--page)) calc(var(--site-foot-fade) * 0.25),
			color-mix(in srgb, var(--site-foot) 50%, var(--page)) calc(var(--site-foot-fade) * 0.5),
			color-mix(in srgb, var(--site-foot) 90%, var(--page)) calc(var(--site-foot-fade) * 0.75),
			var(--site-foot) var(--site-foot-fade)
		);
	}

	/* Its paper: triangles at the 60° of the mark, a row of them starting on the top edge so that
	   none is cut there, at 4 %, coming in from nothing over the fade, where the paper of the page
	   above fades out. Its tile, two rows, and the first crossing come from foot-mark.ts, which lays
	   the mark on its lines. */
	.site-foot::before {
		content: '';
		position: absolute;
		inset: 0;
		z-index: -2;
		pointer-events: none;
		background: var(--texture-colour);
		opacity: 4%;
		mask-image:
			url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 69.282' preserveAspectRatio='none'%3E%3Cpath d='M0 0H40M0 34.641H40M0 69.282H40M0 0L40 69.282M40 0L0 69.282' fill='none' stroke='black' vector-effect='non-scaling-stroke'/%3E%3C/svg%3E"),
			linear-gradient(transparent, #000 var(--site-foot-fade));
		mask-size:
			var(--paper-triangle) calc(var(--paper-row) * 2),
			100% 100%;
		mask-repeat: repeat, no-repeat;
		mask-position:
			var(--paper-left) 0,
			0 0;
		mask-composite: intersect;
	}

	/* The mark in a watermark, under the paper, in the accent at 11 % in the shade, both its rings. */
	.mark {
		position: absolute;
		z-index: -3;
		pointer-events: none;
		color: color-mix(in srgb, var(--accent) 11%, var(--site-foot));
	}

	/* Two rows on the left, the four columns then the notice; on the right, the name over « by
	   Sylent », across both rows, « by Sylent » on the line of the notice, so that the name adds no
	   height. The gaps between the columns follow the width of the window. */
	.columns {
		grid-area: 1 / 1;
		display: grid;
		grid-template-columns: repeat(4, max-content);
		/* 5.5 % of the width of the row, the window less the sides of the foot (the mock-up). */
		column-gap: clamp(40px, (100cqi - 56px) * 0.055, 80px);
		margin-bottom: 32px;
	}

	ul {
		display: grid;
		gap: 7px;
		margin: 14px 0 0;
		padding: 0;
		list-style: none;
	}

	li {
		display: grid;
		justify-items: start;
	}

	/* The notice on one line; its last baseline and that of « by Sylent » line up. */
	.notice {
		grid-area: 2 / 1;
		align-self: last baseline;
		margin: 0;
		font-size: var(--size-note-up);
		line-height: 1.5;
		white-space: nowrap;
	}

	.brand {
		grid-area: 1 / 2 / 3;
		align-self: last baseline;
		display: flex;
		flex-direction: column;
		align-items: flex-end;
		gap: 4px;
		margin: 0;
	}

	.name {
		color: var(--text);
		font-family: var(--brand-font);
		font-weight: var(--brand-weight);
		font-size: 18px;
		line-height: 1.15;
		letter-spacing: var(--brand-spacing);
		white-space: nowrap;
	}

	.by {
		color: var(--weak);
		font-size: var(--size-note);
		text-decoration: none;
		transition: color var(--hover-fade);
	}

	.by:is(:hover, :focus-visible) {
		color: var(--text);
	}
</style>
