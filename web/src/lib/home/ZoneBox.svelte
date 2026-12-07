<!-- The box of the drop zone of the first visit, which the field of Paste JSON takes in its place
     and its size (specs.md, Window layout): what it holds fills it, and reads from it, without a
     default, the looks they share (docs/code-quality.md, TypeScript and Svelte): the size, the
     weight and the spacing of their title (--zone-title-size, --zone-title-weight,
     --zone-title-spacing), the size of their call (--zone-call-size), the thin line in the red
     around a refusal (--zone-refused-ring). -->
<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Props {
		/** The drop zone, or the field of Paste JSON. */
		children: Snippet;
	}

	let { children }: Props = $props();
</script>

<div class="zone-box">
	{@render children()}
</div>

<style>
	.zone-box {
		--zone-title-size: 22px;
		--zone-title-weight: 600;
		--zone-title-spacing: -0.01em;
		--zone-call-size: var(--size-body-up);
		--zone-refused-ring: inset 0 0 0 1.5px color-mix(in srgb, var(--error) 70%, transparent);
		/* Narrower below 960 pixels, so that the notes around it keep at 900 the margin they have
		   at 960. */
		width: min(560px, calc(100cqi - 400px));
		height: 260px;
	}
</style>
