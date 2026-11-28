<!-- The warnings of a build, in its About tab (specs.md, Window layout: the About tab; Unknown and
     invalid entries; js/about-tab.js of the mock-up): « N warnings » in the yellow of the sticky
     note, the sentence over the parts, then by part a line a warning: the sticky note « ? », the
     name in semi-bold (the end of an id, its whole id in its tooltip; a gem the game data know by
     the name of the game), what carries it in the weak grey, at the right its levels, and, when a
     line has one, the reason of each line at its end, what follows from it in its tooltip. Each
     name written by a stranger isolated from its direction (`<bdi>`): an id may hold the marks
     that turn a text. The About tab draws it only when the build has a warning. -->
<script lang="ts">
	import { t } from '#lib/i18n.ts';
	import UnknownMark from './UnknownMark.svelte';
	import { WARNINGS_PANEL_ID, type WarningsPanelContent } from './warning-lines.ts';

	interface Props {
		/** The warnings of the build, one at least. */
		content: WarningsPanelContent;
	}

	let { content }: Props = $props();
</script>

<section id={WARNINGS_PANEL_ID} class="warnings" aria-labelledby="warnings-title">
	<h3 id="warnings-title" class="title">
		{t('warnings-title', { count: content.warningCount })}
	</h3>
	<p class="intro">{content.intro}</p>
	{#each content.partsWithWarnings as { part, lines } (part)}
		<h4 class="part">{t(`warnings-part-${part}`, { count: lines.length })}</h4>
		<ul class="lines">
			{#each lines as line, index (index)}
				<li class="line">
					<UnknownMark tooltip={line.markTooltip} />
					<span class={['name', line.isNameCut && 'is-cut']} title={line.wholeIdOfName}
						><bdi>{line.name}</bdi>{#if line.isNameCut}…{/if}</span
					>
					{#if line.carrier !== undefined}
						<span class="carrier"
							>{line.carrier.before}{#if line.carrier.strangerName !== undefined}<bdi
									>{line.carrier.strangerName}</bdi
								>{/if}{line.carrier.after}</span
						>
					{/if}
					{#if line.rightColumnWords !== undefined}
						<span class="right-column">{line.rightColumnWords}</span>
					{/if}
					{#if content.someLineHasAReason}
						<span class="reason" title={line.reason?.consequence}>{line.reason?.words ?? ''}</span>
					{/if}
				</li>
			{/each}
		</ul>
	{/each}
</section>

<style>
	/* Scrolled to from « N warnings » of the header, a little under the top of the tab. */
	.warnings {
		scroll-margin-top: 16px;
	}

	.title {
		margin: 0 0 8px;
		color: var(--unknown-note);
		font-family: var(--font-title);
		font-size: 14px;
		font-weight: var(--title-weight);
		letter-spacing: var(--title-spacing);
		text-transform: var(--title-transform);
	}

	.intro {
		margin: 0 0 8px;
		color: var(--weak);
		font-size: 12px;
	}

	.part {
		margin: 10px 0 4px;
		color: var(--on-band-weak);
		font-size: 10.5px;
		font-weight: 700;
		letter-spacing: 0.08em;
		text-transform: uppercase;
	}

	.lines {
		margin: 0;
		padding: 0;
		list-style: none;
	}

	/* A line on one line, each of its words cut by an ellipsis when it runs out of room. */
	.line {
		display: flex;
		align-items: center;
		gap: 8px;
		min-height: 24px;
		font-size: 12.5px;
		white-space: nowrap;
	}

	.line > span:not(:first-child) {
		overflow: hidden;
		text-overflow: ellipsis;
	}

	.name {
		font-weight: 600;
	}

	/* The start of an id too long, 5em at least: always 200 bytes, it gives way before what
	   follows it, which says what it is. */
	.name.is-cut {
		flex: 0 100 auto;
		min-width: 5em;
		max-width: 16em;
	}

	.carrier,
	.right-column,
	.reason {
		color: var(--weak);
	}

	.right-column {
		flex: none;
		margin-left: auto;
		font-size: 11.5px;
	}

	/* At the end of the line, empty for an unknown id. */
	.reason {
		flex: none;
		min-width: 8.2em;
		font-size: 11.5px;
		text-align: right;
	}

	/* The reason pushed to the right when the line has no right column. */
	.carrier + .reason,
	.name + .reason {
		margin-left: auto;
	}
</style>
