<!-- The brand: the mark and the name of Pathweaver, in Archivo (specs.md, The brand), as in the band
     of the site by default, its name 1 pixel below the middle of the mark. Its parent sets how it
     looks (docs/code-quality.md, TypeScript and Svelte) by setting again the tokens of the brand,
     their defaults those of the band in tokens.css: the side of the mark (--brand-mark-size), the
     size of the name (--brand-size), the gap between them (--brand-gap) and how far the name is
     below the middle of the mark (--brand-name-offset). -->
<script lang="ts">
	import { t } from '#lib/i18n.ts';
	import LogoMark from './LogoMark.svelte';
</script>

<span class="brand">
	<LogoMark />
	<span class="name">{t('app-name')}</span>
</span>

<style>
	.brand {
		display: inline-flex;
		align-items: center;
		gap: var(--brand-gap);
		color: var(--text);
	}

	.name {
		position: relative;
		top: var(--brand-name-offset);
		font-family: var(--brand-font);
		font-weight: var(--brand-weight);
		font-size: var(--brand-size);
		line-height: 1.15;
		letter-spacing: var(--brand-spacing);
		white-space: nowrap;
	}
</style>
