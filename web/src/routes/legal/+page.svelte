<!-- The legal notice, at /legal (specs.md, Window layout: the pages of text), a page of text. -->
<script lang="ts">
	import { t } from '#lib/i18n.ts';
	import LegalNotice from '#lib/text-pages/LegalNotice.svelte';
	import TextPage from '#lib/text-pages/TextPage.svelte';
</script>

<svelte:head>
	<title>{t('legal-page-title')}</title>
</svelte:head>

<TextPage>
	<LegalNotice />
</TextPage>
