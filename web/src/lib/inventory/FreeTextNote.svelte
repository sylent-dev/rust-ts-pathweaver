<!-- The mark of a text of the author in a box too small for its words (specs.md, Window layout:
     the drawing; 2k2c of the mock-up, F5 of five): a grey sticky note with three lines, turned as
     the « ? » of an unknown id, a light shadow under it, but never its yellow, which warns: the
     author stuck a word where the item would be. Drawn only: the card of its slot says its words.

     Its custom property, which its place sets:
     - --free-note-size: its side, 14px (larger in the tiles of « Upcoming »). -->
<svg class="free-note" viewBox="0 0 14 14" aria-hidden="true">
	<rect width="14" height="14" />
	<path d="M3 4.5H11M3 7.5H11M3 10.5H8" />
</svg>

<style>
	.free-note {
		display: block;
		width: var(--free-note-size, 14px);
		height: var(--free-note-size, 14px);
		transform: rotate(var(--note-tilt));
		filter: drop-shadow(1px 2px 2px var(--shadow-colour));
	}

	rect {
		fill: color-mix(in srgb, var(--text) 22%, transparent);
	}

	path {
		fill: none;
		stroke: color-mix(in srgb, var(--text) 60%, transparent);
		stroke-width: 1.2;
		stroke-linecap: round;
	}
</style>
