<!-- The panel of the passive tree (specs.md, Window layout, the tree; js/overview.js of the
     mock-up, treePanel): the tree in the shade of the level band, on the graph paper of the
     blocks, in the whole room its parent gives it, beside the right column of the Overview and
     alone on the Tree tab, its controls over it, the build fitted above their bar: the tree of the
     build shown, at its level, over the portrait of its ascendancy; on hover, the card of a passive
     beside it, the same card from one passive to the next, closed at once when the pointer leaves
     the passive, the pointer going through it to the passives it covers (5c8, the owner,
     2026-12-07), and once the tree moves under the pointer or the level or the build changes;
     the field of the search over its top left, which counts the passives found; the panel of the
     stats of the passives over its right, once Stats opens it.
     Empty while the game data load, and when they couldn't.
     Its parent may draw its right edge (--tree-panel-edge, none by default): the line between the
     tree and the column of the Overview. -->
<script lang="ts">
	import { CardOnHover } from '#lib/cards/card-on-hover.svelte.ts';
	import { besidePassive } from '#lib/cards/card-placement.ts';
	import PinnedCard from '#lib/cards/PinnedCard.svelte';
	import type { ReadBuild, TreeAtLevel } from '#lib/core.ts';
	import type { PortraitSide } from '#lib/game-data/format.ts';
	import { loadedGameData, pageGameData } from '#lib/page/game-data.svelte.ts';
	import { statsPanel } from '#lib/page/stats-panel.svelte.ts';
	import { treeSearch } from '#lib/page/tree-search.svelte.ts';
	import { shownWeaponSet } from '#lib/page/weapon-set.svelte.ts';
	import PassiveCard from './PassiveCard.svelte';
	import { foundCounts, passivesFound } from './passive-search.ts';
	import { statsAtLevel } from './passive-stats.ts';
	import PassiveStatsPanel from './PassiveStatsPanel.svelte';
	import { takenAtLevelOf } from './taken-at-level.ts';
	import type { PlacedPassiveCard } from './passive-on-hover.ts';
	import type { PassiveOnThePage } from './tree-hover.ts';
	import TreeCanvas from './TreeCanvas.svelte';
	import TreeControls, { BOTTOM_BAR_PIXELS } from './TreeControls.svelte';
	import TreeSearchField from './TreeSearchField.svelte';

	interface Props {
		build: Pick<ReadBuild, 'kept' | 'ascendancy' | 'levels'>;
		/** The level shown. */
		level: number;
	}

	let { build, level }: Props = $props();

	/**
	 * The side of the portrait under the tree: the largest, about 300 pixels across in the
	 * Overview (specs.md, Passive tree), more in the Tree tab and once zoomed.
	 */
	const PORTRAIT_SIDE: PortraitSide = 520;

	pageGameData.startLoad();

	const gameData = $derived(loadedGameData(pageGameData.state));
	const tree = $derived(gameData?.passiveTree);
	const portraitAddress = $derived(
		build.ascendancy === undefined ? undefined : gameData?.portrait(build.ascendancy, PORTRAIT_SIDE)
	);
	/**
	 * The build kept in the core, the same object while the build is shown: what depends on it
	 * isn't read again when the list of the open builds changes around it.
	 */
	const kept = $derived(build.kept);
	/** What the tree draws for the build, read once for the build and the tree. */
	const drawn = $derived(tree === undefined ? undefined : kept.drawnTree(tree.kept));
	const atLevel = $derived(tree === undefined ? undefined : kept.treeAt(tree.kept, level));
	/** How the build takes each passive drawn at the level: what the canvas draws, and the card says. */
	const takenAtLevel = $derived(
		drawn === undefined || atLevel === undefined ? undefined : takenAtLevelOf(drawn, atLevel)
	);

	/** The passives the text of the page finds among those drawn; none while it searches nothing. */
	const found = $derived(
		gameData === undefined || drawn === undefined
			? undefined
			: passivesFound(drawn.passives, gameData.passiveText, treeSearch.typed)
	);
	/** How many passives it finds in the build and in the tree, which its field says. */
	const counts = $derived(
		found === undefined || takenAtLevel === undefined ? undefined : foundCounts(found, takenAtLevel)
	);

	/** The stats of the passives taken at a level, in the weapon set shown. */
	function statsAt(passives: TreeAtLevel['passives']) {
		return gameData === undefined || drawn === undefined
			? undefined
			: statsAtLevel(passives, shownWeaponSet.current, drawn.passives, gameData.passiveText);
	}

	/** The stats at the level, read only while their panel is open. */
	const stats = $derived(
		statsPanel.isOpen && atLevel !== undefined ? statsAt(atLevel.passives) : undefined
	);
	/**
	 * The lines of the level before, which those changed are found by: none at the lowest level
	 * of the build, which nothing comes before.
	 */
	const linesBefore = $derived(
		stats === undefined || tree === undefined || level <= build.levels.lowest
			? undefined
			: statsAt(kept.treeAt(tree.kept, level - 1).passives)?.lines
	);

	/** The canvas the controls zoom, none while it isn't shown. */
	let treeCanvas = $state<TreeCanvas>();

	const passiveCard = new CardOnHover<PlacedPassiveCard>();
	// What carried it may now be another passive, in another state: the level moved, or the build.
	passiveCard.closeWhenChanged(() => atLevel);

	/**
	 * Opens the card of the passive under the pointer, asking the core for it once the pointer
	 * reaches another passive, never at each move over the same; off every passive, it closes at
	 * once.
	 */
	function showPassiveCard(hovered: PassiveOnThePage | undefined): void {
		if (
			hovered === undefined ||
			tree === undefined ||
			drawn === undefined ||
			takenAtLevel === undefined
		) {
			passiveCard.close();
			return;
		}
		const { drawnPlace, passiveBox, treeBox } = hovered;
		if (passiveCard.isOpen && passiveCard.content?.drawnPlace === drawnPlace) {
			// The card already shows it.
			return;
		}
		const passive = drawn.passives[drawnPlace];
		if (passive === undefined) {
			passiveCard.close();
			return;
		}
		passiveCard.open({
			drawnPlace,
			passive,
			onItsCard: kept.passiveOnItsCard(tree.kept, drawnPlace, level),
			weaponSets: takenAtLevel[drawnPlace]?.weaponSets,
			position: (card, window) => besidePassive(passiveBox, treeBox, card, window)
		});
	}
