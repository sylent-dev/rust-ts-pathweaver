<!-- The portrait of the ascendancy of a build, square, the full height of its parent, which marks
     the build in its tab, its row of « +N ▾ » and its header (specs.md, Window layout); the square
     kept empty when the build has no ascendancy, or one the game data don't know or know without
     a portrait, or while they load. Its parent sets
     the filter and the opacity of the portrait (--portrait-filter, none; --portrait-opacity, 1),
     which follow its hover. -->
<script lang="ts">
	import { type NamedAscendancy, portraitOf } from './named-ascendancy.ts';

	interface Props {
		/** The ascendancy of the build, named with the portraits of SMALL_PORTRAIT_SIDE. */
		ascendancy: NamedAscendancy | undefined;
		/** The side of the square drawn, in pixels. */
		sidePixels: number;
	}

	let { ascendancy, sidePixels }: Props = $props();

	const portrait = $derived(portraitOf(ascendancy));
</script>

{#if portrait === undefined}
	<span class="portrait"></span>
{:else}
	<img class="portrait" src={portrait} width={sidePixels} height={sidePixels} alt="" />
{/if}

<style>
	.portrait {
		flex: none;
		display: block;
		height: 100%;
		aspect-ratio: 1;
		object-fit: cover;
		background: var(--shade-deep);
		filter: var(--portrait-filter, none);
		opacity: var(--portrait-opacity, 1);
		transition:
			filter var(--hover-fade),
			opacity var(--hover-fade);
	}
</style>
