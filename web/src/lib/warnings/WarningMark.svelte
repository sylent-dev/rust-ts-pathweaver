<!-- The sticky note « ? » of a warning (specs.md, Unknown and invalid entries; F3 of the mock-up,
     2j3b): a yellow square of 14 pixels, its ink dark, turned by 8 degrees, a small shadow. Its
     tooltip says why: the version of the game data for an unknown id, what follows from the
     reason of another warning. Drawn only: the line it marks says its warning in words. -->
<script lang="ts">
	interface Props {
		/**
		 * What it explains, in its tooltip: what follows from the reason of its line, or the
		 * version of the game data that don't know its id.
		 */
		explanation: string;
	}

	let { explanation }: Props = $props();
</script>

<span class="warning-mark" title={explanation} aria-hidden="true">?</span>

<style>
	.warning-mark {
		flex: none;
		display: inline-grid;
		place-items: center;
		width: 14px;
		height: 14px;
		background: var(--unknown-note);
		color: var(--unknown-ink);
		font-size: var(--size-label);
		font-weight: 800;
		transform: rotate(var(--note-tilt));
		box-shadow: 1px 2px 3px var(--shadow-colour);
	}
</style>
