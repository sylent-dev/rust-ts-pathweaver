// The passives of the ascendancies moved to the centre of the tree (`specs.md`, Passive tree): the
// tree export lays each ascendancy in a box of its own, far from the tree; the website draws that
// of the build in the empty disc inside the ring of the starts of the classes.

import type { PassiveTree, TreeLink, TreePassive, TreePlace } from '#lib/game-data/format.ts';
import { ShapeError } from './json-shape.ts';
import { toHundredths } from './passive-tree.ts';

/**
 * How much every ascendancy is shrunk around the centre of its box, so that the largest fits
 * inside the ring of the starts of the classes (`specs.md`, Passive tree; the owner, 2026-11-19).
 */
export const ASCENDANCY_SCALE = 0.85;

/**
 * The room kept between the passive of an ascendancy farthest from the centre and the ring of the
 * starts of the classes, in units of the tree export (the mock-up, 2i2).
 */
export const ASCENDANCY_MARGIN_IN_UNITS = 100;

/** How far a place is from another, in units of the tree export. */
function distanceBetween(one: TreePlace, other: TreePlace): number {
	return Math.hypot(one.x - other.x, one.y - other.y);
}

/** The middle of the range of some coordinates, half way from the least to the greatest. */
function middleOfRange(coordinates: readonly number[]): number {
	return (Math.min(...coordinates) + Math.max(...coordinates)) / 2;
}

/** The centre of the box around the passives of each ascendancy, by its id. */
function boxCentreByAscendancy(passives: readonly TreePassive[]): Map<string, TreePlace> {
	const boxCentres = new Map<string, TreePlace>();
	for (const [ascendancy, members] of Map.groupBy(passives, (passive) => passive.ascendancy)) {
		if (ascendancy !== undefined) {
			boxCentres.set(ascendancy, {
				x: middleOfRange(members.map((member) => member.x)),
				y: middleOfRange(members.map((member) => member.y))
			});
		}
	}
	return boxCentres;
}

/**
 * Stops the script when a passive of an ascendancy, once moved, would come closer than
 * {@link ASCENDANCY_MARGIN_IN_UNITS} to the ring of the starts of the classes, the start nearest
 * to the centre of the tree.
 */
function checkEachAscendancyFits(
	passives: readonly TreePassive[],
	boxCentres: ReadonlyMap<string, TreePlace>
): void {
	const treeCentre: TreePlace = { x: 0, y: 0 };
	const ringRadius = Math.min(
		...passives
			.filter((passive) => passive.kind === 'classStart')
			.map((classStart) => distanceBetween(classStart, treeCentre))
	);
	for (const passive of passives) {
		const boxCentre = boxCentres.get(passive.ascendancy ?? '');
		if (boxCentre === undefined) {
			continue;
		}
		const reach = distanceBetween(passive, boxCentre) * ASCENDANCY_SCALE;
		if (reach + ASCENDANCY_MARGIN_IN_UNITS > ringRadius) {
			throw new Error(
				`${passive.ascendancy} doesn't fit inside the ring of the starts of the classes: ` +
					`${Math.round(reach)} units from the centre, the ring at ${Math.round(ringRadius)}`
			);
		}
	}
}

/** A place of the box of an ascendancy, where it goes around the centre of the tree. */
function movedToTheCentre(place: TreePlace, boxCentre: TreePlace): TreePlace {
	return {
		x: toHundredths((place.x - boxCentre.x) * ASCENDANCY_SCALE),
		y: toHundredths((place.y - boxCentre.y) * ASCENDANCY_SCALE)
	};
}

/**
 * The centre of the curve of a link between two passives of one ascendancy, moved with them. A
 * curved link from an ascendancy to another part of the tree would no longer join its passives:
 * the export has none at 0.5.5, and one stops the script.
 */
function movedLink(
	link: TreeLink,
	passives: Readonly<Record<string, TreePassive>>,
	boxCentres: ReadonlyMap<string, TreePlace>
): TreeLink {
	const fromAscendancy = passives[link.from]?.ascendancy;
	const toAscendancy = passives[link.to]?.ascendancy;
	if (
		link.curveCentre === undefined ||
		(fromAscendancy === undefined && toAscendancy === undefined)
	) {
		return link;
	}
	const boxCentre = boxCentres.get(fromAscendancy ?? '');
	if (fromAscendancy !== toAscendancy || boxCentre === undefined) {
		throw new ShapeError(
			`the link from ${link.from} to ${link.to}`,
			'a straight link, out of an ascendancy'
		);
	}
	return { ...link, curveCentre: movedToTheCentre(link.curveCentre, boxCentre) };
}

/**
 * The tree with the passives of every ascendancy around its centre: the centre of the box of each
 * ascendancy on the centre of the tree, every ascendancy shrunk alike by {@link ASCENDANCY_SCALE}.
 * They overlap there: the tree draws the ascendancy of the build alone.
 */
export function withAscendanciesAtTheCentre(tree: PassiveTree): PassiveTree {
	const boxCentres = boxCentreByAscendancy(Object.values(tree.passives));
	checkEachAscendancyFits(Object.values(tree.passives), boxCentres);
	const passives: Record<string, TreePassive> = {};
	for (const [id, passive] of Object.entries(tree.passives)) {
		const boxCentre = boxCentres.get(passive.ascendancy ?? '');
		passives[id] =
			boxCentre === undefined ? passive : { ...passive, ...movedToTheCentre(passive, boxCentre) };
	}
	return {
		...tree,
		passives,
		links: tree.links.map((link) => movedLink(link, tree.passives, boxCentres))
	};
}
