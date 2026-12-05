// The sheets of the icons and of the frames of the passives (docs/game-data.md), from the tree
// export of Grinding Gear Games: `assets/skills.webp` holds the icon of every passive in colour,
// `assets/skills-disabled.webp` the same icons greyed at the same places, `assets/frame.webp` the
// frames; the `.json` beside each places its rectangles by a key. The sheets are kept whole.

import type { PassiveKind, PassiveSheets, Rectangle } from '#lib/game-data/format.ts';
import { objectAt, ShapeError, stringAt } from './json-shape.ts';
import { rectangleAt } from './sprite-index.ts';
import type { PassiveNode } from './tree-nodes.ts';

/** The names of the sheets in the `assets/` of the tree export, without their extension. */
export const EXPORT_SHEET_NAMES = {
	icons: 'skills',
	greyedIcons: 'skills-disabled',
	frames: 'frame'
} as const;

/**
 * The size the sheets hold the icon of a kind of passive at, as the first word of its key
 * (`notableActive:Art/…/damage.png`: 34 pixels for `normal`, 49 for `notable`, 68 for
 * `keystone`); `undefined` for the kinds the tree draws by their frame alone, as the mock-up
 * does (2i).
 */
const ICON_SIZE_BY_KIND: Readonly<Record<PassiveKind, string | undefined>> = {
	small: 'normal',
	attribute: 'normal',
	notable: 'notable',
	keystone: 'keystone',
	jewelSocket: undefined,
	classStart: undefined,
	ascendancyStart: undefined
};

/** The mark of an icon in colour in its key, and of the same icon greyed in the other sheet. */
const IN_COLOUR = 'Active:';
const GREYED = 'Inactive:';

/** The first word of the key of every frame of the sheet of frames, before its name. */
const FRAME_KEY_START = 'frame:';

/** The index of a sheet: its scale, and its rectangles by their key, in the order of the sheet. */
interface SheetIndex {
	scale: number;
	rectangleByKey: Map<string, Rectangle>;
}

/** The index of a sheet, from the `.json` beside it (`meta.scale` is written as a string). */
function readSheetIndex(sheetIndex: unknown, place: string): SheetIndex {
	const index = objectAt(sheetIndex, place);
	const scaleText = stringAt(objectAt(index.meta, `${place}.meta`).scale, `${place}.meta.scale`);
	const scale = Number(scaleText);
	if (scaleText.trim() === '' || !Number.isFinite(scale) || scale <= 0) {
		throw new ShapeError(`${place}.meta.scale`, 'a number above zero, as a string');
	}
	const rectangleByKey = new Map<string, Rectangle>();
	for (const [key, frameEntry] of Object.entries(objectAt(index.frames, `${place}.frames`))) {
		rectangleByKey.set(key, rectangleAt(frameEntry, `${place}.frames.${key}`));
	}
	return { scale, rectangleByKey };
}

/** Whether two rectangles are the same place of a sheet. */
function isSamePlace(one: Rectangle, other: Rectangle): boolean {
	return (
		one.x === other.x &&
		one.y === other.y &&
		one.width === other.width &&
		one.height === other.height
	);
}

/**
 * Stops the script unless the greyed sheet holds each icon of the sheet in colour, and no other,
 * at the same place: the tree draws both from one list of places.
 */
function checkGreyedIconsMatch(
	inColour: SheetIndex,
	greyed: SheetIndex,
	greyedPlace: string
): void {
	if (greyed.rectangleByKey.size !== inColour.rectangleByKey.size) {
		throw new ShapeError(
			`${greyedPlace}.frames`,
			`the ${inColour.rectangleByKey.size} icons of the sheet in colour`
		);
	}
	for (const [key, rectangle] of inColour.rectangleByKey) {
		const greyedKey = key.replace(IN_COLOUR, GREYED);
		const greyedRectangle = greyed.rectangleByKey.get(greyedKey);
		if (greyedRectangle === undefined || !isSamePlace(rectangle, greyedRectangle)) {
			throw new ShapeError(
				`${greyedPlace}.frames.${greyedKey}`,
				'the place of the same icon in colour'
			);
		}
	}
}

