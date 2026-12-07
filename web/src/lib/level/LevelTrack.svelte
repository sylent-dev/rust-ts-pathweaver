<!-- The track of the level band (specs.md, Window layout), from the column of the arrows to the
     margin of the band, 1,600 pixels at most: a line of 2 pixels, the markers in the accent, the
     cursor of the level a white bar, and the lowest and the highest level of the build under its
     ends. A click on the track shows the level under it, and the cursor slides there in 0.28 s; a
     snapshot says so over its line. The cursor is dragged from level to level (2g2): lifted, its
     ghost left grey where it was, a short grey tail behind it, the words it covers faded; set
     down, it settles back with a small bounce, and the page shows its level. It is the slider of
     a screen reader: ← and →, heard by the page wherever the focus is, go to the marker before
     and after (page-keys.ts). -->
<script lang="ts">
	import { t } from '#lib/i18n.ts';
	import { openBuilds } from '#lib/page/open-builds.svelte.ts';
	import { dragged, type PointerPlace } from '#lib/page/pointer-drag.ts';
	import {
		changeCountAt,
		covers,
		levelAtRatio,
		levelPercent,
		tailStart,
		type TrackLevels
	} from './level-track.ts';

	interface Props {
		levels: TrackLevels;
		/** The level shown. */
		level: number;
		/** The cursor is dragged to a level, or set down (none). */
		ondrag: (level: number | undefined) => void;
	}

	let { levels, level, ondrag }: Props = $props();

	/** How long the tail waits for the next step before it shrinks back to the cursor. */
	const TAIL_WAIT_MS = 40;

	/** The words of the track the dragged cursor may cover: the levels at its ends, a snapshot. */
	const TRACK_WORDS = ['lowest', 'highest', 'snapshot'] as const;
	type TrackWord = (typeof TRACK_WORDS)[number];

	let track = $state<HTMLElement>();
	let cursor = $state<HTMLElement>();
	/** The words of the track, drawn; none while a word isn't (`bind:this` gives it back `null`). */
	const words: Partial<Record<TrackWord, HTMLElement | null>> = $state({});

	/** The drag under way: the level it left, where the ghost stays, and the level it is at. */
	let drag = $state<{ from: number; level: number }>();
	/** The tail behind the dragged cursor, in percent of the track; shrinking back once it stops. */
	let tail = $state<{ start: number; end: number; isShrinking: boolean }>();
	let tailWait: ReturnType<typeof setTimeout> | undefined;
	/** Whether the cursor just set down settles back to its height. */
	let isLanding = $state(false);
	/** The words the dragged cursor covers. */
	let covered = $state<ReadonlySet<TrackWord>>(new Set());

	const cursorLevel = $derived(drag?.level ?? level);

	/**
	 * Gives the cursor the focus, after a click on the track or on ◀ ▶, so that a screen reader
	 * says the level; the accent of the focus stays for the keyboard (`:focus-visible`).
	 */
	export function focusCursor(): void {
		cursor?.focus({ preventScroll: true });
	}

	/** The level under a point of the window, on the track. */
	function levelAt(clientX: number): number {
		const box = track?.getBoundingClientRect();
		return box === undefined ? level : levelAtRatio((clientX - box.left) / box.width, levels);
	}

	/** Shows the level under a click on the track. */
	function showLevelAt(event: MouseEvent): void {
		openBuilds.showLevel(levelAt(event.clientX));
		focusCursor();
	}

	/** Draws the tail of a step of the cursor, then shrinks it back once the cursor stops. */
	function drawTail(fromLevel: number, toLevel: number): void {
		const end = levelPercent(toLevel, levels);
		const start = tailStart(levelPercent(fromLevel, levels), end, track?.clientWidth ?? 0);
		tail = { start, end, isShrinking: false };
		clearTimeout(tailWait);
		tailWait = setTimeout(() => {
			tail = { start: end, end, isShrinking: true };
		}, TAIL_WAIT_MS);
	}

	/** The drag of the cursor, its handlers set once (pointer-drag.ts). */
	const dragOfCursor = dragged({
		start() {
			drag = { from: level, level };
			isLanding = false;
			focusCursor();
			ondrag(level);
		},
		move({ clientX }: PointerPlace) {
			const next = levelAt(clientX);
			if (drag === undefined || next === drag.level) {
				return;
			}
			drawTail(drag.level, next);
			drag.level = next;
			ondrag(next);
		},
		drop() {
			if (drag === undefined) {
				return;
			}
			openBuilds.showLevel(drag.level);
			endDrag();
			isLanding = true;
		},
		// The band left the page under the drag (another build shown): the level shown then is
		// that of another build, which the drag never touched.
		abandon: endDrag
	});

	/** Takes the ghost and the tail away, the cursor at rest. */
	function endDrag(): void {
		clearTimeout(tailWait);
		drag = undefined;
		tail = undefined;
		ondrag(undefined);
	}

	// Where the dragged cursor covers words of the track, measured where they are drawn, the
	// cursor lifted.
	$effect(() => {
		if (drag === undefined || cursor === undefined) {
			covered = new Set();
			return;
		}
		// Measured again at each level the cursor steps to: `drag.level` changes in place, and
		// the effect follows only what it reads.
		void cursorLevel;
		const cursorBox = cursor.getBoundingClientRect();
		covered = new Set(
			TRACK_WORDS.filter((word) => {
				const element = words[word];
				return element ? covers(cursorBox, element.getBoundingClientRect()) : false;
			})
		);
	});

	/**
	 * Where a marker sits, on a whole pixel: a line of 1 pixel on a half pixel smears.
	 */
	function markerLeft(marker: number): string {
		return `round(${levelPercent(marker, levels).toFixed(3)}%, 1px)`;
	}
