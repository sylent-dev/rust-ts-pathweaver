<!-- What names an open build in the band of the open builds, its tab and its row of « +N ▾ »
     (specs.md, Window layout): its portrait square, the full height of its parent, and its name
     over the name of its ascendancy, smaller and weaker, each cut to fit. An ascendancy the game
     data don't know is its id, as the file writes it; a build without one has its square empty and
     its name alone. Its parent sets how it looks (docs/code-quality.md, TypeScript and Svelte):
     the gap (--label-gap, 8px), and those of its portrait (BuildPortrait): its filter and its
     opacity (--portrait-filter, none; --portrait-opacity, 1). -->
<script lang="ts">
	import type { ShownBuild } from '#lib/core.ts';
	import BuildName from '#lib/build/BuildName.svelte';
	import { plainName } from '#lib/build/build-name.ts';
	import BuildPortrait from '#lib/build/BuildPortrait.svelte';
	import { pageAscendancy, SMALL_PORTRAIT_SIDE } from '#lib/build/named-ascendancy.ts';
	import { pageGameData } from '#lib/page/game-data.svelte.ts';

	interface Props {
		build: ShownBuild;
	}

	let { build }: Props = $props();

	// The game data of the page: without them, the ascendancy is named by its id.
	pageGameData.startLoad();

	const ascendancy = $derived(pageAscendancy(build.ascendancy, SMALL_PORTRAIT_SIDE));
	const ascendancyName = $derived(ascendancy?.kind === 'known' ? ascendancy.name : ascendancy?.id);
</script>

<span class="label" title={[plainName(build.name), ascendancyName].filter(Boolean).join('\n')}>
	<BuildPortrait {ascendancy} sidePixels={44} />
	<span class="text">
		<span class="name"><BuildName name={build.name} /></span>
		{#if ascendancyName !== undefined}
			<span class="ascendancy">{ascendancyName}</span>
		{/if}
	</span>
</span>

<style>
	.label {
		display: flex;
		align-items: center;
		gap: var(--label-gap, 8px);
		min-width: 0;
		height: 100%;
	}

	.text {
		flex: 1;
		min-width: 0;
		display: flex;
		flex-direction: column;
		justify-content: center;
		gap: 1px;
		text-align: left;
	}

	.text > span {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
		line-height: 1.2;
	}

	.name {
		font-size: var(--size-note);
	}

	.ascendancy {
		font-size: var(--size-fine);
		opacity: 0.7;
	}
</style>
