<!-- The right column of the Overview (specs.md, Window layout; css/overview.css of the mock-up,
     2j): 330 pixels, a shade darker than the tree, on the graph paper of the page; the skills at
     the level for now, what is new at the level above them (4j2) and the inventory under them (6)
     to come. -->
<script lang="ts">
	import type { ReadBuild } from '#lib/core.ts';
	import SkillRows from '#lib/skills/SkillRows.svelte';

	interface Props {
		build: Pick<ReadBuild, 'kept'>;
		/** The level shown. */
		level: number;
	}

	let { build, level }: Props = $props();
</script>

<aside class="side graph-paper">
	<SkillRows {build} {level} />
</aside>

<style>
	.side {
		flex: none;
		width: 330px;
		box-sizing: border-box;
		padding: 12px 12px 12px 14px;
		overflow: hidden;
		background: var(--side-column);
	}
</style>
