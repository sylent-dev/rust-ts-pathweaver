<!-- The legend of the passive tree (specs.md, Window layout, the tree; js/tree-controls.js of the
     mock-up, treeLegend): always at the top, in the middle, without a button, a line of small
     words in the weak grey over a short gradient of the dark shade, clear downward: the three
     colours of the links, which can't be guessed, and the ring of what is new at the level, which
     a snapshot goes without; what isn't taken goes without saying. It leaves the pointer to the
     tree under it. -->
<script lang="ts">
	import { t } from '#lib/i18n.ts';

	interface Props {
		/** The level shown. */
		level: number;
		/** Whether the build is a snapshot, which has nothing new at any level. */
		isSnapshot: boolean;
	}

	let { level, isSnapshot }: Props = $props();
</script>

<div class="legend-shade">
	<p class="legend">
		<span><span class="line" aria-hidden="true"></span>{t('tree-legend-shared')}</span>
		<span><span class="line first-set" aria-hidden="true"></span>{t('tree-legend-first-set')}</span>
		<span>
			<span class="line second-set" aria-hidden="true"></span>{t('tree-legend-second-set')}
		</span>
		{#if !isSnapshot}
			<span><span class="new" aria-hidden="true"></span>{t('tree-legend-new', { level })}</span>
		{/if}
	</p>
</div>

<style>
	.legend-shade {
		position: absolute;
		left: 0;
		right: 0;
		top: 0;
		display: flex;
		justify-content: center;
		padding: 8px 12px 14px;
		background: linear-gradient(
			to bottom,
			color-mix(in srgb, var(--shade-deep) 90%, transparent) 0%,
			transparent 100%
		);
		pointer-events: none;
	}

	.legend {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: 4px 14px;
		margin: 0;
		font-size: var(--size-note);
		color: var(--weak);
	}

	.legend > span {
		white-space: nowrap;
	}

	/* Each mark on the middle of the lowercase letters beside it, not on the box of the line. */
	.line,
	.new {
		display: inline-block;
		margin-right: 6px;
		vertical-align: middle;
	}

	.line {
		width: 16px;
		height: 0;
		border-top: 2px solid var(--tree-edge-taken);
	}

	.line.first-set {
		border-color: var(--tree-set-1);
	}

	.line.second-set {
		border-color: var(--tree-set-2);
	}

	/* A passive taken, ringed in the accent as on the tree; the ring is drawn outside its dot, with
	   room for it on both sides. */
	.new {
		width: 8px;
		height: 8px;
		box-sizing: border-box;
		margin: 0 10px 0 4px;
		border: 1px solid var(--tree-taken);
		border-radius: 50%;
		background: var(--tree-taken);
		box-shadow:
			0 0 0 2px var(--shade-deep),
			0 0 0 3.5px var(--accent);
	}
</style>
