<!-- The strip of the library to drop the files on (specs.md, Window layout; 2l2 of the mock-up): the
     drop zone low and wide, and against its right **Paste JSON**, a button in the style of the +
     of the band of the open builds, the full height of the strip, which turns it into the field of
     Paste JSON, taller, the button becoming **Drop a file instead**. Whether it is the field
     belongs to the strip alone, as on the first visit. -->
<script lang="ts">
	import DropZone from '#lib/home/DropZone.svelte';
	import PasteField from '#lib/home/PasteField.svelte';
	import ZoneBox from '#lib/home/ZoneBox.svelte';
	import { t } from '#lib/i18n.ts';
	import { carriesFiles } from '#lib/page/file-drop.svelte.ts';

	/** Whether the strip is the field of Paste JSON. */
	let isPasting = $state(false);
	let pasteSwitch: HTMLButtonElement;

	/** Gives the strip back, the keyboard on the button that turns it into the field again. */
	function backToFiles(): void {
		isPasting = false;
		pasteSwitch.focus();
	}

	/** Files dropped give the strip back. */
	function hearDrop(event: DragEvent): void {
		if (carriesFiles(event)) {
			isPasting = false;
		}
	}
</script>

<svelte:window ondrop={hearDrop} />

<div class="strip" class:is-pasting={isPasting}>
	<ZoneBox shape="strip">
		{#if isPasting}
			<PasteField onback={backToFiles} />
		{:else}
			<DropZone shape="strip" />
		{/if}
	</ZoneBox>
	<button
		bind:this={pasteSwitch}
		type="button"
		class="paste-switch"
		onclick={() => (isPasting ? backToFiles() : (isPasting = true))}
	>
		<span class="label">{t(isPasting ? 'paste-back' : 'paste-json')}</span>
	</button>
</div>

<style>
	/* 84 pixels, 200 while it is the field (the mock-up). */
	.strip {
		display: flex;
		height: 84px;
	}

	.is-pasting {
		height: 200px;
	}

	/* As the + of the band of the open builds: white, its words in the colour of the band, the white
	   a little dimmed and the words a little larger on hover (the owner, 2026-11-18). */
	.paste-switch {
		flex: none;
		display: grid;
		place-items: center;
		padding: 0 24px;
		border: none;
		background: var(--on-top-band);
		color: var(--builds-band);
		font-family: var(--site-link-font);
		font-weight: var(--site-link-weight);
		font-size: var(--size-text);
		cursor: pointer;
		transition: background-color var(--hover-fade);
	}

	.paste-switch:hover {
		background: color-mix(in srgb, var(--on-top-band) 82%, transparent);
	}

	.label {
		transition: transform 0.2s var(--ease-overshoot);
	}

	.paste-switch:hover .label {
		transform: scale(1.08);
	}

	@media (prefers-reduced-motion: reduce) {
		.label {
			transition: none;
		}
	}
</style>
