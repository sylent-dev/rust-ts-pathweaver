<!-- A page of text (specs.md, Window layout: the pages of text): on the paper of the site, its brand
     leading back to the home page, its text in a column in the middle, on the paper itself, the foot
     under it. Files dropped on it open, as on every page, and the home page shows them: the build,
     or the zone that says why none opens. -->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { carriesFiles } from '#lib/page/file-drop.svelte.ts';
	import PaperPage from '#lib/site/PaperPage.svelte';

	interface Props {
		/** The text of the page, which sets its own width and the gaps above and under it. */
		children: Snippet;
		/** The page of the site it is, when one of the links at its top leads to it. */
		current?: 'faq';
	}

	let { children, current }: Props = $props();

	function showDroppedFiles(event: DragEvent): void {
		if (carriesFiles(event)) {
			void goto(resolve('/'));
		}
	}
</script>

<svelte:window ondrop={showDroppedFiles} />

<PaperPage brand="link-home" {current}>
	<div class="text">
		{@render children()}
	</div>
</PaperPage>

<style>
	.text {
		padding: 0 28px;
	}
</style>
