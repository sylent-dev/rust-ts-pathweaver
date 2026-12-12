<!-- The canvas of the passive tree (specs.md, Passive tree, and Window layout, the tree;
     js/tree-game.js and js/tree-motion.js of the mock-up): the tree of a build at a level drawn in
     the whole box of its parent over the portrait of its ascendancy once it has loaded, drawn
     again when the level changes, the links of the weapon set shown strong, the two sets swapping
     their strength when another is shown; fitted to the passives of the build when it first shows
     (whole for a build that takes none), dragged with the pointer and zoomed with the wheel around
     it, at once; zoomed by − and + and fitted again by its controls, gliding; every motion at once
     when the system asks for less motion; a drag or the wheel stops a glide where it is. It
     tells its parent the passive under the pointer, the cursor a hand over one, and when the
     tree moves under the pointer, which the card of a passive doesn't follow. While the page
     searches the tree, the passives found over a veil, the rings of those the build takes on a
     canvas of their own over it, whose strength alone pulses, so that the pulse never draws the
     tree again; still when the system asks for less motion.
     Its view and its motions (tree-in-motion.ts) and its drawing (tree-drawing.ts) hold its
     rules; it sizes its canvas to the pixels of the screen, loads the sheets of the art and the
     portrait, and draws at most once per frame of the screen. -->
