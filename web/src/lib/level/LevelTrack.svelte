<!-- The track of the level band (specs.md, Window layout), from the column of the arrows to the
     margin of the band, 1,600 pixels at most: a line of 2 pixels, the markers in the accent, the
     cursor of the level a white bar, and the lowest and the highest level of the build under its
     ends. A click on the track shows the level under it, and the cursor slides there in 0.28 s; a
     snapshot says so over its line. The cursor is the slider of a screen reader: ← and →, heard
     by the page wherever the focus is, go to the marker before and after (page-keys.ts). -->
<script lang="ts">
	import { t } from '#lib/i18n.ts';
	import { openBuilds } from '#lib/page/open-builds.svelte.ts';
	import { changesAt, levelAtRatio, levelPercent, type TrackLevels } from './level-track.ts';

	interface Props {
		levels: TrackLevels;
		/** The level shown. */
		level: number;
	}

	let { levels, level }: Props = $props();

	let cursor = $state<HTMLElement>();

	/**
	 * Gives the cursor the focus, after a click on the track or on ◀ ▶, so that a screen reader
	 * says the level; the accent of the focus stays for the keyboard (`:focus-visible`).
	 */
	export function focusCursor(): void {
		cursor?.focus({ preventScroll: true });
	}

	/** Shows the level under the pointer. */
	function showLevelAt(event: MouseEvent & { currentTarget: HTMLElement }): void {
		const box = event.currentTarget.getBoundingClientRect();
		openBuilds.showLevel(levelAtRatio((event.clientX - box.left) / box.width, levels));
		focusCursor();
	}

	/**
	 * Where a marker sits, on a whole pixel: a line of 1 pixel on a half pixel smears.
	 */
	function markerLeft(marker: number): string {
		return `round(${levelPercent(marker, levels).toFixed(3)}%, 1px)`;
	}
</script>

<!-- A click on the track is a shortcut of the pointer: the keyboard has the slider and ← →. -->
<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<div class="track" onclick={showLevelAt}>
	<span class="line"></span>
	{#if levels.isSnapshot}
		<span class="note">{t('level-snapshot')}</span>
	{/if}
	{#each levels.markers as marker (marker)}
		<span
			class="marker"
			style:left={markerLeft(marker)}
			title={t('level-marker', { level: marker, count: changesAt(marker, levels) })}
		></span>
	{/each}
	<span
		bind:this={cursor}
		class="cursor"
		style:left="{levelPercent(level, levels)}%"
		role="slider"
		tabindex="0"
		aria-label={t('level')}
		aria-valuemin={levels.lowest}
		aria-valuemax={levels.highest}
		aria-valuenow={level}
	></span>
	<span class="end" style:left="0">{levels.lowest}</span>
	<span class="end" style:left="100%">{levels.highest}</span>
</div>

<style>
	/* It takes the width the band leaves it (708 pixels at 960), up to 1,600 (2k4, the owner,
	   2026-11-21). */
	.track {
		position: relative;
		flex: 1;
		align-self: stretch;
		max-width: 1600px;
		margin-left: 26px;
		cursor: pointer;
	}

	/* At the height of « N changes », the middle block of the column. */
	.line {
		position: absolute;
		top: 41px;
		left: 0;
		right: 0;
		height: 2px;
		background: var(--track);
	}

	.marker {
		position: absolute;
		top: 36px;
		width: 1px;
		height: 12px;
		background: var(--accent);
	}

	/* White, without glow (hard to judge, kitsch at worst: the owner, 2026-11-18), 26 pixels high:
	   a pixel shorter at each end than at 2g left room to what sits over and under the line (2k5).
	   It slides to a level shown in 0.28 s, slowing at the end. */
	.cursor {
		position: absolute;
		top: 29px;
		width: 4px;
		height: 26px;
		margin-left: -2px;
		background: var(--on-band);
		transition: left 0.28s cubic-bezier(0.2, 0.8, 0.2, 1);
	}

	@media (prefers-reduced-motion: reduce) {
		.cursor {
			transition: none;
		}
	}

	/* In the figures of the level, Archivo 800 drawn tight, 16 pixels at 45 % (2k5, the owner, on
	   sliders), close under the line, the foot of the cursor at rest 1 pixel above them. */
	.end {
		position: absolute;
		top: 56px;
		transform: translateX(-50%);
		font: 800 16px/1 var(--brand-font);
		text-box: trim-both cap alphabetic;
		letter-spacing: -0.05em;
		font-variant-numeric: tabular-nums;
		color: color-mix(in srgb, var(--on-band) 45%, transparent);
	}

	/* Over the line from its start, trimmed to its capitals and its baseline, 2 pixels over the
	   top of the cursor at rest. */
	.note {
		position: absolute;
		top: 19px;
		left: 0;
		font-size: 11px;
		line-height: 1;
		text-box: trim-both cap alphabetic;
		color: var(--on-band-weak);
		white-space: nowrap;
	}
</style>
