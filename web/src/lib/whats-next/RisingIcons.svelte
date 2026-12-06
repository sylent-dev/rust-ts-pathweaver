<!-- The icons of notable passives rising behind the cards of What's next (specs.md, Window layout:
     the band of the site; js/next-box.js and css/next-box.css of the mock-up, V9): fourteen icons
     of the tree in colour, of three sizes, rising without end from under the panel, each at its
     own moment, at 30 % at most (the owner, on a slider). Which and where in rising-icons.ts; the
     sheet of the icons in colour loaded once for the page with those of the tree
     (sheet-images.ts). None when the system asks for less motion, nor until the sheet has
     loaded, nor when it couldn't: the box reads as well without them. -->
<script lang="ts">
	import type { TreeOfTheGame } from '#lib/game-data/game-data.ts';
	import { asksForLessMotion } from '#lib/page/less-motion.svelte.ts';
	import { loadedImage } from '#lib/tree/sheet-images.ts';
	import {
		backgroundOfIcon,
		type ImageSize,
		RISE_MILLISECONDS,
		risingIcons
	} from './rising-icons.ts';

	interface Props {
		/** The passive tree of the game data. */
		tree: TreeOfTheGame;
	}

	let { tree }: Props = $props();

	const icons = $derived(risingIcons(tree));

	/** The sheet of the icons in colour, none until it has loaded. */
	let sheet = $state<{ address: string; size: ImageSize }>();

	$effect(() => {
		if (asksForLessMotion.current) {
			return;
		}
		const address = tree.sheetAddresses.icons;
		let isStillShown = true;
		loadedImage(address).then(
			(image) => {
				if (isStillShown) {
					sheet = { address, size: { width: image.naturalWidth, height: image.naturalHeight } };
				}
			},
			(error: unknown) => {
				console.error('whats-next: the sheet of the icons could not load', error);
			}
		);
		return () => {
			isStillShown = false;
		};
	});
</script>

{#if sheet !== undefined && !asksForLessMotion.current}
	<div class="rising" aria-hidden="true">
		{#each icons as rising, index (index)}
			{@const background = backgroundOfIcon(rising.icon, rising.sizePixels, sheet.size)}
			<span
				class="icon"
				style:left="{rising.leftPercent}%"
				style:width="{rising.sizePixels}px"
				style:height="{rising.sizePixels}px"
				style:animation-duration="{RISE_MILLISECONDS}ms"
				style:animation-delay="{rising.delayMilliseconds}ms"
				style:background-image={`url("${sheet.address}")`}
				style:background-position={background.position}
				style:background-size={background.size}
			></span>
		{/each}
	</div>
{/if}

<style>
	/* Over the whole panel, behind its cards, which come after it. */
	.rising {
		position: absolute;
		inset: 0;
		pointer-events: none;
	}

	/* Each from under the panel, across it in its time (rising-icons.ts), fading in and out. */
	.icon {
		position: absolute;
		bottom: -30px;
		border-radius: 50%;
		background-repeat: no-repeat;
		opacity: 0;
		animation: rise linear infinite;
	}

	@keyframes rise {
		0% {
			opacity: 0;
			transform: translateY(0);
		}

		15% {
			opacity: 0.3;
		}

		100% {
			opacity: 0;
			transform: translateY(-480px);
		}
	}
</style>
