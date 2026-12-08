<!-- The drop zone, or the field of Paste JSON in its place and its size (specs.md, Window layout):
     the zone of the first visit or the strip of the library, in its box. Files dropped give the
     zone back. Whether it is the field is its parent's (`bind:isPasting`), which holds the button
     that turns it into the field and back, and gets the keyboard back on Esc (`onback`). -->
<script lang="ts">
	import { carriesFiles } from '#lib/page/file-drop.svelte.ts';
	import DropZone from './DropZone.svelte';
	import PasteField from './PasteField.svelte';
	import ZoneBox from './ZoneBox.svelte';

	interface Props {
		/** The zone of the first visit, or the strip of the library. */
		shape: 'zone' | 'strip';
		/** Whether it is the field of Paste JSON. */
		isPasting: boolean;
		/** Gives the zone back, on Esc in the field. */
		onback: () => void;
	}

	let { shape, isPasting = $bindable(), onback }: Props = $props();

	let dropZone: DropZone | undefined = $state();
	let pasteField: PasteField | undefined = $state();

	/** Gives the keyboard to the zone, or to the field. */
	export function focus(): void {
		(isPasting ? pasteField : dropZone)?.focus();
	}

	function hearDrop(event: DragEvent): void {
		if (carriesFiles(event)) {
			isPasting = false;
		}
	}
</script>

<svelte:window ondrop={hearDrop} />

<ZoneBox {shape}>
	{#if isPasting}
		<PasteField bind:this={pasteField} {onback} />
	{:else}
		<DropZone bind:this={dropZone} {shape} />
	{/if}
</ZoneBox>
