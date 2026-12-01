<!-- The foot of the site (specs.md, Window layout; the mock-up, js/site-foot.js, is its reference),
     under the home page and the pages of text, at the bottom of their scroll; none under the page of
     a build. On a shade darker than the page, which the page fades into: its links under four
     headings on blades, then the notice of Grinding Gear Games on one line, and on its right the
     name of the site over « by Sylent »; under them, its own paper of triangles at the 60° of the
     mark, and the mark in a watermark cut by the bottom edge, laid on the lines of the paper
     (foot-mark.ts). -->
<script lang="ts">
	import { resolve } from '$app/paths';
	import LogoMark from '#lib/brand/LogoMark.svelte';
	import { t } from '#lib/i18n.ts';
	import WhatsNext from '#lib/whats-next/WhatsNext.svelte';
	import FootLink from './FootLink.svelte';
	import {
		markOnPaper,
		PAPER_LEFT_PIXELS,
		PAPER_TRIANGLE_PIXELS,
		type MarkPlace
	} from './foot-mark.ts';
	import {
		DISCORD_URL,
		EXILE_MARKET_URL,
		LICENSE_URL,
		REPORT_BUG_URL,
		REPOSITORY_URL,
		SYLENT_URL
	} from './site-links.ts';

	let foot: HTMLElement | undefined = $state();

	/** Where the mark lies, measured with the foot once drawn and again when its size changes. */
	let markPlace: MarkPlace | undefined = $state();

	$effect(() => {
		const element = foot;
		if (element === undefined) {
			return;
		}
		const observer = new ResizeObserver(() => {
			markPlace = markOnPaper({
				widthPixels: element.clientWidth,
				heightPixels: element.clientHeight
			});
		});
		observer.observe(element);
		return () => observer.disconnect();
	});
</script>

<footer
	class="site-foot"
	bind:this={foot}
	style:--paper-triangle="{PAPER_TRIANGLE_PIXELS}px"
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
			<h2 class="heading">{t('foot-help')}</h2>
			<ul>
				<li><FootLink href={REPORT_BUG_URL} label={t('site-report-bug')} /></li>
				<li><FootLink href={DISCORD_URL} label={t('foot-discord')} /></li>
			</ul>
		</div>
		<div class="column">
			<h2 class="heading">{t('foot-legal')}</h2>
			<ul>
				<li><FootLink page={resolve('/legal')} label={t('legal-title')} /></li>
				<li><FootLink href={LICENSE_URL} label={t('foot-license')} /></li>
			</ul>
		</div>
		<div class="column">
			<h2 class="heading">{t('foot-project')}</h2>
			<ul>
				<li><FootLink href={REPOSITORY_URL} label={t('foot-source-code')} /></li>
				<li><WhatsNext place="foot" /></li>
			</ul>
		</div>
		<div class="column">
			<h2 class="heading">{t('foot-other-tools')}</h2>
			<ul>
				<li><FootLink href={EXILE_MARKET_URL} label={t('foot-exile-market')} /></li>
			</ul>
		</div>
	</div>
	<p class="brand">
		<span class="name">{t('app-name')}</span>
		<!-- eslint-disable svelte/no-navigation-without-resolve -- an address outside the website, which resolve() would put under its path -->
		<a
			class="by"
			href={SYLENT_URL}
			target="_blank"
			rel="noopener noreferrer"
			aria-label={t('site-link-new-tab', { label: t('foot-by-sylent') })}>{t('foot-by-sylent')}</a
		>
		<!-- eslint-enable svelte/no-navigation-without-resolve -->
	</p>
	<p class="notice">{t('foot-notice')}</p>
</footer>

<style>
	/* Not a layer of its own (no isolation): its shade, its mark and its paper lie under the page
	   above, which runs its paper and its fluid on over its top (FirstVisit.svelte), in the layers of
	   its parent, which isolates them from the window. */
	.site-foot {
		position: relative;
		overflow: hidden;
		display: grid;
		grid-template-columns: 1fr auto;
		column-gap: 24px;
		padding: 32px 28px 24px;
		color: var(--weak);
		font-size: 13px;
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
	   above fades out. */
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
			var(--paper-triangle) calc(var(--paper-triangle) * 1.7320508),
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

	/* The headings on blades, after Exile Market: white capitals on a blade of the accent at 75 % in
	   the shade, its bottom right corner cut by 10 px; the outline of the same blade behind it,
	   5 px right and down, the accent at 20 %. */
	.heading {
		--cut: 10px;
		--offset: 5px;
		position: relative;
		isolation: isolate;
		display: inline-block;
		margin: 0;
		padding: 7px calc(12px + var(--cut)) 7px 10px;
		color: var(--highlight);
		font-size: 12px;
		font-weight: 800;
		line-height: 1;
		letter-spacing: 0.1em;
		text-transform: uppercase;
	}

	.heading::before,
	.heading::after {
		content: '';
		position: absolute;
		inset: 0;
	}

	.heading::before {
		z-index: -1;
		background: color-mix(in srgb, var(--accent) 75%, var(--site-foot));
		clip-path: polygon(0 0, 100% 0, calc(100% - var(--cut)) 100%, 0 100%);
	}

	.heading::after {
		z-index: -2;
		background: color-mix(in srgb, var(--accent) 20%, transparent);
		transform: translate(var(--offset), var(--offset));
		clip-path: polygon(
			evenodd,
			0 0,
			100% 0,
			calc(100% - var(--cut)) 100%,
			0 100%,
			0 0,
			1px 1px,
			1px calc(100% - 1px),
			calc(100% - var(--cut) - 0.7px) calc(100% - 1px),
			calc(100% - 1.4px) 1px,
			1px 1px
		);
	}

	/* The notice on one line; its last baseline and that of « by Sylent » line up. */
	.notice {
		grid-area: 2 / 1;
		align-self: last baseline;
		margin: 0;
		font-size: 12.5px;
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
		font-size: 12px;
		text-decoration: none;
		transition: color var(--hover-fade);
	}

	.by:is(:hover, :focus-visible) {
		color: var(--text);
	}
</style>
