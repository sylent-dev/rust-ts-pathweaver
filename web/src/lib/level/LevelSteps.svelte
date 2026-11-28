<!-- The column of the level band between the level and the track (specs.md, Window layout): three
     blocks of 84 pixels, one under the other, ◀ and the level of the marker before, « N changes »
     here, ▶ and the level of the marker after; a snapshot has ◀ and ▶ alone, greyed. The block of
     « N changes » is kept at a level where nothing changes, so that ◀ and ▶ never move. -->
<script lang="ts">
	import Icon from '#lib/icons/Icon.svelte';
	import { t } from '#lib/i18n.ts';
	import { changesAt, type TrackLevels } from './level-track.ts';

	interface Props {
		levels: TrackLevels;
		/** The level shown. */
		level: number;
		/** Whether the cursor is dragged away from the level shown, which the column still says. */
		isStale: boolean;
		/** The marker before the level, if any. */
		previous: number | undefined;
		/** The marker after the level, if any. */
		next: number | undefined;
		/** ◀ or ▶ was clicked, with the marker it goes to. */
		ongo: (marker: number) => void;
	}

	let { levels, level, isStale, previous, next, ongo }: Props = $props();

	const changes = $derived(changesAt(level, levels));
</script>

{#snippet step(direction: 'previous' | 'next', marker: number | undefined)}
	<button
		type="button"
		class="block step"
		disabled={marker === undefined}
		aria-label={marker === undefined
			? t(direction === 'previous' ? 'level-no-previous-marker' : 'level-no-next-marker')
			: t(direction === 'previous' ? 'level-previous-marker' : 'level-next-marker', {
					level: marker
				})}
		onclick={() => {
			if (marker !== undefined) {
				ongo(marker);
			}
		}}
	>
		<Icon name={direction} size={16} />
		<span class="goes-to">{marker ?? t('level-no-marker')}</span>
	</button>
{/snippet}

<div class={['steps', isStale && 'is-stale']}>
	{@render step('previous', previous)}
	{#if !levels.isSnapshot}
		<span class={['block', 'here', changes === 0 ? 'is-none' : 'is-some']}>
			{t('level-changes', { count: changes })}
		</span>
	{/if}
	{@render step('next', next)}
</div>

<style>
	.steps {
		flex: none;
		display: flex;
		flex-direction: column;
		gap: 1px;
		width: 84px;
		height: 100%;
	}

	.steps.is-stale {
		opacity: 0.35;
	}

	.block {
		flex: 1;
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 8px;
		background: var(--band);
		transition: background 0.2s;
	}

	.step {
		padding: 0;
		border: none;
		color: var(--on-band);
		cursor: pointer;
	}

	.step:disabled {
		opacity: 0.3;
		cursor: default;
	}

	.step:not(:disabled):hover {
		background: color-mix(in srgb, var(--on-band) 10%, var(--band));
	}

	.goes-to {
		font-family: var(--font-number);
		font-size: 12px;
		font-variant-numeric: tabular-nums;
		color: var(--on-band-weak);
	}

	/* A shade of the accent over the band, its words in the accent. */
	.here {
		font-size: 12px;
		white-space: nowrap;
	}

	.here.is-some {
		background: color-mix(in srgb, var(--accent) 12%, var(--band));
		color: var(--accent);
		font-weight: 600;
	}

	.here.is-none {
		color: var(--on-band-weak);
	}
</style>
