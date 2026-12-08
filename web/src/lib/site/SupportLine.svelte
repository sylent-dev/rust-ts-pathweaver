<!-- The line above the pages of the site (specs.md, The donations): 36 pixels in the deep shade of
     the bands, a line of 1 pixel under it, « Pathweaver is free. » in the weak grey, then the link to
     the page of the author on Ko-fi in the accent, bold, its weight telling it from the grey near it
     in luminance, the colour of the text on hover. A plain link, in a new tab: nothing of Ko-fi loads
     before the click. -->
<script lang="ts">
	import { t } from '#lib/i18n.ts';
	import { outsideLink } from './outside-link.ts';
	import { KO_FI_URL } from './site-links.ts';
</script>

<aside class="support-line" aria-label={t('support-line')}>
	<span>{t('support-line-free')}</span>
	<a class="link" {...outsideLink(KO_FI_URL, t('support-line-link'))}>{t('support-line-link')}</a>
</aside>

<style>
	.support-line {
		flex: none;
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 6px;
		height: 36px;
		border-bottom: 1px solid color-mix(in srgb, var(--text) 8%, transparent);
		background: var(--shade-deep);
		color: var(--weak);
		font-size: var(--size-body);
	}

	.link {
		color: var(--accent);
		font-weight: 700;
		text-decoration: none;
		transition: color var(--hover-fade);
	}

	.link:hover {
		color: var(--text);
	}
</style>
