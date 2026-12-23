<!-- The name of a line of what changes at a level (specs.md, Window layout): the mark of its gem
     before it for a skill or a support (js/level-changes.js of the mock-up), the name in semi-bold,
     cut to fit, in the weak grey for what goes, the words after it (the weapon set of passives
     taken) and « unique » small after a unique; then the mark of the notes of its gem, never cut,
     which opens their card on hover (NoteMark.svelte; on a note set again, its sign is the mark);
     the window of « N changes » and « New at N » alike.

     Its custom property: --change-weak, the grey of what goes and of « unique », var(--weak). -->
<script lang="ts">
	import { loadedGameData, pageGameData } from '#lib/page/game-data.svelte.ts';
	import { t } from '#lib/i18n.ts';
	import GemMark from '#lib/skills/GemMark.svelte';
	import NoteMark from '#lib/notes/NoteMark.svelte';
	import { lookUpGem } from '#lib/skills/looked-up-gem.ts';
	import type { NoteMarkHover } from '#lib/notes/note-on-hover.ts';
	import type { ChangeLine } from './change-lines.ts';
	import { noteMarkPlace } from './line-notes-card.ts';

	interface Props {
		line: ChangeLine;
		/** What the mark of the notes of the line does on hover, when it is after the name. */
		noteMarkHover: NoteMarkHover;
	}

	let { line, noteMarkHover }: Props = $props();
</script>

<span class={['name', line.sign === 'gone' && 'is-gone']}>
	<span class="words">
		{#if line.gem !== undefined}<GemMark
				gem={lookUpGem(line.gem.id, pageGameData.state)}
				icon={loadedGameData(pageGameData.state)?.gemIcon(line.gem.id)}
			/>{/if}
		<b><bdi>{line.name}</bdi></b>
		{#if line.nameEnd !== undefined}{line.nameEnd}{/if}
		{#if line.isUnique === true}<span class="tag">{t('changes-unique')}</span>{/if}
	</span>
	<!-- Out of the words cut to fit, so that a name too long for its line never hides it. -->
	{#if noteMarkPlace(line) === 'name'}<span class="note-mark-place">
			<NoteMark {...noteMarkHover} />
		</span>{/if}
</span>

<style>
	.name {
		display: flex;
		align-items: baseline;
		min-width: 0;
		white-space: nowrap;
	}

	.words {
		min-width: 0;
		overflow: hidden;
		text-overflow: ellipsis;
	}

	.note-mark-place {
		flex: none;
	}

	b {
		font-weight: 600;
	}

	.is-gone {
		color: var(--change-weak, var(--weak));
	}

	.tag {
		margin-left: 4px;
		font-size: var(--size-fine);
		color: var(--change-weak, var(--weak));
	}
</style>
