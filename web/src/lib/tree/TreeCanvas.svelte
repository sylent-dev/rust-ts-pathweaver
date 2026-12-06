<!-- The canvas of the passive tree (specs.md, Passive tree, and Window layout, the tree;
     js/tree-game.js of the mock-up): the tree of the game drawn in the whole box of its parent,
     framed whole when it first shows, dragged with the pointer and zoomed with the wheel around
     it. Its view (tree-view.ts) and its drawing (tree-drawing.ts) hold its rules; it sizes its
     canvas to the pixels of the screen, loads the sheets of the art and draws at most once per
     frame of the screen. -->
<script lang="ts">
	import type { TreeOfTheGame } from '#lib/game-data/game-data.ts';
	import { t } from '#lib/i18n.ts';
	import { dragged, type PointerPlace } from '#lib/page/pointer-drag.ts';
	import { loadSheetImages } from './sheet-images.ts';
	import { drawTree, type SheetImages, type TreeInk } from './tree-drawing.ts';
	import { treeInkAt } from './tree-ink.ts';
	import {
		type CanvasSize,
		draggedBy,
		type TreeView,
		viewFitting,
		zoomedView,
		zoomFactorOfWheel
	} from './tree-view.ts';

	interface Props {
		/** The passive tree of the game data. */
		tree: TreeOfTheGame;
	}

	let { tree }: Props = $props();

	/** The canvas, null while it isn't drawn: Svelte sets it back to null when it is taken away. */
	let canvas = $state<HTMLCanvasElement | null>(null);
	/** What the canvas draws with, once it has a box: its context, its size, the ink of the style. */
	let surface: { context: CanvasRenderingContext2D; size: CanvasSize; ink: TreeInk } | undefined;
	/** None until the canvas has a box to fit the tree in. */
	let view: TreeView | undefined;
	/** None until the sheets have loaded. */
	let art: SheetImages | undefined;
	/** The frame of the screen a drawing waits for, none when nothing has changed. */
	let frame: number | undefined;
	/** Where the pointer that drags the tree last was, none while nothing drags it. */
	let draggedFrom: PointerPlace | undefined;

	/** Draws the tree as it is now. */
	function draw(): void {
		if (surface !== undefined && view !== undefined) {
			drawTree(surface.context, { tree, art, ink: surface.ink }, view, surface.size);
		}
	}

	/** Asks for a drawing at the next frame of the screen, one whatever the number of calls. */
	function drawAtNextFrame(): void {
		frame ??= requestAnimationFrame(() => {
			frame = undefined;
			draw();
		});
	}

	/**
	 * Sizes the canvas to its box in the pixels of the screen, and draws it at once: a canvas
	 * given a size is emptied. The first box frames the whole tree.
	 */
	function resize(element: HTMLCanvasElement): void {
		const size = { widthPixels: element.clientWidth, heightPixels: element.clientHeight };
		const context = element.getContext('2d');
		if (context === null || size.widthPixels === 0 || size.heightPixels === 0) {
			return;
		}
		element.width = Math.round(size.widthPixels * devicePixelRatio);
		element.height = Math.round(size.heightPixels * devicePixelRatio);
		context.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
		surface = { context, size, ink: treeInkAt(element) };
		view ??= viewFitting(tree.drawn.passives, size);
		draw();
	}

	$effect(() => {
		const element = canvas;
		if (element === null) {
			return;
		}
		// The tree drawn, read here so that another one is framed and drawn in its turn.
		const { sheetAddresses } = tree;
		view = undefined;
		art = undefined;
		let isStillShown = true;
		loadSheetImages(sheetAddresses).then(
			(images) => {
				if (isStillShown) {
					art = images;
					drawAtNextFrame();
				}
			},
			(error: unknown) => {
				// The tree stays drawn as the shapes of the style.
				console.error('tree: the sheets of the passives could not load', error);
			}
		);
		const observer = new ResizeObserver(() => resize(element));
		observer.observe(element);
		return () => {
			isStillShown = false;
			observer.disconnect();
			surface = undefined;
			if (frame !== undefined) {
				cancelAnimationFrame(frame);
				frame = undefined;
			}
		};
	});

	/** The drag of the tree, its handlers set once (pointer-drag.ts). */
	const dragOfTree = dragged({
		start(place) {
			draggedFrom = { clientX: place.clientX, clientY: place.clientY };
		},
		move({ clientX, clientY }) {
			if (draggedFrom === undefined || view === undefined) {
				return;
			}
			view = draggedBy(view, {
				xPixels: clientX - draggedFrom.clientX,
				yPixels: clientY - draggedFrom.clientY
			});
			draggedFrom = { clientX, clientY };
			drawAtNextFrame();
		},
		drop() {
			draggedFrom = undefined;
		},
		abandon() {
			draggedFrom = undefined;
		}
	});

	/** Zooms at once around the pointer, the page under the tree not scrolling. */
	function zoomWithWheel(event: WheelEvent): void {
		event.preventDefault();
		if (surface === undefined || view === undefined) {
			return;
		}
		view = zoomedView(view, surface.size, {
			factor: zoomFactorOfWheel(event),
			around: { xPixels: event.offsetX, yPixels: event.offsetY }
		});
		drawAtNextFrame();
	}
</script>

<!-- Its words are what a screen reader says of it, in place of its drawing. -->
<canvas class="canvas" bind:this={canvas} onwheel={zoomWithWheel} {@attach dragOfTree}>
	{t('tree-label')}
</canvas>

<style>
	/* A touch screen leaves the gesture to the drag (pointer-drag.ts). */
	.canvas {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		cursor: grab;
		touch-action: none;
	}

	.canvas:active {
		cursor: grabbing;
	}
</style>
