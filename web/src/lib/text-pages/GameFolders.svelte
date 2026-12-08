<!-- The folders of the game, in the FAQ (specs.md, Window layout: the FAQ; the owner, 2026-12-01):
     one a system, its name over it, semi-bold, without an icon; the folder on its block, the icon
     that copies it, its note (GameFolder.svelte); a screen reader hears « Folder copied » or
     « Copy failed ». -->
<script lang="ts">
	import { folderCopy } from '#lib/game-folders/folder-copy.svelte.ts';
	import GameFolder from '#lib/game-folders/GameFolder.svelte';
	import { GAME_FOLDERS } from '#lib/game-folders/game-folders.ts';
	import { t } from '#lib/i18n.ts';
</script>

<ul class="folders">
	{#each GAME_FOLDERS as gameFolder (gameFolder.folder)}
		<li>
			<span class="system">{t(gameFolder.system)}</span>
			<GameFolder {gameFolder} />
		</li>
	{/each}
</ul>
<div class="visually-hidden" role="status">{folderCopy.heard}</div>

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
</style>
