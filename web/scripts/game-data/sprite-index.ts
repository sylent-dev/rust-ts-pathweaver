// The index of a sprite of the tree export of Grinding Gear Games, the `.json` beside its image
// (`assets/skills.json` for `assets/skills.webp`): its `frames`, each a rectangle of the image by
// a key, and its `meta`, whose `scale` says how many pixels of the image make one of the art.

import type { Rectangle } from '#lib/game-data/format.ts';
import { numberAt, objectAt, ShapeError, stringAt } from './json-shape.ts';

/** The rectangle of a frame of the index of a sprite (`{ "frame": { "x", "y", "w", "h" } }`). */
function rectangleAt(frameEntry: unknown, place: string): Rectangle {
	const rectangle = objectAt(objectAt(frameEntry, place).frame, `${place}.frame`);
	const at = (field: string) => numberAt(rectangle[field], `${place}.frame.${field}`);
	return { x: at('x'), y: at('y'), width: at('w'), height: at('h') };
}

/** The rectangles of the frames of the index of a sprite by their key, in the order of the index. */
export function spriteFramesAt(spriteIndex: unknown, place: string): Map<string, Rectangle> {
	const frames = objectAt(objectAt(spriteIndex, place).frames, `${place}.frames`);
	const rectangleByKey = new Map<string, Rectangle>();
	for (const [key, frameEntry] of Object.entries(frames)) {
		rectangleByKey.set(key, rectangleAt(frameEntry, `${place}.frames.${key}`));
	}
	return rectangleByKey;
}

/** The scale of the index of a sprite, which `meta.scale` writes as a string. */
export function spriteScaleAt(spriteIndex: unknown, place: string): number {
	const meta = objectAt(objectAt(spriteIndex, place).meta, `${place}.meta`);
	const scaleText = stringAt(meta.scale, `${place}.meta.scale`);
	const scale = Number(scaleText);
	if (scaleText.trim() === '' || !Number.isFinite(scale) || scale <= 0) {
		throw new ShapeError(`${place}.meta.scale`, 'a number above zero, as a string');
	}
	return scale;
}
