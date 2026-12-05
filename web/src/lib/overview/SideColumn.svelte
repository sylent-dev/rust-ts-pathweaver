<!-- The right column of the Overview (specs.md, Window layout; css/overview.css of the mock-up,
     2j): 330 pixels, a shade darker than the tree, on the graph paper of the page; what is new at
     the level, then the skills at the level in the room the drawer of the inventory leaves them at
     the bottom of the column. A snapshot, the same at every level, has no « New at N »: its skills
     start at the top (2k5). One card of a gem and one of a note for the column, as one for the page
     in the mock-up (js/note-hover.js), so that the notes of « New at N » and of the rows never show
     two cards at once. -->
<script lang="ts">
	import type { ReadBuild } from '#lib/core.ts';
	import InventoryDrawer from '#lib/inventory/InventoryDrawer.svelte';
	import type { GemOfLine } from '#lib/level/change-lines.ts';
	import { GemAndNoteCards } from '#lib/skills/gem-and-note-cards.svelte.ts';
	import PinnedGemAndNoteCards from '#lib/skills/PinnedGemAndNoteCards.svelte';
	import SkillRows from '#lib/skills/SkillRows.svelte';
	import NewAtLevel from './NewAtLevel.svelte';

	interface Props {
		build: Pick<ReadBuild, 'kept' | 'levels' | 'totals'>;
		/** The level shown. */
		level: number;
	}

	let { build, level }: Props = $props();

	/** The gem lit from its line of « New at N », at the level of that line. */
	let lit = $state<{ gem: GemOfLine; level: number }>();
	/** The gem lit, none once the level has moved from under its line. */
	const litGem = $derived(lit?.level === level ? lit.gem : undefined);

	let column = $state<HTMLElement>();
	const cards = new GemAndNoteCards();
</script>

<aside class="side graph-paper" bind:this={column}>
	{#if !build.levels.isSnapshot}
		<NewAtLevel
			{build}
			{level}
			light={(gem) => (lit = gem && { gem, level })}
			{column}
			noteCard={cards.note}
		/>
	{/if}
	<div class="skills-room">
		<SkillRows {build} {level} {litGem} {column} {cards} />
	</div>
	<div class="drawer-place">
		<InventoryDrawer {build} {level} {column} />
	</div>
</aside>
<PinnedGemAndNoteCards {cards} />

<style>
	.side {
		flex: none;
		width: 330px;
		box-sizing: border-box;
		padding: 12px 12px 12px 14px;
		display: flex;
		flex-direction: column;
		overflow: hidden;
		background: var(--side-column);
	}

	/* The room « New at N » leaves the skills: the rest of the height of the column. */
	.skills-room {
		flex: 1;
		min-height: 0;
	}

	/* At the bottom of the column, across it, over its padding. */
	.drawer-place {
		flex: none;
		margin: 0 -12px -12px -14px;
	}
</style>
