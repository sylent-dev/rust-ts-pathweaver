<!-- The stats of a card, one line under the other, 3 pixels apart, without a bullet: those of a
     passive (PassiveCard.svelte) and of an item (ItemStats.svelte); a stat of two lines keeps its
     line break. Without a margin of its own: its parent places it. -->
<script lang="ts">
	interface Props {
		lines: readonly string[];
	}

	let { lines }: Props = $props();
</script>

<ul class="stat-lines">
	{#each lines as line, index (index)}
		<li>{line}</li>
	{/each}
</ul>

<style>
	.stat-lines {
		margin: 0;
		padding: 0;
		list-style: none;
		white-space: pre-line;
	}

	.stat-lines li + li {
		margin-top: 3px;
	}
</style>
