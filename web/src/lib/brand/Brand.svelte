<!-- The brand: the mark and the name of Pathweaver, in Archivo (specs.md, The brand), as in the band
     of the site by default, its name 1 pixel below the middle of the mark. Its parent sets how it
     looks (docs/code-quality.md, TypeScript and Svelte): the side of the mark (--brand-mark-side,
     var(--brand-mark-size)), the size of the name (--brand-name-size, var(--brand-size)), the gap
     between them (--brand-name-gap, var(--brand-gap)) and how far the name is below the middle of
     the mark (--brand-name-top, var(--brand-name-offset)). -->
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
		--logo-mark-side: var(--brand-mark-side, var(--brand-mark-size));
		display: inline-flex;
		align-items: center;
		gap: var(--brand-name-gap, var(--brand-gap));
		color: var(--text);
	}

	.name {
		position: relative;
		top: var(--brand-name-top, var(--brand-name-offset));
		font-family: var(--brand-font);
		font-weight: var(--brand-weight);
		font-size: var(--brand-name-size, var(--brand-size));
		line-height: 1.15;
		letter-spacing: var(--brand-spacing);
		white-space: nowrap;
	}
</style>
