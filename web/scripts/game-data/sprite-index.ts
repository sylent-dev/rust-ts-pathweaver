// The index of a sprite of the tree export of Grinding Gear Games, the `.json` beside its image
// (`assets/skills.json` for `assets/skills.webp`): its `frames`, each a rectangle of the image by
// a key, and its `meta`.

import type { Rectangle } from '#lib/game-data/format.ts';
import { numberAt, objectAt } from './json-shape.ts';

/** The rectangle of a frame of the index of a sprite (`{ "frame": { "x", "y", "w", "h" } }`). */
export function rectangleAt(frameEntry: unknown, place: string): Rectangle {
	const rectangle = objectAt(objectAt(frameEntry, place).frame, `${place}.frame`);
	const at = (field: string) => numberAt(rectangle[field], `${place}.frame.${field}`);
	return { x: at('x'), y: at('y'), width: at('w'), height: at('h') };
}
