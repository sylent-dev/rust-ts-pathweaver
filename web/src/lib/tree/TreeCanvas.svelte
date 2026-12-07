<!-- The canvas of the passive tree (specs.md, Passive tree, and Window layout, the tree;
     js/tree-game.js and js/tree-motion.js of the mock-up): the tree of a build at a level drawn in
     the whole box of its parent over the portrait of its ascendancy once it has loaded, drawn
     again when the level changes, the links of the weapon set shown strong, the two sets swapping
     their strength when another is shown; framed on the passives of the build when it first shows
     (whole for a build that takes none), dragged with the pointer and zoomed with the wheel around
     it, at once; zoomed by − and + and framed again by its controls, gliding; every motion at once
     when the system asks for less motion; a drag or the wheel stops a glide where it is. It
     tells its parent the passive under the pointer, the cursor a hand over one, and when the
     tree moves under the pointer, which the card of a passive doesn't follow.
     Its view (tree-view.ts), its glide (tree-glide.ts), the switch of its sets
     (tree-set-switch.ts) and its drawing (tree-drawing.ts) hold its rules; it sizes its canvas to
     the pixels of the screen, loads the sheets of the art and the portrait, and draws at most once
     per frame of the screen. -->
<script lang="ts">
	import { untrack } from 'svelte';
	import type { DrawnTree, TreeAtLevel } from '#lib/core.ts';
	import type { TreeOfTheGame } from '#lib/game-data/game-data.ts';
	import { t } from '#lib/i18n.ts';
	import { asksForLessMotion } from '#lib/page/less-motion.svelte.ts';
	import { dragged, type PointerPlace } from '#lib/page/pointer-drag.ts';
	import type { WeaponSet } from '#lib/page/weapon-set.svelte.ts';
	import { artAtView, takenAtLevelOf } from './passive-looks.ts';
	import { drawTree } from './tree-drawing.ts';
	import { loadedImage, loadSheetImages, type SheetImages } from './tree-images.ts';
	import {
		FRAME_GLIDE_MILLISECONDS,
		type Glide,
		viewAlong,
		viewZoomedByAButton,
		ZOOM_GLIDE_MILLISECONDS,
		ZOOM_OF_A_BUTTON
	} from './tree-glide.ts';
	import { type TreeInk, treeInkAt } from './tree-ink.ts';
	import { passiveOnThePage, type PassiveOnThePage, passiveUnder } from './tree-hover.ts';
	import { hasEnded } from './tree-motion.ts';
	import {
		SET_SWITCH_MILLISECONDS,
		type SetStrengths,
		type SetSwitch,
		strengthsAlong,
		strengthsShowing
	} from './tree-set-switch.ts';
	import {
		type CanvasSize,
		draggedBy,
		type TreeView,
		placesOfTheBuild,
		viewFitting,
		zoomedView,
		zoomFactorOfWheel
	} from './tree-view.ts';

	interface Props {
		/** The passive tree of the game data: its sheets. */
		tree: Pick<TreeOfTheGame, 'sheets' | 'sheetAddresses'>;
		/** What the tree draws for the build. */
		drawn: DrawnTree;
		/** The passives of the build at the level. */
		atLevel: TreeAtLevel;
		/** The address of the portrait of the ascendancy of the build, none without one. */
		portraitAddress: string | undefined;
		/** The weapon set whose links are drawn strong. */
		shownSet: WeaponSet;
		/**
		 * Told the passive under the pointer as it moves over the canvas, none once it is off
		 * every passive or off the canvas.
		 */
		onpassivehover: (passive: PassiveOnThePage | undefined) => void;
		/** Told when a drag or the wheel moves the tree under the pointer. */
		ontreemoved: () => void;
	}

	let { tree, drawn, atLevel, portraitAddress, shownSet, onpassivehover, ontreemoved }: Props =
		$props();

	const takenAtLevel = $derived(takenAtLevelOf(drawn, atLevel));

	/** The canvas, null while it isn't drawn: Svelte sets it back to null when it is taken away. */
	let canvas = $state<HTMLCanvasElement | null>(null);
	/** What the canvas draws with, once it has a box: its context, its size, the ink of the style. */
	let surface: { context: CanvasRenderingContext2D; size: CanvasSize; ink: TreeInk } | undefined;
	/** None until the canvas has a box to fit the tree in. */
	let view: TreeView | undefined;
	/** The glide of the view under way, none when the view stays where it is. */
	let glide: Glide | undefined;
	/** The strengths of the links of each weapon set alone, none until the tree is first drawn. */
	let setStrengths: SetStrengths | undefined;
	/** The switch of the sets under way, none when their strengths stay as they are. */
	let setSwitch: SetSwitch | undefined;
	/** None until the sheets have loaded. */
	let art: SheetImages | undefined;
	/** The portrait of the ascendancy, none until it has loaded or without one. */
	let portrait: HTMLImageElement | undefined;
	/** The drawing asked for at the next frame of the screen, none when nothing has changed. */
	let drawingRequest: number | undefined;
	/** Where the pointer that drags the tree last was, none while nothing drags it. */
	let lastDragPlace: PointerPlace | undefined;
	/** Whether the pointer is on a passive, which the cursor shows. */
	let isOnAPassive = $state(false);

	/** Draws the tree as it is now. */
	function draw(): void {
		if (surface !== undefined && view !== undefined) {
			setStrengths ??= strengthsShowing(shownSet);
			drawTree(
				surface.context,
				{
					drawn,
					takenAtLevel,
					sheets: tree.sheets,
					art,
					portrait,
					ink: surface.ink,
					setStrengths
				},
				view,
				surface.size
			);
		}
	}

	/** Asks for a drawing at the next frame of the screen, one whatever the number of calls. */
	function drawAtNextFrame(): void {
		drawingRequest ??= requestAnimationFrame((nowMilliseconds) => {
			drawingRequest = undefined;
			moveAlongTheGlide(nowMilliseconds);
			moveAlongTheSetSwitch(nowMilliseconds);
			draw();
		});
	}

	/**
	 * Sets the view where its glide is at a frame of the screen, and asks for the next frame until
	 * the glide ends.
	 */
	function moveAlongTheGlide(nowMilliseconds: number): void {
		if (glide === undefined) {
			return;
		}
		view = viewAlong(glide, nowMilliseconds);
		if (hasEnded(glide, nowMilliseconds)) {
			glide = undefined;
		} else {
			drawAtNextFrame();
		}
	}

	/**
	 * Sets the strengths of the sets where their switch is at a frame of the screen, and asks for
	 * the next frame until the switch ends.
	 */
	function moveAlongTheSetSwitch(nowMilliseconds: number): void {
		if (setSwitch === undefined) {
			return;
		}
		setStrengths = strengthsAlong(setSwitch, nowMilliseconds);
		if (hasEnded(setSwitch, nowMilliseconds)) {
			setSwitch = undefined;
		} else {
			drawAtNextFrame();
		}
	}

	/** Glides from a view to another, at once when the system asks for less motion. */
	function glideBetween(from: TreeView, to: TreeView, durationMilliseconds: number): void {
		glide = {
			from,
			to,
			startMilliseconds: performance.now(),
			durationMilliseconds: asksForLessMotion.current ? 0 : durationMilliseconds
		};
		drawAtNextFrame();
	}

	/** The view that fits the passives of the build in the canvas. */
	function viewOfTheBuild(size: CanvasSize): TreeView {
		return viewFitting(placesOfTheBuild(drawn, atLevel), size);
	}

	/** Zooms by a click of − (`out`) or + (`in`), around the middle of the canvas. */
	export function zoomByAClick(way: 'in' | 'out'): void {
		if (surface === undefined || view === undefined) {
			return;
		}
		const factor = way === 'in' ? ZOOM_OF_A_BUTTON : 1 / ZOOM_OF_A_BUTTON;
		glideBetween(
			view,
			viewZoomedByAButton(view, surface.size, glide, factor),
			ZOOM_GLIDE_MILLISECONDS
		);
	}

	/** Frames the passives of the build again. */
	export function fit(): void {
		if (surface !== undefined && view !== undefined) {
			glideBetween(view, viewOfTheBuild(surface.size), FRAME_GLIDE_MILLISECONDS);
		}
	}

	/**
	 * Sizes the canvas to its box in the pixels of the screen, and draws it at once: a canvas
	 * given a size is emptied. The first box frames the passives of the build.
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
		view ??= viewOfTheBuild(size);
		draw();
	}

	$effect(() => {
		const element = canvas;
		if (element === null) {
			return;
		}
		let isStillShown = true;
		loadSheetImages(tree.sheetAddresses).then(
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
			if (drawingRequest !== undefined) {
				cancelAnimationFrame(drawingRequest);
				drawingRequest = undefined;
			}
		};
	});

	// The portrait of the ascendancy of the build, drawn once it has loaded.
	$effect(() => {
		portrait = undefined;
		if (portraitAddress === undefined) {
			return;
		}
		let isOfTheBuild = true;
		loadedImage(portraitAddress).then(
			(image) => {
				if (isOfTheBuild) {
					portrait = image;
					drawAtNextFrame();
				}
			},
			(error: unknown) => {
				// The tree stays drawn without it.
				console.error('tree: the portrait of the ascendancy could not load', error);
			}
		);
		return () => {
			isOfTheBuild = false;
		};
	});

	// Another weapon set shown: the two sets swap their strength from where they are, at once when
	// the system asks for less motion; a tree not drawn yet is first drawn with it shown.
	$effect(() => {
		// Read before the guard: an effect follows only what it read at its last run, and a tree
		// not drawn yet must still follow the set.
		const to = strengthsShowing(shownSet);
		if (setStrengths === undefined) {
			return;
		}
		setSwitch = {
			from: setStrengths,
			to,
			startMilliseconds: performance.now(),
			durationMilliseconds: untrack(() => asksForLessMotion.current) ? 0 : SET_SWITCH_MILLISECONDS
		};
		drawAtNextFrame();
	});

	// The tree of another level, or of another build, drawn at the next frame.
	$effect(() => {
		void takenAtLevel;
		drawAtNextFrame();
	});

	/** The drag of the tree, its handlers set once (pointer-drag.ts). */
	const dragOfTree = dragged({
		start(place) {
			glide = undefined;
			lastDragPlace = { clientX: place.clientX, clientY: place.clientY };
		},
		move({ clientX, clientY }) {
			if (lastDragPlace === undefined || view === undefined) {
				return;
			}
			view = draggedBy(view, {
				xPixels: clientX - lastDragPlace.clientX,
				yPixels: clientY - lastDragPlace.clientY
			});
			lastDragPlace = { clientX, clientY };
			ontreemoved();
			drawAtNextFrame();
		},
		drop() {
			lastDragPlace = undefined;
		},
		abandon() {
			lastDragPlace = undefined;
		}
	});

	/**
	 * Zooms at once around the pointer, the page under the tree not scrolling, a glide stopped
	 * where it is.
	 */
	function zoomWithWheel(event: WheelEvent): void {
		event.preventDefault();
		if (surface === undefined || view === undefined) {
			return;
		}
		glide = undefined;
		view = zoomedView(view, surface.size, {
			factor: zoomFactorOfWheel(event),
			around: { xPixels: event.offsetX, yPixels: event.offsetY }
		});
		ontreemoved();
		drawAtNextFrame();
	}

	/** Tells the passive under the pointer, none while a button is held: the tree is dragged. */
	function hoverWithPointer(event: PointerEvent): void {
		if (event.buttons !== 0 || canvas === null || surface === undefined || view === undefined) {
			return;
		}
		const passivesDrawn = {
			drawn,
			takenAtLevel,
			art: artAtView(tree.sheets, art !== undefined, view)
		};
		const passive = passiveUnder(passivesDrawn, view, surface.size, {
			xPixels: event.offsetX,
			yPixels: event.offsetY
		});
		isOnAPassive = passive !== undefined;
		onpassivehover(
			passive === undefined ? undefined : passiveOnThePage(passive, canvas.getBoundingClientRect())
		);
	}

	/** Tells that the pointer is off every passive once it leaves the canvas. */
	function leaveWithPointer(): void {
		isOnAPassive = false;
		onpassivehover(undefined);
	}
</script>

<!-- Its words are what a screen reader says of it, in place of its drawing. -->
<canvas
	class={['canvas', isOnAPassive && 'is-on-a-passive']}
	bind:this={canvas}
	onwheel={zoomWithWheel}
	onpointermove={hoverWithPointer}
	onpointerleave={leaveWithPointer}
	{@attach dragOfTree}
>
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

	/* A hand over a passive, which shows a card. */
	.canvas.is-on-a-passive {
		cursor: pointer;
	}

	.canvas:active {
		cursor: grabbing;
	}
</style>
