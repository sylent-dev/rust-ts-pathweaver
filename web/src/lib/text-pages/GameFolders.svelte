<!-- The folders of the game, in the FAQ (specs.md, Window layout: the FAQ; the owner, 2026-12-01):
     one a system, its name over it, semi-bold, without an icon; the folder on a block in black at
     25 %, in the monospace font, cut after a slash to fit, never inside a name; at its right, an
     icon that copies it, in the weak grey, the colour of the text under the pointer. Once clicked,
     a word rises from it, ending at its right edge, as « Copiée » from the email of the foot of
     sylent.art: « Copied » in the blue, or « Copy failed » in the red of the errors when the
     browser refuses the clipboard, the folder then selected by hand; a new click replaces the word
     still shown; a screen reader hears « Folder copied » or « Copy failed ». A note under a folder,
     if any, in the weak grey. -->
<script lang="ts">
	import { tick } from 'svelte';
	import { t } from '#lib/i18n.ts';
	import Icon from '#lib/icons/Icon.svelte';
	import { GAME_FOLDERS, piecesOfFolder } from './game-folders.ts';

	/** The word rising over the icon of a folder, drawn again at each click, by its number. */
	let word: { folder: string; isCopied: boolean; clickNumber: number } | undefined = $state();
	let clicks = 0;
	/** What a screen reader hears of the last copy. */
	let heard = $state('');

	/**
	 * Whether the browser takes a text in its clipboard: it refuses it without the permission, or
	 * has no clipboard at all outside a secure page.
	 */
	async function isWrittenToClipboard(text: string): Promise<boolean> {
		try {
			await navigator.clipboard.writeText(text);
			return true;
		} catch {
			return false;
		}
	}

	/** Copies a folder, a word rising over its icon, and says it to a screen reader. */
	async function copy(folder: string): Promise<void> {
		const isCopied = await isWrittenToClipboard(folder);
		clicks += 1;
		word = { folder, isCopied, clickNumber: clicks };
		// Emptied first, so that a second copy is heard again.
		heard = '';
		await tick();
		heard = t(isCopied ? 'faq-folder-copied-heard' : 'faq-folder-copy-failed');
	}
</script>

<ul class="folders">
	{#each GAME_FOLDERS as { system, folder, note } (folder)}
		<li>
			<span class="system">{t(system)}</span>
			<div class="folder">
				<code>
					{#each piecesOfFolder(folder) as piece, index (index)}{#if index > 0}<wbr />{/if}<span
							class="piece"
						>
							{piece}
						</span>{/each}
				</code>
				<button
					type="button"
					class="copy"
					aria-label={t('faq-folder-copy-named', { system: t(system) })}
					title={t('faq-folder-copy')}
					onclick={() => copy(folder)}
				>
					<Icon name="copy" size={15} />
					{#if word?.folder === folder}
						<!-- A word replaced is drawn no more: its end never comes. -->
						{#key word.clickNumber}
							<span
								class="word"
								class:is-failed={!word.isCopied}
								aria-hidden="true"
								onanimationend={() => {
									word = undefined;
								}}
							>
								{t(word.isCopied ? 'faq-folder-copied' : 'faq-folder-copy-failed')}
							</span>
						{/key}
					{/if}
				</button>
			</div>
			{#if note !== undefined}
				<span class="note">{t(note)}</span>
			{/if}
		</li>
	{/each}
</ul>
<div class="visually-hidden" role="status">{heard}</div>

<style>
	.folders {
		display: grid;
		gap: 12px;
		margin: 4px 0 14px;
		padding: 0;
		list-style: none;
	}

	.system {
		display: block;
		margin-bottom: 5px;
		color: var(--text);
		font-size: 0.93em;
		font-weight: 600;
	}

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
		font-size: 0.9em;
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
		color: var(--weak);
		cursor: pointer;
		transition: color var(--hover-fade);
	}

	.copy:is(:hover, :focus-visible) {
		color: var(--text);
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
		color: var(--weak);
		font-size: 0.9em;
	}
</style>