/** Stops the script at a sheet at another scale than that of the icons in colour. */
function checkIsAtScale(sheet: SheetIndex, scaleOfTheIcons: number, place: string): void {
	if (sheet.scale !== scaleOfTheIcons) {
		throw new ShapeError(
			`${place}.meta.scale`,
			`the scale of the sheet of the icons, ${scaleOfTheIcons}`
		);
	}
}

/** The frames by their name, the key of each without {@link FRAME_KEY_START}. */
function framesByName(frames: SheetIndex, place: string): Record<string, Rectangle> {
	const byName: Record<string, Rectangle> = {};
	for (const [key, rectangle] of frames.rectangleByKey) {
		if (!key.startsWith(FRAME_KEY_START)) {
			throw new ShapeError(`${place}.frames.${key}`, `a key that starts with ${FRAME_KEY_START}`);
		}
		byName[key.slice(FRAME_KEY_START.length)] = rectangle;
	}
	return byName;
}

/** The indexes of the three sheets, the `.json` of each as the tree export writes it. */
export interface ExportSheetIndexes {
	icons: unknown;
	greyedIcons: unknown;
	frames: unknown;
}

/** The index of the sheets of the website, and the place of each icon in it by its key. */
export interface ConvertedPassiveSheets {
	sheets: PassiveSheets;
	/** By the key of the sheet in colour, such as `normalActive:Art/2DArt/SkillIcons/passives/damage.png`. */
	iconIndexByKey: ReadonlyMap<string, number>;
}

/**
 * The index of the sheets of the passives: the icons in the order of the sheet in colour, checked
 * against the greyed sheet, and the frames by name; the three sheets at one scale.
 */
export function convertPassiveSheets(indexes: ExportSheetIndexes): ConvertedPassiveSheets {
	const icons = readSheetIndex(indexes.icons, EXPORT_SHEET_NAMES.icons);
	const greyedIcons = readSheetIndex(indexes.greyedIcons, EXPORT_SHEET_NAMES.greyedIcons);
	const frames = readSheetIndex(indexes.frames, EXPORT_SHEET_NAMES.frames);
	checkGreyedIconsMatch(icons, greyedIcons, EXPORT_SHEET_NAMES.greyedIcons);
	checkIsAtScale(greyedIcons, icons.scale, EXPORT_SHEET_NAMES.greyedIcons);
	checkIsAtScale(frames, icons.scale, EXPORT_SHEET_NAMES.frames);
	return {
		sheets: {
			scale: icons.scale,
			icons: [...icons.rectangleByKey.values()],
			frames: framesByName(frames, EXPORT_SHEET_NAMES.frames)
		},
		iconIndexByKey: new Map([...icons.rectangleByKey.keys()].map((key, index) => [key, index]))
	};
}

/**
 * The place of the icon of a passive among those of the sheets, from the art its node names
 * (`icon`) at the size of its kind; `undefined` for a kind drawn without an icon. An icon the
 * sheets don't hold stops the script.
 */
export function iconOf(
	{ entry, place }: PassiveNode,
	kind: PassiveKind,
	iconIndexByKey: ReadonlyMap<string, number>
): number | undefined {
	const size = ICON_SIZE_BY_KIND[kind];
	if (size === undefined) {
		return undefined;
	}
	const key = `${size}${IN_COLOUR}${stringAt(entry.icon, `${place}.icon`)}`;
	const icon = iconIndexByKey.get(key);
	if (icon === undefined) {
		throw new ShapeError(`${place}.icon`, `an icon of the sheets, ${key}`);
	}
	return icon;
}

/**
 * The index of the sheets as JSON, one icon and one frame per line, so that the diff of a new
 * version shows what changed.
 */
export function passiveSheetsJson(sheets: PassiveSheets): string {
	const iconLines = sheets.icons.map((icon) => JSON.stringify(icon)).join(',\n');
	const frameLines = Object.entries(sheets.frames)
		.map(([name, frame]) => `${JSON.stringify(name)}:${JSON.stringify(frame)}`)
		.join(',\n');
	return (
		`{\n"scale":${sheets.scale},\n"icons":[\n${iconLines}\n],\n` +
		`"frames":{\n${frameLines}\n}\n}\n`
	);
}
