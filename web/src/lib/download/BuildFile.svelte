<!-- The file of a build, to download (specs.md, Window layout: the header and the About tab;
     Downloading a build): a page with a corner folded, « .build » written on it, beside « Download
     .build » in the accent over the size of the file in the weak grey, on no field, its words
     turning to the colour of the text on hover; a click downloads it and opens the box of where
     the game reads it under the header, a second click closes the box without downloading it
     again; a drag takes it where the browser allows it; the name of the file in its tooltip. Its
     parent may set `--file-padding-left` (10 pixels by default), the room before the page. -->
<script lang="ts">
	import { byteCountWords } from '#lib/byte-count-words.ts';
	import type { ReadBuild } from '#lib/core.ts';
	import { t } from '#lib/i18n.ts';
	import { popup, popupArea } from '#lib/page/popup.svelte.ts';
	import {
		buildFileName,
		downloadBuildFile,
		dragBuildFile,
		letAddressGoLater
	} from './build-file.ts';
	import { DOWNLOAD_BOX_ID } from './DownloadBox.svelte';

	interface Props {
		build: ReadBuild;
	}

	let { build }: Props = $props();

	const fileName = $derived(buildFileName(build.kept));
	/** The address of the file dragged, let go once the drag ends. */
	let draggedAddress: string | undefined;

	/** Downloads the file and opens its box, or closes the box open. */
	function downloadOrClose(): void {
		if (popup.isOpen('download-box')) {
			popup.close();
			return;
		}
		downloadBuildFile(build.kept);
		popup.open('download-box');
	}

	function dragFile(event: DragEvent): void {
		if (event.dataTransfer !== null) {
			draggedAddress = dragBuildFile(build.kept, event.dataTransfer);
		}
	}

	function endDrag(): void {
		if (draggedAddress !== undefined) {
			letAddressGoLater(draggedAddress);
			draggedAddress = undefined;
		}
	}
</script>

<button
	type="button"
	class="file"
	draggable="true"
	title={fileName}
	aria-expanded={popup.isOpen('download-box')}
	aria-controls={DOWNLOAD_BOX_ID}
	{...popupArea('download-box')}
	onclick={downloadOrClose}
	ondragstart={dragFile}
	ondragend={endDrag}
>
	<!-- A page with a corner folded at 45°, « .build » written on it, in the colours of the band. -->
	<svg class="icon" width="26" height="32" viewBox="0 0 26 32" aria-hidden="true">
		<path class="sheet" d="M0 0H17L26 9V32H0Z" />
		<path class="corner" d="M17 0V9H26Z" />
		<text x="13" y="26" text-anchor="middle">.build</text>
	</svg>
	<span class="words">
		<span class="label">{t('build-download')}</span>
		<small class="size">{byteCountWords(build.fileSizeInBytes)}</small>
	</span>
</button>

<style>
	.file {
		flex: none;
		display: flex;
		align-items: center;
		gap: 10px;
		height: 48px;
		padding: 0 4px 0 var(--file-padding-left, 10px);
		border: none;
		background: none;
		font: inherit;
		text-align: left;
		cursor: pointer;
	}

	.file:active {
		cursor: grabbing;
	}

	.icon {
		flex: none;
		display: block;
	}

	.sheet {
		fill: var(--on-band);
	}

	.corner {
		fill: var(--shade-deep);
		fill-opacity: 0.35;
	}

	/* The letters drawn in the mark, as the « ? » of a warning: a size of its own. */
	.icon text {
		fill: var(--shade-deep);
		font-family: var(--font-text);
		font-size: 7.5px;
		font-weight: 700;
	}

	.words {
		display: flex;
		flex-direction: column;
		gap: 4px;
	}

	.label {
		color: var(--accent);
		font-size: var(--size-body);
		font-weight: 600;
		line-height: 1.1;
		transition: color var(--hover-fade);
	}

	.file:hover .label {
		color: var(--text);
	}

	.size {
		color: var(--weak);
		font-size: var(--size-note);
		line-height: 1.1;
	}
</style>
