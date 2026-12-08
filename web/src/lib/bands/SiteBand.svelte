<!-- The band of the site (specs.md, Window layout; 2e2 of the mock-up), at the top of every page
     but the first visit: the brand on the left, then My library, both leading to the library, My
     library in the colour of the text while it is shown; on the right its links in words (the FAQ,
     Report a bug, What's next), the full height of the band, their words turning to the colour of
     the text of the band on hover. On the graph paper of the blocks, without a shadow. -->
<script lang="ts">
	import { resolve } from '$app/paths';
	import Brand from '#lib/brand/Brand.svelte';
	import { t } from '#lib/i18n.ts';
	import { openBuilds } from '#lib/page/open-builds.svelte.ts';
	import { REPORT_BUG_URL } from '#lib/site/site-links.ts';
	import SiteLink from '#lib/site/SiteLink.svelte';
	import WhatsNext from '#lib/whats-next/WhatsNext.svelte';

	/** The library is the home page with no build shown. */
	const showLibrary = (): void => {
		openBuilds.showNone();
	};
</script>

<header class="band graph-paper">
	<a class="home" href={resolve('/')} onclick={showLibrary}><Brand /></a>
	<nav class="links" aria-label={t('site-band')}>
		<SiteLink
			pageHref={resolve('/')}
			isCurrent={openBuilds.current === undefined}
			onclick={showLibrary}
			label={t('site-my-library')}
		/>
		<div class="other-links">
			<SiteLink pageHref={resolve('/faq')} label={t('site-faq')} />
			<SiteLink href={REPORT_BUG_URL} label={t('site-report-bug')} />
			<WhatsNext />
		</div>
	</nav>
</header>

<style>
	/* 44 pixels, over the band of the open builds and what is under it. */
	.band {
		--site-link-hover: var(--on-top-band);
		position: relative;
		z-index: 7;
		display: flex;
		align-items: center;
		height: 44px;
		padding-left: 14px;
		background: var(--top-band-image), var(--site-band);
		color: var(--on-top-band);
	}

	/* The brand the full height of the band, 12 pixels before the words of My library begin their
	   own margin (the mock-up). */
	.home {
		display: flex;
		align-items: center;
		height: 100%;
		padding-right: 12px;
		text-decoration: none;
	}

	/* My library after the brand, the other links at the right end of the band. */
	.links {
		display: flex;
		flex: 1;
		height: 100%;
	}

	.other-links {
		display: flex;
		height: 100%;
		margin-left: auto;
	}
</style>
