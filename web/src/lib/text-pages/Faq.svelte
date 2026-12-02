<!-- The FAQ (specs.md, Window layout: the FAQ; the mock-up is its reference), in a column of 600
     pixels, its text at 14 pixels: its title, « Questions », the way to ask on Discord under it; its
     questions folded, the one of the anchor in the address open, the others closed, the folders of
     the game in the answer that needs them; the way back to the home page under them. Its answers
     are static: nothing is sent anywhere. -->
<script lang="ts">
	import { page } from '$app/state';
	import { t, tAround } from '#lib/i18n.ts';
	import { outsideLink } from '#lib/site/outside-link.ts';
	import { DISCORD_URL } from '#lib/site/site-links.ts';
	import BackHome from './BackHome.svelte';
	import FaqQuestion from './FaqQuestion.svelte';
	import GameFolders from './GameFolders.svelte';

	/**
	 * The question the address names as the page opens (/faq#where-build-file), if any: as written,
	 * the anchors in ASCII, never decoded, which would throw on a broken address (/faq#%E0).
	 */
	const anchor = page.url.hash.slice(1);

	/** A question by its anchor and its words, open as the page opens when the address names it. */
	function question(
		id: string,
		words: string
	): { id: string; question: string; isOpenFirst: boolean } {
		return { id, question: words, isOpenFirst: id === anchor };
	}

	const lead = tAround('faq-lead', 'link');
	const leadLink = t('faq-lead-link');
</script>

<article class="faq">
	<h1>{t('faq-title')}</h1>
	<p class="lead">
		{lead.before}<a {...outsideLink(DISCORD_URL, leadLink)}>{leadLink}</a>{lead.after}
	</p>
	<div class="questions">
		<FaqQuestion {...question('where-build-file', t('faq-where-build-file'))}>
			<p>{t('faq-where-build-file-what')}</p>
			<p>{t('faq-where-build-file-sites')}</p>
		</FaqQuestion>
		<FaqQuestion {...question('build-in-game', t('faq-build-in-game'))}>
			<p>{t('faq-build-in-game-folder')}</p>
			<GameFolders />
			<p>{t('faq-build-in-game-watched')}</p>
		</FaqQuestion>
		<FaqQuestion {...question('sent-anywhere', t('faq-sent-anywhere'))}>
			<!-- The two sentences each on its line (the owner, 2026-12-01: easier to read). -->
			<p>{t('faq-sent-anywhere-no')}<br />{t('faq-sent-anywhere-nothing')}</p>
		</FaqQuestion>
	</div>
	<p class="back"><BackHome /></p>
</article>

<style>
	.faq {
		max-width: 600px;
		margin: 0 auto;
		padding: 48px 0 72px;
		font-size: 14px;
		line-height: 1.6;
	}

	h1 {
		margin: 0;
		color: var(--text);
		font-family: var(--brand-font);
		font-size: 28px;
		font-weight: 800;
		line-height: 1.1;
		letter-spacing: -0.06em;
	}

	.lead {
		margin: 5px 0 0;
		color: var(--weak);
	}

	.lead a {
		color: var(--accent);
		font-weight: 600;
		text-decoration: none;
		transition: color var(--hover-fade);
	}

	.lead a:is(:hover, :focus-visible) {
		color: var(--text);
	}

	.questions {
		display: flex;
		flex-direction: column;
		gap: 2px;
		margin-top: 28px;
	}

	.back {
		margin: 32px 0 0;
	}
</style>
