<!-- The FAQ (specs.md, Window layout: the FAQ; the mock-up is its reference), in a column of 600
     pixels, its text at 14 pixels: its title, « Questions », the way to ask on Discord under it; its
     questions folded, the one of the anchor in the address open, the others closed, the folders of
     the game in the answer that needs them; the way back to the home page under them. Its answers
     are static: nothing is sent anywhere. -->
<script lang="ts">
	import { FOLDERS_QUESTION_ID } from '#lib/game-folders/game-folders.ts';
	import { t, tAround } from '#lib/i18n.ts';
	import { outsideLink } from '#lib/site/outside-link.ts';
	import { DISCORD_URL } from '#lib/site/site-links.ts';
	import BackHome from './BackHome.svelte';
	import FaqQuestion from './FaqQuestion.svelte';
	import GameFolders from './GameFolders.svelte';

	const lead = tAround('faq-lead', 'link');
	const leadLink = t('faq-lead-link');
</script>

<article class="faq">
	<h1>{t('faq-title')}</h1>
	<p class="lead">
		{lead.before}<a {...outsideLink(DISCORD_URL, leadLink)}>{leadLink}</a>{lead.after}
	</p>
	<div class="questions">
		<FaqQuestion id="where-build-file" words={t('faq-where-build-file')}>
			<p>{t('faq-where-build-file-what')}</p>
			<p>{t('faq-where-build-file-sites')}</p>
		</FaqQuestion>
		<FaqQuestion id={FOLDERS_QUESTION_ID} words={t('faq-build-in-game')}>
			<p>{t('faq-build-in-game-folder')}</p>
			<GameFolders />
			<p>{t('game-folder-watched')}</p>
		</FaqQuestion>
		<FaqQuestion id="sent-anywhere" words={t('faq-sent-anywhere')}>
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
		font-size: var(--size-text);
		line-height: 1.6;
	}

	h1 {
		margin: 0;
		color: var(--text);
		font-family: var(--brand-font);
		font-size: var(--size-page-title);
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
