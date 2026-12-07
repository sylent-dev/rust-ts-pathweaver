<!-- A heading of the foot of the site (specs.md, Window layout: the foot of the site), on a blade,
     after Exile Market: white capitals on a blade of the accent at 75 % in the shade of the foot, its
     bottom right corner cut by 10 px; the outline of the same blade behind it, 5 px right and down,
     the accent at 20 %. -->
<script lang="ts">
	interface Props {
		label: string;
	}

	let { label }: Props = $props();
</script>

<h2>{label}</h2>

<style>
	h2 {
		--cut: 10px;
		--offset: 5px;
		position: relative;
		isolation: isolate;
		display: inline-block;
		margin: 0;
		padding: 7px calc(12px + var(--cut)) 7px 10px;
		color: var(--highlight);
		font-size: var(--size-note);
		font-weight: 800;
		line-height: 1;
		letter-spacing: 0.1em;
		text-transform: uppercase;
	}

	h2::before,
	h2::after {
		content: '';
		position: absolute;
		inset: 0;
	}

	h2::before {
		z-index: -1;
		background: color-mix(in srgb, var(--accent) 75%, var(--site-foot));
		clip-path: polygon(0 0, 100% 0, calc(100% - var(--cut)) 100%, 0 100%);
	}

	h2::after {
		z-index: -2;
		background: color-mix(in srgb, var(--accent) 20%, transparent);
		transform: translate(var(--offset), var(--offset));
		clip-path: polygon(
			evenodd,
			0 0,
			100% 0,
			calc(100% - var(--cut)) 100%,
			0 100%,
			0 0,
			1px 1px,
			1px calc(100% - 1px),
			calc(100% - var(--cut) - 0.7px) calc(100% - 1px),
			calc(100% - 1.4px) 1px,
			1px 1px
		);
	}
</style>
