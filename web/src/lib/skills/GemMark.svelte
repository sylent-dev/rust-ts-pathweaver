<!-- The mark of a gem (specs.md, Skills; js/gem-marks.js of the mock-up): its icon of the game,
     16 pixels (--gem-icon-size), a skill's a square with rounded corners, a support's a disc, as the
     game draws them (11bis-a). A gem without an icon, a shape (2g3): a hexagon for a skill, its top
     facet lighter, a square on its tip for a support, in the colours of gem-colours.ts, cut down the
     middle for a gem shared between two attributes, the lighter facet over both halves; 10 pixels
     (--gem-mark-size), under which its shape is lost. A gem the game data don't know gets the yellow
     sticky note « ? » in its place (2j3b), whose line says the warning in words; a gem not looked up
     yet, its place left empty. Drawn only: the name beside it says the gem.
     Its custom properties, which its place sets:
     - --gem-mark-top: how far down it sits against the letters beside it, -1px (1 pixel above the
       middle of the lowercase letters, on that of words that start with capitals);
     - --gem-mark-margin: its margin, 0 6px 0 0;
     - --unknown-mark-size: the side of the sticky note, 12px (a pixel out of the box of the mark on
       each side, so that its line doesn't move);
     - --unknown-mark-margin: its margin, 0 -1px;
     - --unknown-mark-top: how far down it sits, 0.5px;
     - --unknown-mark-font-size: the size of its « ? », 9px. -->
<script lang="ts">
	import type { Gem } from '#lib/game-data/format.ts';
	import { gemColours, gemShape, hasRoundIcon } from './gem-colours.ts';
	import { knownGem, type LookedUpGem } from './looked-up-gem.ts';

	interface Props {
		/** The gem as the game data say it, or that they don't know it, or nothing yet. */
		gem: LookedUpGem<Pick<Gem, 'kind' | 'attributes'>>;
		/** The address of its icon, none without game data or when they give none. */
		icon: string | undefined;
	}

	let { gem, icon }: Props = $props();

	/** The points of each shape whole, and of its halves, left and right, in a box of 16. */
	const SHAPES = {
		hexagon: {
			whole: '8,0.5 14.5,4.25 14.5,11.75 8,15.5 1.5,11.75 1.5,4.25',
			halves: ['8,0.5 1.5,4.25 1.5,11.75 8,15.5', '8,0.5 14.5,4.25 14.5,11.75 8,15.5']
		},
		'square-on-its-tip': {
			whole: '8,2 14,8 8,14 2,8',
			halves: ['8,2 2,8 8,14', '8,2 14,8 8,14']
		}
	} as const;
	/** The top facet of a hexagon, lighter. */
	const FACET = '8,0.5 14.5,4.25 8,8 1.5,4.25';

	const known = $derived(knownGem(gem));
	const shape = $derived(known && gemShape(known));
	const colours = $derived(known && gemColours(known));
</script>

{#if gem === 'unknown'}
	<span class="unknown-mark" aria-hidden="true">?</span>
{:else if known !== undefined && icon !== undefined}
	<img class={['gem-icon', hasRoundIcon(known.kind) && 'is-round']} src={icon} alt="" />
{:else if shape === undefined || colours === undefined}
	<span class="gem-mark" aria-hidden="true"></span>
{:else}
	<svg class="gem-mark" viewBox="0 0 16 16" aria-hidden="true" data-shape={shape}>
		{#if colours.length === 2}
			{#each SHAPES[shape].halves as points, index (points)}
				<polygon {points} style:fill="var(--gem-{colours[index]})" />
			{/each}
		{:else}
			<polygon points={SHAPES[shape].whole} style:fill="var(--gem-{colours[0]})" />
		{/if}
		{#if shape === 'hexagon'}
			<!-- The one colour written out: the same light over every colour and background. -->
			<polygon class="facet" points={FACET} />
		{/if}
	</svg>
{/if}

<style>
	.gem-mark {
		display: inline-block;
		flex: none;
		position: relative;
		top: var(--gem-mark-top, -1px);
		width: var(--gem-mark-size);
		height: var(--gem-mark-size);
		margin: var(--gem-mark-margin, 0 6px 0 0);
		vertical-align: middle;
	}

	.gem-icon {
		display: inline-block;
		flex: none;
		position: relative;
		top: var(--gem-mark-top, -1px);
		width: var(--gem-icon-size);
		height: var(--gem-icon-size);
		margin: var(--gem-mark-margin, 0 6px 0 0);
		vertical-align: middle;
		border-radius: 3px;
	}

	.gem-icon.is-round {
		border-radius: 50%;
	}

	.facet {
		fill: #fff;
		fill-opacity: 0.35;
	}

	.unknown-mark {
		flex: none;
		display: inline-grid;
		place-items: center;
		width: var(--unknown-mark-size, 12px);
		height: var(--unknown-mark-size, 12px);
		margin: var(--unknown-mark-margin, 0 -1px);
		background: var(--unknown-note);
		color: var(--unknown-ink);
		font-size: var(--unknown-mark-font-size, 9px);
		font-weight: 800;
		line-height: 1;
		transform: translateY(var(--unknown-mark-top, 0.5px)) rotate(var(--note-tilt));
		box-shadow: 1px 1px 2px var(--shadow-colour);
	}
</style>
