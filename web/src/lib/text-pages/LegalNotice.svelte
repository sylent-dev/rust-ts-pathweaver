<!-- The legal notice (specs.md, Window layout: the legal notice; the owner, 2026-12-01: the same
     format as that of Exile Market, its spacing included): its title in capitals, centred, 64 pixels
     over and under it, growing with the width of the window; its four parts in a column of 42.5 em,
     its text at 16 pixels; its links in the blue, at the weight of the text, in a new tab; the way
     back to the home page under them. -->
<script lang="ts">
	import { t, tAround } from '#lib/i18n.ts';
	import {
		CLOUDFLARE_PRIVACY_URL,
		ISSUES_URL,
		PATH_OF_BUILDING_LICENSE_URL,
		REPOE_LICENSE_URL
	} from '#lib/site/site-links.ts';
	import BackHome from './BackHome.svelte';

	/** A line of a part: its message, and the link its `{ $link }` is, if any. */
	interface LegalLine {
		text: string;
		link?: { label: string; href: string };
	}

	/** The parts of the notice, by the messages of their headings and their lines. */
	const PARTS: { heading: string; lines: LegalLine[] }[] = [
		{
			heading: 'legal-publisher',
			lines: [
				{ text: 'legal-publisher-who' },
				{ text: 'legal-publisher-identity' },
				{
					text: 'legal-publisher-contact',
					link: { label: 'legal-publisher-contact-link', href: ISSUES_URL }
				}
			]
		},
		{
			heading: 'legal-host',
			lines: [
				{ text: 'legal-host-name' },
				{ text: 'legal-host-address' },
				{ text: 'legal-host-phone' }
			]
		},
		{
			heading: 'legal-data',
			lines: [
				{ text: 'legal-data-kept' },
				{
					text: 'legal-data-host',
					link: { label: 'legal-data-host-link', href: CLOUDFLARE_PRIVACY_URL }
				}
			]
		},
		{
			heading: 'legal-credits',
			lines: [
				{ text: 'legal-credits-fonts' },
				{ text: 'legal-credits-tree' },
				{
					text: 'legal-credits-repoe',
					link: { label: 'legal-credits-mit', href: REPOE_LICENSE_URL }
				},
				{
					text: 'legal-credits-path-of-building',
					link: { label: 'legal-credits-mit', href: PATH_OF_BUILDING_LICENSE_URL }
				},
				{ text: 'legal-credits-game' }
			]
		}
	];
</script>

<article class="legal-notice">
	<h1>{t('legal-title')}</h1>
	<div class="parts">
		{#each PARTS as part (part.heading)}
			<section>
				<h2>{t(part.heading)}</h2>
				{#each part.lines as line (line.text)}
					{#if line.link === undefined}
						<p>{t(line.text)}</p>
					{:else}
						{@const around = tAround(line.text, 'link')}
						{@const label = t(line.link.label)}
						<!-- eslint-disable svelte/no-navigation-without-resolve -- an address outside the website, which resolve() would put under its path -->
						<p>
							{around.before}<a
								href={line.link.href}
								target="_blank"
								rel="noopener noreferrer"
								aria-label={t('site-link-new-tab', { label })}>{label}</a
							>{around.after}
						</p>
						<!-- eslint-enable svelte/no-navigation-without-resolve -->
					{/if}
				{/each}
			</section>
		{/each}
		<p class="back"><BackHome /></p>
	</div>
</article>

<style>
	.legal-notice {
		padding-bottom: 80px;
		color: var(--text);
		font-size: 16px;
		line-height: 1.55;
	}

	/* From 26 to 38 pixels, 2.6 % of the width of the window. */
	h1 {
		margin: 0;
		padding-block: 64px;
		font-family: var(--font-text);
		font-weight: 800;
		font-size: clamp(26px, 2.6cqi, 38px);
		line-height: 1.15;
		letter-spacing: -0.045em;
		text-align: center;
		text-transform: uppercase;
		text-wrap: balance;
	}

	.parts {
		max-width: 42.5em;
		margin-inline: auto;
	}

	section + section {
		margin-top: 32px;
	}

	h2 {
		margin: 0 0 8px;
		font-family: var(--font-text);
		font-size: 19px;
		font-weight: 700;
		line-height: 1.15;
		letter-spacing: 0;
	}

	p {
		margin: 0;
	}

	p + p {
		margin-top: 4px;
	}

	a {
		color: var(--accent);
		text-decoration: none;
		transition: color var(--hover-fade);
	}

	a:is(:hover, :focus-visible) {
		color: var(--text);
	}

	.back {
		margin-top: 32px;
	}
</style>
