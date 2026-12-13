<!-- An icon of the interface, drawn in the colour of its text (docs/mockups/pathweaver/js/icons.js,
     where each was drawn): a line of 1.6 on a square of 16, its ends round but where an icon cuts
     them flat, or a shape filled. Hidden from a screen reader: the control it is on carries the
     words. An icon with a lid (the bin) lifts it by --icon-lid-rise (default 0), which its parent
     sets on its hover; with a small overshoot, at once when the system asks for less motion. -->
<script lang="ts" module>
	/**
	 * How an icon is drawn: a line, its ends round unless cut flat, with a lid drawn apart or dots
	 * drawn thicker, or a shape filled.
	 */
	type IconDrawing =
		| { kind: 'line'; path: string; lineCap?: 'butt'; lid?: string; dots?: string }
		| { kind: 'filled'; path: string };

	/** The icons of the interface, each drawn: a name without its drawing stops the type check. */
	const ICONS = {
		close: { kind: 'line', path: 'M4.5 4.5l7 7M11.5 4.5l-7 7' },
		// Its ends cut flat, like the corners of the drop zone it leads to.
		add: { kind: 'line', path: 'M8 3v10M3 8h10', lineCap: 'butt' },
		down: { kind: 'line', path: 'M4.5 6.5 8 10l3.5-3.5' },
		// − and + of the zoom of the tree, and the fit of the build again: four corners.
		minus: { kind: 'line', path: 'M3 8h10' },
		plus: { kind: 'line', path: 'M8 3v10M3 8h10' },
		fit: { kind: 'line', path: 'M3 6V3h3M10 3h3v3M13 10v3h-3M6 13H3v-3' },
		// The loupe of the search in the tree: a circle of 4.2 around (7, 7), its handle down right.
		loupe: {
			kind: 'line',
			path: 'M11.2 7a4.2 4.2 0 1 1-8.4 0a4.2 4.2 0 1 1 8.4 0M10.2 10.2 13.5 13.5'
		},
		// Stats in the bar of the tree, which opens the stats of the passives: a list, three dots
		// before three lines (js/passive-stats.js).
		list: {
			kind: 'line',
			path: 'M6 4h7.5M6 8h7.5M6 12h7.5',
			dots: 'M2.5 4h.01M2.5 8h.01M2.5 12h.01'
		},
		// ◀ and ▶ of the level band, to the marker before and after.
		previous: { kind: 'filled', path: 'M11 2.5 4.5 8l6.5 5.5z' },
		next: { kind: 'filled', path: 'M5 2.5 11.5 8 5 13.5z' },
		// The mark of a note of the author, a speech bubble (js/level-changes.js).
		note: { kind: 'filled', path: 'M2 3h12v8.2H7.2L3.4 14.2V11.2H2z' },
		// Copies a folder of the game in the FAQ: a sheet over another, behind it.
		copy: {
			kind: 'line',
			path: 'M6.7 5.5h5.6a1.2 1.2 0 0 1 1.2 1.2v5.6a1.2 1.2 0 0 1-1.2 1.2H6.7a1.2 1.2 0 0 1-1.2-1.2V6.7a1.2 1.2 0 0 1 1.2-1.2zM10.5 5.5V3.7a1.2 1.2 0 0 0-1.2-1.2H3.7a1.2 1.2 0 0 0-1.2 1.2v5.6a1.2 1.2 0 0 0 1.2 1.2h1.8'
		},
		// The bin of a row of the library, which removes its build; its lid apart, which lifts.
		bin: {
			kind: 'line',
			path: 'M4 4.5l.8 8.7h6.4l.8-8.7',
			lid: 'M2.5 4.5h11M6 4.5V2.8h4v1.7'
		}
	} satisfies Record<string, IconDrawing>;

	/** The icons of the interface, by name. */
	export type IconName = keyof typeof ICONS;
</script>

<script lang="ts">
	interface Props {
		name: IconName;
		/** Its side, in pixels. */
		size: number;
	}

	let { name, size }: Props = $props();

	const drawing: IconDrawing = $derived(ICONS[name]);
</script>

<svg
	width={size}
	height={size}
	viewBox="0 0 16 16"
	fill="none"
	stroke="currentColor"
	stroke-width="1.6"
	stroke-linecap="round"
	stroke-linejoin="round"
	aria-hidden="true"
>
	{#if drawing.kind === 'filled'}
		<path d={drawing.path} fill="currentColor" stroke="none" />
	{:else}
		<path d={drawing.path} stroke-linecap={drawing.lineCap} />
		{#if drawing.lid !== undefined}
			<path class="lid" d={drawing.lid} />
		{/if}
		{#if drawing.dots !== undefined}
			<path d={drawing.dots} stroke-width="2.2" />
		{/if}
	{/if}
</svg>

<style>
	/* Level as it lifts, both its ends alike (the mock-up, css/library.css; the owner, 2026-11-18). */
	.lid {
		translate: 0 calc(-1 * var(--icon-lid-rise, 0px));
		transition: translate 0.3s var(--ease-overshoot);
	}

	@media (prefers-reduced-motion: reduce) {
		.lid {
			transition: none;
		}
	}
</style>
