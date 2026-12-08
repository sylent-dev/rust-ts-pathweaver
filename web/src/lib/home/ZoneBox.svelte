<!-- The box of the drop zone, which the field of Paste JSON takes in its place and its size
     (specs.md, Window layout): the zone of the first visit, or the strip of the library, low and
     wide, which takes the height and the width its row gives it. What it holds fills it, and reads
     from it, without a default, the looks they share (docs/code-quality.md, TypeScript and
     Svelte): the size, the weight and the spacing of their title (--zone-title-size,
     --zone-title-weight, --zone-title-spacing), the size of their call (--zone-call-size), the thin
     line in the red around a refusal (--zone-refused-ring). -->
<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Props {
		/** The zone of the first visit, or the strip of the library. */
		shape: 'zone' | 'strip';
		/** The drop zone, or the field of Paste JSON. */
		children: Snippet;
	}

	let { shape, children }: Props = $props();
</script>

<div class="zone-box" class:is-zone={shape === 'zone'} class:is-strip={shape === 'strip'}>
	{@render children()}
</div>

<style>
	.zone-box {
		--zone-title-weight: 600;
		--zone-title-spacing: -0.01em;
		--zone-call-size: var(--size-body-up);
		--zone-refused-ring: inset 0 0 0 1.5px color-mix(in srgb, var(--error) 70%, transparent);
	}

	/* Narrower below 960 pixels, so that the notes around it keep at 900 the margin they have at
	   960. */
	.is-zone {
		--zone-title-size: 22px;
		width: min(560px, calc(100cqi - 400px));
		height: 260px;
	}

	/* Its title smaller, the strip being low (2l2, the mock-up). */
	.is-strip {
		--zone-title-size: 16px;
		flex: 1;
	}
</style>
