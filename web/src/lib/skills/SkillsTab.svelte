<!-- The Skills tab (specs.md, Window layout; js/skills-tab.js of the mock-up, K6, 2k): the skills
     at the level in the order of the file, each with its supports written out, where the right
     column of the Overview only has room for their marks. A card per skill (SkillCard.svelte), in
     three columns.
     As high as the Overview, it scrolls inside when its skills don't fit, on the graph paper of the
     blocks to its end; from a window of 1,600 pixels, four columns, 1,280 pixels at most, in the
     middle (2k4). -->
<script lang="ts">
	import type { ReadBuild } from '#lib/core.ts';
	import { pageGameData } from '#lib/page/game-data.svelte.ts';
	import { GemAndNoteCards } from './gem-and-note-cards.svelte.ts';
	import PinnedGemAndNoteCards from './PinnedGemAndNoteCards.svelte';
	import SkillCard from './SkillCard.svelte';
	import { skillRows } from './skill-rows.ts';

	interface Props {
		build: Pick<ReadBuild, 'kept'>;
		/** The level shown. */
		level: number;
	}

	let { build, level }: Props = $props();

	pageGameData.load().catch(() => undefined);

	// Apart from the rows, so that the game data, once there, name the gems without asking the
	// core again.
	const shown = $derived(build.kept.skillsAt(level));
	const rows = $derived(skillRows(shown, pageGameData.state));

	const cards = new GemAndNoteCards();
	cards.closeWhenChanged(() => rows);
</script>

<div class="skills-tab">
	<div class="cards graph-paper">
		{#each rows as row, index (index)}
			<SkillCard {row} {cards} {level} />
		{/each}
	</div>
</div>

<PinnedGemAndNoteCards {cards} />

<style>
	.skills-tab {
		height: var(--build-tab-height);
		overflow-y: auto;
		box-sizing: border-box;
		background: var(--side-column);
		scrollbar-width: thin;
	}

	/* The graph paper on the content rather than on the box that scrolls, so that it runs to its
	   end. */
	.cards {
		box-sizing: border-box;
		min-height: 100%;
		padding: 18px 20px 24px;
		columns: 3;
		column-gap: 28px;
		font-size: 13px;
		--gem-mark-margin: 0;
	}

	/* A wide window (2k4, from 1,600 pixels): four columns, 1,280 pixels at most, in the middle;
	   the graph paper to the edges. */
	@container window (width >= 1600px) {
		.cards {
			columns: 4;
			padding-inline: max(20px, calc((100% - 1280px) / 2));
		}
	}
</style>
