// The ascendancies of the game data, from the tree export of Grinding Gear Games (docs/game-data.md):
// `data.json` lists the classes, each with its ascendancies, and the sprite of a class,
// `assets/background-<class>.webp`, holds their portraits in the same order.

import type { Ascendancies } from '#lib/game-data/format.ts';
import { arrayAt, type JsonObject, objectAt, optionalStringAt, stringAt } from './json-shape.ts';

/** Where the portrait of an ascendancy is in the sprites of the tree export. */
export interface PortraitPlace {
	ascendancyId: string;
	/** The name of the sprite of its class, such as `witch` for `background-witch.webp`. */
	sprite: string;
	/** The name of its frame in the `.json` of the sprite, such as `classWitch:Class4`. */
	frame: string;
}

/** The ascendancies of the tree, and where their portraits are. */
export interface ConvertedAscendancies {
	ascendancies: Ascendancies;
	portraits: PortraitPlace[];
}

/** An ascendancy with a name, as a class of `data.json` lists it. */
export interface NamedAscendancy {
	id: string;
	name: string;
	/** Its entry in the list of its class, and the place of that entry. */
	entry: JsonObject;
	place: string;
	/** Its rank in the list of its class, from 1, the slots without a name counted. */
	numberInItsClass: number;
}

/**
 * The ascendancies of a class of `data.json` that have a name, in the order of its list: a slot
 * without one (`Ranger2`, unused in 0.5.5) is the ascendancy of no build.
 */
export function namedAscendanciesAt(characterClass: JsonObject, place: string): NamedAscendancy[] {
	const ascendancyEntries = arrayAt(characterClass.ascendancies ?? [], `${place}.ascendancies`);
	return ascendancyEntries.flatMap((ascendancyEntry, index) => {
		const entryPlace = `${place}.ascendancies[${index}]`;
		const entry = objectAt(ascendancyEntry, entryPlace);
		const id = stringAt(entry.id, `${entryPlace}.id`);
		const name = optionalStringAt(entry.name, `${entryPlace}.name`);
		return name === undefined
			? []
			: [{ id, name, entry, place: entryPlace, numberInItsClass: index + 1 }];
	});
}

/**
 * The ascendancies of the tree export, by class. Frame 0 of a sprite is the class; frame `n` the
 * `n`-th ascendancy of its list, the slots without a name counted: `Witch3b`, the fourth of the
 * Witch, is `classWitch:Class4`.
 */
export function convertAscendancies(tree: unknown): ConvertedAscendancies {
	const converted: ConvertedAscendancies = { ascendancies: {}, portraits: [] };
	const classes = arrayAt(objectAt(tree, 'tree').classes, 'tree.classes');
	classes.forEach((classEntry, classIndex) => {
		const place = `tree.classes[${classIndex}]`;
		const characterClass = objectAt(classEntry, place);
		const className = stringAt(characterClass.name, `${place}.name`);
		for (const { id, name, numberInItsClass } of namedAscendanciesAt(characterClass, place)) {
			converted.ascendancies[id] = { name, characterClass: className };
			converted.portraits.push({
				ascendancyId: id,
				sprite: className.toLowerCase(),
				frame: `class${className}:Class${numberInItsClass}`
			});
		}
	});
	return converted;
}
