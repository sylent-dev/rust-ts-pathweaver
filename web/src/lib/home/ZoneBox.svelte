<!-- The box of the drop zone of the first visit, which the field of Paste JSON takes in its place,
     its size and its black (specs.md, Window layout): what it holds fills it. -->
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
	/* Narrower below 960 pixels, so that the notes around it keep at 900 the margin they have at
	   960. */
	.zone-box {
		width: min(560px, calc(100cqi - 400px));
		height: 260px;
	}
</style>
