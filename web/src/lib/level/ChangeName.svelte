<!-- The name of a line of what changes at a level (specs.md, Window layout): the mark of its gem
     before it for a skill or a support (js/level-changes.js of the mock-up), the name in semi-bold,
     cut to fit, in the weak grey for what goes, the mark of the notes of its gem after it, which
     opens their card on hover (NoteMark.svelte; on a note set again, its sign is the mark), the
     words after it (the weapon set of passives taken) and « unique » small after a unique; the
     window of « N changes » and « New at N » alike.

     Its custom property: --change-weak, the grey of what goes and of « unique », var(--weak). -->
<script lang="ts">
	import { pageGameData } from '#lib/page/game-data.svelte.ts';
	import { t } from '#lib/i18n.ts';
	import GemMark from '#lib/skills/GemMark.svelte';
	import NoteMark from '#lib/notes/NoteMark.svelte';
	import { lookUpGem } from '#lib/skills/looked-up-gem.ts';
	import type { ChangeLine } from './change-lines.ts';

	interface Props {
		line: ChangeLine;
		/** Opens the card of the notes of the line, from their mark. */
		onnoteenter: (event: PointerEvent) => void;
		/** Closes it once the pointer had its moment to reach it. */
		onnoteleave: () => void;
	}

	let { line, onnoteenter, onnoteleave }: Props = $props();
</script>

<span class={['name', line.sign === 'gone' && 'is-gone']}>
	{#if line.gem !== undefined}<GemMark gem={lookUpGem(line.gem.id, pageGameData.state)} />{/if}
	<b><bdi>{line.name}</bdi></b>
	{#if line.authorNotes !== undefined && line.sign !== 'note'}<NoteMark
			onpointerenter={onnoteenter}
			onpointerleave={onnoteleave}
		/>{/if}
	{#if line.nameEnd !== undefined}{line.nameEnd}{/if}
	{#if line.isUnique === true}<span class="tag">{t('changes-unique')}</span>{/if}
</span>

<style>
	.name {
		min-width: 0;
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}

	b {
		font-weight: 600;
	}

	.is-gone {
		color: var(--change-weak, var(--weak));
	}

	.tag {
		margin-left: 4px;
		font-size: 11px;
		color: var(--change-weak, var(--weak));
	}
</style>
