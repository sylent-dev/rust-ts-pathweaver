<!-- The FAQ, at /faq (specs.md, Window layout: the pages of text), a page of text, the link « FAQ »
     at its top the current one. -->
<script lang="ts">
	import { t } from '#lib/i18n.ts';
	import Faq from '#lib/text-pages/Faq.svelte';
	import TextPage from '#lib/text-pages/TextPage.svelte';
</script>

<svelte:head>
	<title>{t('faq-page-title')}</title>
</svelte:head>

<TextPage current="faq">
	<Faq />
</TextPage>
