<!-- The drop zone (specs.md, Window layout): a click chooses the files, the files dropped anywhere
     on the page open (the layout hears them). The zone of the first visit, or the strip of the
     library, low and wide, its icon on the left of its words, which never says the files refused:
     the notice of the page does. Black at 50 % over the page, its icon four corners around a +,
     which close in on it a little on hover and firmly while files are over the page, the zone lit
     then and saying « Let go to open it ». When no file of a drop opens, the zone of the first
     visit says why, without its icon, a thin line in the red around it, its call at its foot, until
     the next files. It fills its box (ZoneBox), which Paste JSON gives to a field (PasteField), and
     reads from it, without a default, the looks of its title (--zone-title-size,
     --zone-title-weight, --zone-title-spacing), its call (--zone-call-size) and its refusal
     (--zone-refused-ring). -->
<script lang="ts">
	import { t } from '#lib/i18n.ts';
	import { fileDrop } from '#lib/page/file-drop.svelte.ts';
	import FileChooser from '#lib/page/FileChooser.svelte';
	import { opening } from '#lib/page/opening.svelte.ts';
	import DropZoneRefusal from './DropZoneRefusal.svelte';

	interface Props {
		/** The zone of the first visit, or the strip of the library. */
		shape: 'zone' | 'strip';
	}

	let { shape }: Props = $props();

	let chooser: FileChooser;
	let callButton: HTMLButtonElement;

	/** Gives the keyboard to the zone. */
	export function focus(): void {
		callButton.focus();
	}

	/** Its title and its call while no file is over the page. */
	const wordsAtRest = $derived(
		shape === 'zone'
			? { title: t('drop-zone-title'), call: t('drop-zone-call') }
			: { title: t('drop-strip-title'), call: t('drop-strip-call') }
	);

	/**
	 * What the line under the title says: the call, or how many files are over the page; nothing
	 * when the browser doesn't tell.
	 */
	const call = $derived.by(() => {
		if (!fileDrop.isOver) {
			return wordsAtRest.call;
		}
		return fileDrop.fileCount > 0
			? t('drop-zone-files-over', { count: fileDrop.fileCount })
			: undefined;
	});

	/** Whether the zone says why the files of the last drop were refused: not while files are over. */
	const isRefusing = $derived(
		shape === 'zone' && opening.refusedOnFirstVisit.length > 0 && !fileDrop.isOver
	);
</script>

<div class="zone">
	<button
		bind:this={callButton}
		type="button"
		class="call"
		class:is-strip={shape === 'strip'}
		class:is-over={fileDrop.isOver}
		class:is-refusing={isRefusing}
		onclick={() => chooser.open()}
	>
		<!-- The corners of a zone around the + of the band of the open builds, their ends cut flat
		     (the owner, 2026-11-18); one corner drawn four times, turned around the centre. -->
		<svg
			class="mark"
			width={shape === 'zone' ? 56 : 32}
			height={shape === 'zone' ? 56 : 32}
			viewBox="0 0 24 24"
			fill="none"
			stroke="currentColor"
			stroke-width="1.6"
			stroke-linecap="butt"
			stroke-linejoin="miter"
			aria-hidden="true"
		>
			{#each [0, 90, 180, 270] as turn (turn)}
				<g transform="rotate({turn} 12 12)"><path class="corner" d="M1.5 6.5v-5h5" /></g>
			{/each}
			<path d="M12 6v12M6 12h12" />
		</svg>
		<!-- The same elements, their words changed in place: an element taken away under the files
		     would be left unheard, its dragleave never reaching the page (file-drop.svelte.ts). -->
		<span class="title-and-call">
			<strong>{fileDrop.isOver ? t('drop-zone-let-go') : wordsAtRest.title}</strong>
			<span class="call-words" hidden={call === undefined}>{call ?? ''}</span>
		</span>
	</button>
	<!-- Over the button, which it lets the clicks and the files through to, faded while files are
	     over the page; drawn again for each drop refused, so that a screen reader says it again. -->
	{#if shape === 'zone' && opening.refusedOnFirstVisit.length > 0}
		{#key opening.refusedOnFirstVisit}
			<div class="reasons" class:is-faded={fileDrop.isOver} role="alert">
				<DropZoneRefusal refused={opening.refusedOnFirstVisit} />
			</div>
		{/key}
	{/if}
</div>
<FileChooser bind:this={chooser} />

<style>
	.zone {
		position: relative;
		width: 100%;
		height: 100%;
	}

	/* The button the whole zone: without a border, darker than the page, darker still on hover,
	   its corners square (the owner, 2026-11-18). */
	.call {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 12px;
		width: 100%;
		height: 100%;
		padding: 0;
		border: none;
		border-radius: 0;
		background: var(--drop-zone);
		color: var(--text);
		cursor: pointer;
		transition:
			background-color 0.25s,
			box-shadow 0.3s;
	}

	.call:hover {
		background: var(--drop-zone-hover);
	}

	.mark {
		color: var(--accent);
	}

	strong {
		font-size: var(--zone-title-size);
		font-weight: var(--zone-title-weight);
		letter-spacing: var(--zone-title-spacing);
	}

	/* One over the other: in the column of the zone, as its own lines; beside the icon of the strip,
	   4 pixels apart. */
	.title-and-call {
		display: contents;
	}

	.is-strip .title-and-call {
		display: flex;
		flex-direction: column;
		gap: 4px;
		text-align: left;
	}

	.call-words {
		color: var(--weak);
		font-size: var(--zone-call-size);
	}

	/* Each corner along its diagonal, in units of the icon (24 a side). */
	.corner {
		transition: transform 0.35s var(--ease-overshoot);
	}

	.call:hover .corner {
		transform: translate(1.2px, 1.2px);
	}

	.is-over .corner,
	.is-over:hover .corner {
		transform: translate(2.4px, 2.4px);
	}

	.is-over,
	.is-over:hover {
		background: color-mix(in srgb, var(--accent) 16%, var(--page));
		box-shadow:
			0 0 0 8px color-mix(in srgb, var(--accent) 16%, transparent),
			0 0 60px color-mix(in srgb, var(--accent) 45%, transparent);
	}

	/* The strip: low and wide, its icon on the left of its words (2l2, the mock-up); lit a little
	   less than the zone while files are over the page. */
	.is-strip {
		flex-direction: row;
		justify-content: flex-start;
		gap: 18px;
		padding: 0 26px;
	}

	.is-strip.is-over,
	.is-strip.is-over:hover {
		box-shadow:
			0 0 0 6px color-mix(in srgb, var(--accent) 16%, transparent),
			0 0 40px color-mix(in srgb, var(--accent) 40%, transparent);
	}

	/* Refusing: the icon and the title give way to the reasons, the call goes to the foot. */
	.is-refusing {
		box-shadow: var(--zone-refused-ring);
	}

	.is-refusing .mark,
	.is-refusing strong {
		display: none;
	}

	.is-refusing .call-words {
		position: absolute;
		left: 0;
		right: 0;
		bottom: 22px;
	}

	/* The reasons at the centre of the zone, above its call. */
	.reasons {
		position: absolute;
		inset: 0 28px 56px;
		display: flex;
		align-items: center;
		justify-content: center;
		pointer-events: none;
		transition: opacity 0.2s;
	}

	.is-faded {
		opacity: 0;
	}

	@media (prefers-reduced-motion: reduce) {
		.corner,
		.reasons {
			transition: none;
		}
	}
</style>
