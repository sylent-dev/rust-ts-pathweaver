<!-- A folder of the game (specs.md, Window layout: the FAQ; Downloading a build): the folder on a
     block in black at 25 %, in the monospace font, cut after a slash to fit, never inside a name;
     at its right, an icon that copies it, in the weak grey, the colour of the text under the
     pointer. Once clicked, a word rises from it, ending at its right edge, as « Copiée » from the
     email of the foot of sylent.art: « Copied » in the blue, or « Copy failed » in the red of the
     errors when the browser refuses the clipboard, the folder then selected by hand; a new click
     replaces the word still shown, on this folder or another (folder-copy.svelte.ts). Its note
     under it, if any, in the weak grey. Its parent may set `--folder-weak` and `--folder-strong`
     (by default the weak grey and the colour of the text), the colours of the icon and of the
     note, and `--folder-code-size` (0.9em by default). -->
<script lang="ts">
	import { onDestroy } from 'svelte';
	import { t } from '#lib/i18n.ts';
	import Icon from '#lib/icons/Icon.svelte';
	import { folderCopy } from './folder-copy.svelte.ts';
	import { type GameFolder, piecesOfFolder } from './game-folders.ts';

	interface Props {
		gameFolder: GameFolder;
	}

	let { gameFolder }: Props = $props();

	const word = $derived(
		folderCopy.word?.folder === gameFolder.folder ? folderCopy.word : undefined
	);

	// A word left when the folder goes (the box closed) would rise again once it is back.
	onDestroy(() => {
		if (word !== undefined) {
			folderCopy.takeWordAway(word.clickNumber);
		}
	});
</script>

<div class="folder">
	<code>
		{#each piecesOfFolder(gameFolder.folder) as piece, index (index)}{#if index > 0}<wbr
				/>{/if}<span class="piece">
				{piece}
			</span>{/each}
	</code>
	<button
		type="button"
		class="copy"
		aria-label={t('game-folder-copy-named', { system: t(gameFolder.system) })}
		title={t('game-folder-copy')}
		onclick={() => folderCopy.copy(gameFolder.folder)}
	>
		<Icon name="copy" size={15} />
		{#if word !== undefined}
			<!-- A word replaced is drawn no more: its end never comes. -->
			{#key word.clickNumber}
				<span
					class="word"
					class:is-failed={!word.isCopied}
					aria-hidden="true"
					onanimationend={() => {
						folderCopy.takeWordAway(word.clickNumber);
					}}
				>
					{t(word.isCopied ? 'game-folder-copied' : 'game-folder-copy-failed')}
				</span>
			{/key}
		{/if}
	</button>
</div>
{#if gameFolder.note !== undefined}
	<span class="note">{t(gameFolder.note)}</span>
{/if}

<style>
	.folder {
		display: flex;
		align-items: flex-start;
		gap: 14px;
		padding: 8px 12px;
		background: var(--inset);
	}

	code {
		flex: 1;
		min-width: 0;
		font-family: var(--font-code);
		font-size: var(--folder-code-size, 0.9em);
		line-height: 1.5;
	}

	/* A piece of a folder, which ends at a slash: the folder breaks between two, never at a space
	   inside a name (« My Games »), which a <wbr> alone would leave. */
	.piece {
		white-space: nowrap;
	}

	.copy {
		position: relative;
		flex: none;
		align-self: center;
		display: flex;
		margin: -4px -4px -4px 0;
		padding: 4px;
		border: none;
		background: none;
		color: var(--folder-weak, var(--weak));
		cursor: pointer;
		transition: color var(--hover-fade);
	}

	.copy:is(:hover, :focus-visible) {
		color: var(--folder-strong, var(--text));
	}

	/* Over the icon, ending at its right edge so that it stays over the block: it rises 16 pixels at
	   one steady pace for 0.9 s, fading in quickly, held long enough to be read, fading out on its
	   way; in place when the system asks for less motion. */
	.word {
		position: absolute;
		right: 0;
		bottom: 100%;
		color: var(--accent);
		font-family: var(--font-text);
		font-size: var(--size-note);
		font-weight: 600;
		line-height: 1;
		white-space: nowrap;
		pointer-events: none;
		animation: rise 0.9s linear forwards;
	}

	.word.is-failed {
		color: var(--error);
	}

	@keyframes rise {
		0% {
			opacity: 0;
			translate: 0 4px;
		}
		13%,
		61% {
			opacity: 1;
		}
		100% {
			opacity: 0;
			translate: 0 -12px;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.word {
			animation-name: shown-in-place;
		}
	}

	@keyframes shown-in-place {
		0%,
		100% {
			opacity: 0;
		}
		13%,
		61% {
			opacity: 1;
		}
	}

	.note {
		display: block;
		margin-top: 5px;
		color: var(--folder-weak, var(--weak));
		font-size: 0.9em;
	}
</style>