</script>

<!-- A click on the track is a shortcut of the pointer: the keyboard has the slider and ← →. -->
<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<div bind:this={track} class="track" onclick={showLevelAt}>
	<span class="line"></span>
	{#if levels.isSnapshot}
		<span bind:this={words.snapshot} class={['note', covered.has('snapshot') && 'is-covered']}>
			{t('level-snapshot')}
		</span>
	{/if}
	{#each levels.markers as marker (marker)}
		<span
			class="marker"
			style:left={markerLeft(marker)}
			title={t('level-marker', { level: marker, count: changeCountAt(marker, levels) })}
		></span>
	{/each}
	{#if drag !== undefined}
		<span class="ghost" style:left="{levelPercent(drag.from, levels)}%"></span>
	{/if}
	{#if tail !== undefined}
		<span
			class={['tail', tail.isShrinking && 'is-shrinking']}
			data-towards={tail.end < tail.start ? 'left' : 'right'}
			style:left="{Math.min(tail.start, tail.end)}%"
			style:width="{Math.abs(tail.end - tail.start)}%"
		></span>
	{/if}
	<span
		bind:this={cursor}
		{@attach dragOfCursor}
		class={['cursor', drag !== undefined && 'is-dragged', isLanding && 'is-landing']}
		style:left="{levelPercent(cursorLevel, levels)}%"
		role="slider"
		tabindex="0"
		aria-label={t('level')}
		aria-valuemin={levels.lowest}
		aria-valuemax={levels.highest}
		aria-valuenow={cursorLevel}
		onanimationend={() => (isLanding = false)}
	></span>
	<span
		bind:this={words.lowest}
		class={['end', covered.has('lowest') && 'is-covered']}
		style:left="0"
	>
		{levels.lowest}
	</span>
	<span
		bind:this={words.highest}
		class={['end', covered.has('highest') && 'is-covered']}
		style:left="100%"
	>
		{levels.highest}
	</span>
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
	   It slides to a level shown in 0.28 s, slowing at the end; a hand over it, its grip wider
	   than its 4 pixels. */
	.cursor {
		position: absolute;
		top: 29px;
		width: 4px;
		height: 26px;
		margin-left: -2px;
		background: var(--on-band);
		cursor: grab;
		touch-action: none;
		transition: left 0.28s cubic-bezier(0.2, 0.8, 0.2, 1);
	}

	.cursor::before {
		content: '';
		position: absolute;
		inset: -6px -8px;
	}

	/* Lifted while it moves, a quarter taller, following the pointer without sliding. */
	.cursor.is-dragged {
		cursor: grabbing;
		transform: scaleY(1.25);
		transition: none;
	}

	/* Set down, it settles back to its height with a small bounce. */
	.cursor.is-landing {
		animation: land 0.26s cubic-bezier(0.3, 1.6, 0.5, 1);
	}

	@keyframes land {
		from {
			transform: scaleY(1.25);
		}
	}

	/* The focus of the keyboard (F2 of three looks, the owner, 2026-11-19): the cursor itself in
	   the accent, 6 pixels wide; a ring framed it heavily, bars on its sides read as markers. The
	   focus a click gives it keeps it white. */
	.cursor:focus {
		outline: none;
	}

	.cursor:focus-visible {
		width: 6px;
		margin-left: -3px;
		background: var(--accent);
	}

	/* Where the dragged cursor was, grey. */
	.ghost {
		position: absolute;
		top: 29px;
		width: 4px;
		height: 26px;
		margin-left: -2px;
		background: var(--on-band-weak);
		opacity: 0.45;
	}

	/* Grey, faint, the height of the cursor, fading away from it (T2 of two trails, the owner,
	   2026-11-19: a band held from the ghost veiled the markers it crossed). */
	.tail {
		position: absolute;
		top: 29px;
		height: 26px;
		pointer-events: none;
		background: linear-gradient(
			to right,
			transparent,
			color-mix(in srgb, var(--on-band) 22%, transparent)
		);
	}

	.tail[data-towards='left'] {
		background: linear-gradient(
			to left,
			transparent,
			color-mix(in srgb, var(--on-band) 22%, transparent)
		);
	}

	.tail.is-shrinking {
		transition:
			left 0.3s ease-out,
			width 0.3s ease-out;
	}

	/* Nothing slides nor bounces, and no tail, when the system asks for less motion. */
	@media (prefers-reduced-motion: reduce) {
		.cursor {
			transition: none;
		}

		.cursor.is-landing {
			animation: none;
		}

		.tail {
			display: none;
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
		font-size: var(--size-fine);
		line-height: 1;
		text-box: trim-both cap alphabetic;
		color: var(--on-band-weak);
		white-space: nowrap;
	}

	/* Where the cursor lifted by a drag covers them (L1 of two, the owner, 2026-11-21: the cursor
	   faded set aside). */
	.end,
	.note {
		transition: opacity 0.15s;
	}

	.is-covered {
		opacity: 0.3;
	}
</style>