<script lang="ts">
	import { untrack } from 'svelte';
	import type { DrawnTree } from '#lib/core.ts';
	import type { TreeOfTheGame } from '#lib/game-data/game-data.ts';
	import { t } from '#lib/i18n.ts';
	import { asksForLessMotion } from '#lib/page/less-motion.svelte.ts';
	import { dragged, type PointerPlace } from '#lib/page/pointer-drag.ts';
	import type { WeaponSet } from '#lib/page/weapon-set.svelte.ts';
	import { artAtView } from './passive-looks.ts';
	import type { TakenAtLevel } from './taken-at-level.ts';
	import { drawFoundRings, drawTree } from './tree-drawing.ts';
	import { loadedImage, loadSheetImages, type SheetImages } from './tree-images.ts';
	import {
		FIT_GLIDE_MILLISECONDS,
		ZOOM_GLIDE_MILLISECONDS,
		ZOOM_OF_A_BUTTON
	} from './tree-glide.ts';
	import { TreeInMotion } from './tree-in-motion.ts';
	import { type TreeInk, treeInkAt } from './tree-ink.ts';
	import { passiveOnThePage, type PassiveOnThePage, passiveUnder } from './tree-hover.ts';
	import type { Motion } from './tree-motion.ts';
	import { SET_SWITCH_MILLISECONDS, strengthsShowing } from './tree-set-switch.ts';
	import {
		type CanvasSize,
		type TreeView,
		placesOfTheBuild,
		viewFitting,
		zoomFactorOfWheel
	} from './tree-view.ts';

	interface Props {
		/** The passive tree of the game data: its sheets. */
		tree: Pick<TreeOfTheGame, 'sheets' | 'sheetAddresses'>;
		/** What the tree draws for the build. */
		drawn: DrawnTree;
		/** How the build takes each passive drawn at the level, by its place among them. */
		takenAtLevel: TakenAtLevel;
		/** The address of the portrait of the ascendancy of the build, none without one. */
		portraitAddress: string | undefined;
		/** The weapon set whose links are drawn strong. */
		shownSet: WeaponSet;
		/**
		 * The places of the passives the search of the page finds among those drawn, drawn over a
		 * veil; none while it searches nothing, by default.
		 */
		found?: ReadonlySet<number>;
		/**
		 * The height of what its parent lays over the bottom of the canvas (the bar of the
		 * controls), which the view fitted to the build leaves clear; none by default.
		 */
		coveredBottomPixels?: number;
		/**
		 * Told the passive under the pointer as it moves over the canvas, none once it is off
		 * every passive or off the canvas.
		 */
		onpassivehover: (passive: PassiveOnThePage | undefined) => void;
		/** Told when a drag or the wheel moves the tree under the pointer. */
		ontreemoved: () => void;
	}

	let {
		tree,
		drawn,
		takenAtLevel,
		portraitAddress,
		shownSet,
		found,
		coveredBottomPixels = 0,
		onpassivehover,
		ontreemoved
	}: Props = $props();

	/** The canvas, null while it isn't drawn: Svelte sets it back to null when it is taken away. */
	let canvas = $state<HTMLCanvasElement | null>(null);
	/** The canvas of the rings of the passives found, over the tree, of the same box. */
	let ringsCanvas = $state<HTMLCanvasElement | null>(null);
	/**
	 * What the canvases draw with, once they have a box: their contexts, their size, the ink of the
	 * style.
	 */
	let surface:
		| {
				context: CanvasRenderingContext2D;
				ringsContext: CanvasRenderingContext2D;
				size: CanvasSize;
				ink: TreeInk;
		  }
		| undefined;
	/** The view of the tree and the strengths of its sets, none until the canvas has a box. */
	let treeInMotion: TreeInMotion | undefined;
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

	/** Draws the tree as it is now, and the rings of the passives found over it. */
	function draw(): void {
		if (surface !== undefined && treeInMotion !== undefined) {
			const scene = {
				drawn,
				takenAtLevel,
				sheets: tree.sheets,
				art,
				portrait,
				ink: surface.ink,
				setStrengths: treeInMotion.setStrengths,
				found
			};
			drawTree(surface.context, scene, treeInMotion.view, surface.size);
			drawFoundRings(surface.ringsContext, scene, treeInMotion.view, surface.size);
		}
	}

	/** Asks for a drawing at the next frame of the screen, one whatever the number of calls. */
	function drawAtNextFrame(): void {
		drawingRequest ??= requestAnimationFrame((nowMilliseconds) => {
			drawingRequest = undefined;
			if (treeInMotion?.advance(nowMilliseconds) === true) {
				drawAtNextFrame();
			}
			draw();
		});
	}

	/**
	 * A motion that starts now and takes this long, at once when the system asks for less motion:
	 * a wish read untracked, so that the effect of the weapon set doesn't run again when it changes.
	 */
	function startingNow(durationMilliseconds: number): Motion {
		return {
			startMilliseconds: performance.now(),
			durationMilliseconds: untrack(() => asksForLessMotion.current) ? 0 : durationMilliseconds
		};
	}

	/** The view that fits the passives of the build in the canvas. */
	function viewOfTheBuild(size: CanvasSize): TreeView {
		return viewFitting(placesOfTheBuild(drawn, takenAtLevel), size, coveredBottomPixels);
	}

	/** Zooms by a click of − (`out`) or + (`in`), around the middle of the canvas. */
	export function zoomByAClick(way: 'in' | 'out'): void {
		if (surface === undefined || treeInMotion === undefined) {
			return;
		}
		const factor = way === 'in' ? ZOOM_OF_A_BUTTON : 1 / ZOOM_OF_A_BUTTON;
		treeInMotion.zoomByAButton(surface.size, factor, startingNow(ZOOM_GLIDE_MILLISECONDS));
		drawAtNextFrame();
	}

	/** Fits the passives of the build again. */
	export function fit(): void {
		if (surface !== undefined && treeInMotion !== undefined) {
			treeInMotion.glideTo(viewOfTheBuild(surface.size), startingNow(FIT_GLIDE_MILLISECONDS));
			drawAtNextFrame();
		}
	}

	/** A context of a canvas sized to a box in the pixels of the screen, which counts in those of the page. */
	function sizedContext(
		element: HTMLCanvasElement,
		size: CanvasSize
	): CanvasRenderingContext2D | null {
		const context = element.getContext('2d');
		element.width = Math.round(size.widthPixels * devicePixelRatio);
		element.height = Math.round(size.heightPixels * devicePixelRatio);
		context?.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
		return context;
	}

	/**
	 * Sizes the canvases to their box in the pixels of the screen, and draws them at once: a canvas
	 * given a size is emptied. The first box fits the passives of the build, its weapon set shown.
	 */
	function resize(element: HTMLCanvasElement, ringsElement: HTMLCanvasElement): void {
		const size = { widthPixels: element.clientWidth, heightPixels: element.clientHeight };
		if (size.widthPixels === 0 || size.heightPixels === 0) {
			return;
		}
		const context = sizedContext(element, size);
		const ringsContext = sizedContext(ringsElement, size);
		if (context === null || ringsContext === null) {
			return;
		}
		surface = { context, ringsContext, size, ink: treeInkAt(element) };
		treeInMotion ??= new TreeInMotion(viewOfTheBuild(size), strengthsShowing(shownSet));
		draw();
	}

	$effect(() => {
		const element = canvas;
		const ringsElement = ringsCanvas;
		if (element === null || ringsElement === null) {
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
		const observer = new ResizeObserver(() => resize(element, ringsElement));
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
		const weaponSet = shownSet;
		if (treeInMotion === undefined) {
			return;
		}
		treeInMotion.showSet(weaponSet, startingNow(SET_SWITCH_MILLISECONDS));
		drawAtNextFrame();
	});

	// The tree of another level, of another build or of another search, drawn at the next frame.
	$effect(() => {
		void takenAtLevel;
		void found;
		drawAtNextFrame();
	});

	/** The drag of the tree, its handlers set once (pointer-drag.ts). */
	const dragOfTree = dragged({
		start(place) {
			treeInMotion?.stopTheGlide();
			lastDragPlace = { clientX: place.clientX, clientY: place.clientY };
		},
		move({ clientX, clientY }) {
			if (lastDragPlace === undefined || treeInMotion === undefined) {
				return;
			}
			treeInMotion.dragBy({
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
		if (surface === undefined || treeInMotion === undefined) {
			return;
		}
		treeInMotion.zoomWithWheel(surface.size, {
			factor: zoomFactorOfWheel(event),
			around: { xPixels: event.offsetX, yPixels: event.offsetY }
		});
		ontreemoved();
		drawAtNextFrame();
	}

	/** Tells the passive under the pointer, none while a button is held: the tree is dragged. */
	function hoverWithPointer(event: PointerEvent): void {
		if (
			event.buttons !== 0 ||
			canvas === null ||
			surface === undefined ||
			treeInMotion === undefined
		) {
			return;
		}
		const { view } = treeInMotion;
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
<canvas
	class={['found-rings', found !== undefined && 'is-pulsing']}
	bind:this={ringsCanvas}
	aria-hidden="true"
></canvas>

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

	/* Over the tree, the pointer going through it to the tree. Its pulse a motion of its opacity
	   alone, which the browser runs without drawing the tree (specs.md, Passive tree: the search;
	   the owner's values, 2026-12-12). */
	.found-rings {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		pointer-events: none;
	}

	.found-rings.is-pulsing {
		animation: found-rings-pulse var(--tree-found-ring-pulse) ease-in-out infinite alternate;
	}

	@keyframes found-rings-pulse {
		from {
			opacity: 1;
		}
		to {
			opacity: var(--tree-found-ring-faintest-strength);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.found-rings.is-pulsing {
			animation: none;
		}
	}
</style>