</script>

<div class="tree-panel graph-paper">
	{#if tree !== undefined && drawn !== undefined && atLevel !== undefined && takenAtLevel !== undefined}
		<TreeCanvas
			{tree}
			{drawn}
			{takenAtLevel}
			{portraitAddress}
			shownSet={shownWeaponSet.current}
			{found}
			coveredBottomPixels={BOTTOM_BAR_PIXELS}
			onpassivehover={showPassiveCard}
			ontreemoved={() => passiveCard.close()}
			bind:this={treeCanvas}
		/>
		<TreeControls
			pointsSpent={atLevel.pointsSpent}
			onzoomout={() => treeCanvas?.zoomByAClick('out')}
			onzoomin={() => treeCanvas?.zoomByAClick('in')}
			onfit={() => treeCanvas?.fit()}
		/>
		<TreeSearchField {counts} />
		{#if stats !== undefined}
			<PassiveStatsPanel {stats} {linesBefore} {level} weaponSet={shownWeaponSet.current} />
		{/if}
	{/if}
</div>

<PinnedCard card={passiveCard} takesThePointer={false}>
	{#snippet children(passiveOnHover)}
		<PassiveCard card={passiveOnHover} />
	{/snippet}
</PinnedCard>

<style>
	/* The box its canvas fills. */
	.tree-panel {
		position: relative;
		flex: 1;
		min-width: 0;
		background: var(--tree-surface);
		border-right: var(--tree-panel-edge, none);
	}
</style>
