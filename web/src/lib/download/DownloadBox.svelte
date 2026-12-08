<!-- The box of Download .build (specs.md, Downloading a build; 2k6 and 7b of the mock-up): opened at
     each download, 3 pixels under the header, against its right edge, 440 pixels wide, in the shade
     and the construction of the window of « N changes », opening as it does (popover, base.css).
     « Where the game reads it » small, in capitals and the weak grey, the switch of the system on
     its right, its words without a box, the one shown in the colour of the text and semi-bold,
     that of the browser first; the folder of that system as the FAQ gives it (GameFolder.svelte);
     what the game does with it. A second click on the file, Esc or a click outside closes it
     (popup.svelte.ts). -->
<script lang="ts" module>
	/** The id of the box, which the files that open it name (`aria-controls`). */
	export const DOWNLOAD_BOX_ID = 'download-box';
</script>

<script lang="ts">
	import { folderCopy } from '#lib/game-folders/folder-copy.svelte.ts';
	import GameFolder from '#lib/game-folders/GameFolder.svelte';
	import { folderOfTheBrowser, GAME_FOLDERS } from '#lib/game-folders/game-folders.ts';
	import { t } from '#lib/i18n.ts';
	import { popupArea } from '#lib/page/popup.svelte.ts';

	// Raw, so that it stays one of the folders of the list, compared by identity.
	let shownFolder = $state.raw(folderOfTheBrowser(navigator.userAgent));
</script>

<div
	id={DOWNLOAD_BOX_ID}
	class="box popover"
	role="dialog"
	aria-label={t('download-box-label')}
	{...popupArea('download-box')}
>
	<p class="head">
		<span>{t('download-box-title')}</span>
		<span class="systems">
			{#each GAME_FOLDERS as gameFolder (gameFolder.folder)}
				<button
					type="button"
					class="system"
					class:is-shown={gameFolder === shownFolder}
					aria-pressed={gameFolder === shownFolder}
					onclick={() => {
						shownFolder = gameFolder;
					}}
				>
					{t(gameFolder.system)}
				</button>
			{/each}
		</span>
	</p>
	<div class="folder">
		<GameFolder gameFolder={shownFolder} />
	</div>
	<p class="foot">{t('game-folder-watched')}</p>
	<div class="visually-hidden" role="status">{folderCopy.heard}</div>
</div>

<style>
	/* A window over the page (popover, base.css), 440 pixels wide, against the right edge of the
	   header, 16 pixels in as its file. */
	.box {
		right: 16px;
		width: 440px;
		box-sizing: border-box;
		padding: 12px 16px 14px;
		background: var(--band-image), var(--shade-deep);
		color: var(--on-band);
		font-size: var(--size-note);
		line-height: 1.45;
		transform-origin: top right;
	}

	.head {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		margin: 0 0 8px;
		color: var(--on-band-weak);
		font-size: var(--size-fine);
		letter-spacing: 0.12em;
		text-transform: uppercase;
	}

	/* The switch of the system, its words without a box, the one shown in the colour of the text. */
	.systems {
		display: inline-flex;
		gap: 12px;
		letter-spacing: 0;
		text-transform: none;
	}

	.system {
		padding: 0;
		border: none;
		background: none;
		color: var(--on-band-weak);
		font: inherit;
		font-size: var(--size-note);
		cursor: pointer;
	}

	.system:hover,
	.system.is-shown {
		color: var(--on-band);
	}

	.system.is-shown {
		font-weight: 600;
	}

	/* The folder as in the FAQ, in the colours of the band. */
	.folder {
		margin-top: 8px;
		color: var(--on-band);
		--folder-weak: var(--on-band-weak);
		--folder-strong: var(--on-band);
		--folder-code-size: var(--size-fine);
	}

	.foot {
		margin: 10px 0 0;
		color: var(--on-band-weak);
	}
</style>
