<!-- The column of the level band between the level and the track (specs.md, Window layout): three
     blocks of 84 pixels, one under the other, ◀ and the level it goes to, « N changes » here, which
     opens its window, ▶ and the level it goes to: the marker before or after, or past the first or
     the last, an end of the levels of the build (specs.md, The level), greyed at that end; a
     snapshot has ◀ and ▶ alone, greyed. The block of « N changes » is kept at a level where nothing
     changes, so that ◀ and ▶ never move. -->
<script lang="ts">
	import Icon from '#lib/icons/Icon.svelte';
	import { t } from '#lib/i18n.ts';
	import type { LevelStep, StepSide } from '#lib/page/open-builds.svelte.ts';
	import { popup } from '#lib/page/popup.svelte.ts';
	import { changeCountAt, type TrackLevels } from './level-track.ts';

	interface Props {
		levels: TrackLevels;
		/** The level shown. */
		level: number;
		/** Whether the cursor is being dragged, so that the column still says the level left. */
		isStale: boolean;
		/** Where ◀ goes, none at the lowest level, nor for a snapshot. */
		previous: LevelStep | undefined;
		/** Where ▶ goes, none at the highest level, nor for a snapshot. */
		next: LevelStep | undefined;
		/** ◀ or ▶ was clicked, with the level it goes to. */
		ongo: (level: number) => void;
	}

	let { levels, level, isStale, previous, next, ongo }: Props = $props();

	const id = $props.id();

	/** The most changes « N changes » writes whole in its block. */
	const MOST_CHANGES_WRITTEN_WHOLE = 9999;

	const changeCount = $derived(changeCountAt(level, levels));
	const isOpen = $derived(popup.isOpen('level-changes'));
	/** The words of « N changes », whole: a description for a screen reader past 9,999. */
	const changesWords = $derived(t('level-changes', { count: changeCount }));
	/**
	 * The words it shows: past 9,999, in thousands, so that they fit its block of 84 pixels
	 * (« 10,000 changes » would take 88).
	 */
	const shownChangesWords = $derived(
		changeCount > MOST_CHANGES_WRITTEN_WHOLE
			? t('level-changes-thousands', { thousands: Math.round(changeCount / 1000) })
			: changesWords
	);

	/** The words of ◀ and ▶ for a screen reader: the marker or the end they go to, or that they are at it. */
	const STEP_MESSAGES = {
		previous: {
			toMarker: 'level-previous-marker',
			toEnd: 'level-lowest',
			atEnd: 'level-at-lowest'
		},
		next: { toMarker: 'level-next-marker', toEnd: 'level-highest', atEnd: 'level-at-highest' }
	} satisfies Record<StepSide, { toMarker: string; toEnd: string; atEnd: string }>;

	/** The words of ◀ or ▶ for a screen reader; a snapshot's say what it is, greyed on both sides. */
	function stepWords(side: StepSide, step: LevelStep | undefined): string {
		if (levels.isSnapshot) {
			return t('level-snapshot');
		}
		const messages = STEP_MESSAGES[side];
		if (step === undefined) {
			return t(messages.atEnd);
		}
		return t(step.isEnd ? messages.toEnd : messages.toMarker, { level: step.level });
	}
</script>

{#snippet step(side: StepSide, goesTo: LevelStep | undefined)}
	<button
		type="button"
		class="block step"
		disabled={goesTo === undefined}
		aria-label={stepWords(side, goesTo)}
		onclick={() => {
			if (goesTo !== undefined) {
				ongo(goesTo.level);
			}
		}}
	>
		<Icon name={side} size={16} />
		<span class="goes-to">{goesTo?.level ?? t('level-no-step')}</span>
	</button>
{/snippet}

<div class={['steps', isStale && 'is-stale']}>
	{@render step('previous', previous)}
	{#if !levels.isSnapshot}
		{#if changeCount === 0}
			<span class="block here is-none">{changesWords}</span>
		{:else}
			<button
				type="button"
				class={['block', 'here', 'is-some', isOpen && 'is-open']}
				aria-expanded={isOpen}
				aria-describedby={shownChangesWords === changesWords ? undefined : `${id}-whole`}
				onclick={() => popup.toggle('level-changes')}
			>
				{shownChangesWords}
			</button>
			{#if shownChangesWords !== changesWords}
				<span id={`${id}-whole`} class="visually-hidden">{changesWords}</span>
			{/if}
		{/if}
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
		font-size: var(--size-note);
		font-variant-numeric: tabular-nums;
		color: var(--on-band-weak);
	}

	/* A shade of the accent over the band, its words in the accent; the colour of the text on hover
	   and while its window is open. */
	.here {
		font-size: var(--size-note);
		white-space: nowrap;
	}

	.here.is-some {
		padding: 0;
		border: none;
		background: color-mix(in srgb, var(--accent) 12%, var(--band));
		color: var(--accent);
		font-weight: 600;
		cursor: pointer;
		transition:
			color var(--hover-fade),
			background 0.2s;
	}

	.here.is-some:is(:hover, .is-open) {
		background: color-mix(in srgb, var(--accent) 22%, var(--band));
		color: var(--on-band);
	}

	.here.is-none {
		color: var(--on-band-weak);
	}
</style>
