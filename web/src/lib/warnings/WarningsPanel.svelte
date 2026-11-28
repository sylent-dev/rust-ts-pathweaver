<!-- The warnings of a build, in its About tab (specs.md, Window layout: the About tab; Unknown and
     invalid entries; js/about-tab.js of the mock-up): « N warnings » in the yellow of the sticky
     note, the sentence over the parts, then by part a line a warning: the sticky note « ? », the
     name in semi-bold (the end of an id, its whole id in its tooltip; a gem the game data know by
     the name of the game), what carries it or what it is in the weak grey, at the right its
     levels or a count, and, when a line has one, the reason of each line at its end, what follows
     from it in its tooltip. Each name written by a stranger isolated from its direction (`<bdi>`):
     an id may hold the marks that turn a text. The About tab draws it when the build has a
     warning, or when the game data couldn't load. It takes the focus when « N warnings » of the
     header leads to it. -->
<script lang="ts">
	import { t } from '#lib/i18n.ts';
	import WarningMark from './WarningMark.svelte';
	import {
		WARNINGS_PANEL_ID,
		type WarningsPanelContent,
		type WordsAroundStrangerName
	} from './warning-lines.ts';

	interface Props {
		/** The warnings of the build, one at least. */
		content: WarningsPanelContent;
	}

	let { content }: Props = $props();
</script>

<!-- Words in the weak grey after the name, the name of a stranger among them isolated. -->
{#snippet wordsAroundStrangerName(className: string, words: WordsAroundStrangerName)}
	<span class={['words-after-name', className]}
		>{words.before}{#if words.strangerName !== undefined}<bdi>{words.strangerName}</bdi
			>{/if}{words.after}</span
	>
{/snippet}

<section id={WARNINGS_PANEL_ID} class="warnings" aria-labelledby="warnings-title" tabindex="-1">
	<h3 id="warnings-title" class="title">
		{t('warnings-title', { count: content.warningCount })}
	</h3>
	<p class="intro">{content.intro}</p>
	{#each content.partsWithWarnings as { part, lines } (part)}
		<h4 class="part">{t(`warnings-part-${part}`, { count: lines.length })}</h4>
		<ul class="lines">
			{#each lines as line, index (index)}
				<li class="line">
					<WarningMark tooltip={line.markTooltip} />
					<span class={['name', line.isNameCut && 'is-cut']} title={line.wholeIdOfName}
						><bdi>{line.name}</bdi>{#if line.isNameCut}…{/if}</span
					>
					{#if line.whatCarriesIt !== undefined}
						{@render wordsAroundStrangerName('what-carries-it', line.whatCarriesIt)}
					{/if}
					{#if line.whatItIs !== undefined}
						{@render wordsAroundStrangerName('what-it-is', line.whatItIs)}
					{/if}
					{#if line.levelsOrCountWords !== undefined}
						<span class="levels-or-count">{line.levelsOrCountWords}</span>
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
	/* Scrolled to from « N warnings » of the header, a little under the top of the tab, and given
	   the focus, without a ring: the keyboard goes on from its lines. */
	.warnings {
		scroll-margin-top: 16px;
		outline: none;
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

	.words-after-name,
	.levels-or-count,
	.reason {
		color: var(--weak);
	}

	.levels-or-count {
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
	.words-after-name + .reason,
	.name + .reason {
		margin-left: auto;
	}
</style>
