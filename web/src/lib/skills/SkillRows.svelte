<!-- The skills of the right column of the Overview (specs.md, Window layout; js/side-skills.js of
     the mock-up, 2j2): the title Skills, which leads to the Skills tab, then a row per skill that
     applies at the level, in the order of the file: the mark of its gem, its name, and the marks
     of its supports at the right, in the order of the file; the skill a spirit gem triggers in a
     row of its own under it, after « ↳ ». -->
<script lang="ts">
	import type { ReadBuild } from '#lib/core.ts';
	import { t } from '#lib/i18n.ts';
	import { shownTab } from '#lib/page/build-tab.svelte.ts';
	import { pageGameData } from '#lib/page/game-data.svelte.ts';
	import GemMark from './GemMark.svelte';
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
	const rows = $derived.by(() => {
		const state = pageGameData.state;
		return skillRows(shown, state.kind === 'loaded' ? state.gameData : undefined);
	});
</script>

<h2 class="title">
	<button type="button" class="link" onclick={() => shownTab.show('skills')}>
		<span class="link-words">{t('tab-skills')}</span>
	</button>
</h2>
<ul class="skills">
	{#each rows as row, index (index)}
		<li class="skill">
			<span class="skill-gem"><GemMark gem={row.skill.gem} /></span>
			<span class="name">{row.skill.name}</span>
			<span class="supports">
				{#each row.supports as support, supportIndex (supportIndex)}
					<span class="support-gem" role="img" aria-label={support.name}>
						<GemMark gem={support.gem} />
					</span>
				{/each}
			</span>
		</li>
		{#each row.triggered as triggered, triggeredIndex (triggeredIndex)}
			<li class="skill is-triggered">
				<span class="hook" aria-hidden="true">↳</span>
				<span class="skill-gem"><GemMark gem={triggered.gem} /></span>
				<span class="name">{triggered.name}</span>
			</li>
		{/each}
	{/each}
</ul>

<style>
	.title {
		margin: 16px 0 8px 4px;
		font-family: var(--font-title);
		font-size: 15px;
		font-weight: var(--title-weight);
		letter-spacing: var(--title-spacing);
		text-transform: var(--title-transform);
	}

	/* A link of the column to a tab of the build (the owner, 2026-11-20): in the colour of its
	   words, the accent and a line swept under them on hover. */
	.link {
		padding: 0;
		border: 0;
		background: none;
		color: inherit;
		font: inherit;
		letter-spacing: inherit;
		cursor: pointer;
	}

	.link-words {
		position: relative;
	}

	.link-words::after {
		content: '';
		position: absolute;
		left: 0;
		right: 0;
		bottom: -3px;
		height: 2px;
		background: currentColor;
		transform: scaleX(0);
		transform-origin: 0;
	}

	.link:hover {
		color: var(--accent);
	}

	.link:hover .link-words::after {
		animation: link-sweep 500ms both;
	}

	@keyframes link-sweep {
		to {
			transform: scaleX(1);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.link:hover .link-words::after {
			animation: none;
			transform: scaleX(1);
		}
	}

	.skills {
		margin: 0;
		padding: 0 0 0 4px;
		list-style: none;
	}

	.skill {
		display: flex;
		align-items: center;
		min-height: 22px;
		font-size: 13px;
		--gem-mark-margin: 0;
	}

	.skill-gem {
		display: inline-flex;
		margin-right: 8px;
		/* A quarter of a pixel down against its name (the owner, 2026-11-20, on their screen), to
		   tune again at every zoom (docs/backlog.md). */
		--gem-mark-top: 0.25px;
	}

	.name {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
		cursor: default;
	}

	.supports {
		display: inline-flex;
		align-items: center;
		gap: 4px;
		margin-left: auto;
		padding-left: 8px;
	}

	/* The sticky note of a support the game data don't know: 10 pixels, 2 up against the marks
	   beside it (tuned by the owner on their screen, 2026-11-20). */
	.support-gem {
		display: inline-flex;
		--unknown-mark-size: 10px;
		--unknown-mark-margin: 0;
		--unknown-mark-top: -2px;
		--unknown-mark-font-size: 8px;
	}

	/* The skill a spirit gem triggers, indented under it. */
	.skill.is-triggered {
		padding-left: 4px;
		font-size: 12.5px;
	}

	.hook {
		margin-right: 5px;
		color: var(--weak);
		font-size: 12px;
	}
</style>
