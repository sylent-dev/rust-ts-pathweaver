// The files of the game data, one folder per version of the game (see docs/game-data.md): written
// by scripts/game-data/, read by the page (game-data.ts). Only what Pathweaver shows is kept.

/**
 * The version of the game the page reads the data of, and the script writes: the name of their
 * folder, and the version the page names beside an unknown id (`specs.md`, Unknown and invalid
 * entries).
 */
export const GAME_VERSION = '1.0.1';

/** The language of the texts of the game, the only one of version 1 (`specs.md`, Languages). */
export const GAME_LANGUAGE = 'en';

/**
 * The sides of the portraits, in pixels, each the largest square inside the disc of the game
 * (the owner, 2026-11-17): 88 for a tab of the open builds (44 pixels, twice for the screens of a
 * higher density), which the header (66) and the library (56) show too, as in the mock-up; 520 for
 * the colophon of the About tab (its column of 260 pixels, twice).
 */
export const PORTRAIT_SIDES = [88, 520] as const;

/** The side of a portrait, one of {@link PORTRAIT_SIDES}. */
export type PortraitSide = (typeof PORTRAIT_SIDES)[number];

/** The name of the file of a portrait in `<version>/portraits/`, such as `witch3b-88.webp`. */
export function portraitFile(ascendancyId: string, side: PortraitSide): string {
	return `${ascendancyId.toLowerCase()}-${side}.webp`;
}

/**
 * The folder of the icons of the gems of a version, under `static/` (841 files at 0.5.5): served
 * at the same path, their addresses never in the code of the page, where they would weigh 16 KB
 * compressed for the few dozen icons a build shows, up to 74 (docs/game-data.md).
 */
export function gemIconFolder(version: string): string {
	return `game-data/${version}/gem-icons`;
}

/**
 * The folder of the images of the items of a version, under `static/`, as {@link gemIconFolder}
 * for the same reason (docs/game-data.md).
 */
export function itemImageFolder(version: string): string {
	return `game-data/${version}/item-images`;
}

/** An attribute of the game, which colours a gem. */
export type Attribute = 'strength' | 'dexterity' | 'intelligence';

/**
 * The attributes of the colour of a gem: none (a gem without an attribute, or of three), the one
 * of its colour (a gem that leans to one, 25/75, keeps it), or two shared half and half, in the
 * order of the game (strength, dexterity, intelligence).
 */
export type GemAttributes = [] | [Attribute] | [Attribute, Attribute];

/** What a gem is, which its mark shows (`specs.md`, Skills). */
export type GemKind = 'skill' | 'spirit' | 'support' | 'lineage';

/** A gem as the page shows it. */
export interface Gem {
	name: string;
	kind: GemKind;
	attributes: GemAttributes;
	/** Its tags as the game names them, in the order of the game data, without those it hides nor those of its kind. */
	tags: string[];
	/** The text of a support, or the description of the skill a gem grants; absent when the game data have none. */
	description?: string;
	/** The name of the file of its icon in the folder of {@link gemIconFolder}; absent when it has none. */
	icon?: string;
}

/** The gems by their id, such as `Metadata/Items/Gem/SkillGemSpark`, in `<version>/<language>/gems.json`. */
export type Gems = Record<string, Gem>;

/** An ascendancy as the page names it. */
export interface Ascendancy {
	name: string;
	/** The name of its class, such as `Witch`. */
	characterClass: string;
}

/** The ascendancies by their id, such as `Witch3b`, in `<version>/<language>/ascendancies.json`. */
export type Ascendancies = Record<string, Ascendancy>;

/** What the page draws of an item, a base or a unique: its item class, its size and its image. */
export interface DrawnItem {
	/** Its item class as the game names it, such as `Staff`, `Charm` or `Body Armour`. */
	itemClass: string;
	/** How many cells of the inventory it takes, across and down. */
	widthInCells: number;
	heightInCells: number;
	/** The name of the file of its image in the folder of {@link itemImageFolder}; absent when it has none. */
	image?: string;
}

/**
 * The items drawn by their name, as a hint names them (its `unique_name`, or the first line of its
 * text): the bases in `<version>/<language>/bases.json`, and the uniques ({@link Uniques}).
 */
export type DrawnItems = Record<string, DrawnItem>;

/**
 * What the tooltip of a unique says in the game, at the current version, from Path of Building
 * (docs/game-data.md): the files of the game don't say which stats a unique has.
 */
export interface UniqueTooltip {
	/** The name of its base, such as `Moulded Mitts`. */
	base: string;
	/** Its implicits, above a line in the game, as Path of Building writes them (« +(60-80) to maximum Life »). */
	implicits: string[];
	/** Its other stats; for a unique of choices, those every choice has. */
	explicits: string[];
	/**
	 * What the player chooses on it, a set for each choice made apart (Atziri's Splendour: a slot,
	 * and a defence); absent when nothing is chosen.
	 */
	choices?: UniqueChoice[];
}

/** One choice made on a unique: how many of its options are taken, such as 4 Legacies of 14. */
export interface UniqueChoice {
	chosenCount: number;
	options: UniqueOption[];
}

/** An option of a choice on a unique, by the name Path of Building gives it, with its own lines. */
export interface UniqueOption {
	name: string;
	implicits: string[];
	explicits: string[];
}

/** A unique as the page shows it. */
export interface Unique extends DrawnItem {
	/** Its tooltip; absent when Path of Building doesn't have it yet (the new uniques of a version). */
	tooltip?: UniqueTooltip;
}

/** The uniques by their name, in `<version>/<language>/uniques.json`. */
export type Uniques = Record<string, Unique>;

/**
 * What a passive of the tree is, which its frame shows (`specs.md`, Passive tree): an attribute is
 * a small passive whose attribute the player chooses; the start of a class or of an ascendancy is
 * where its passives are taken from: it costs no point, and a build file may name it or not.
 */
export type PassiveKind =
	'small' | 'attribute' | 'notable' | 'keystone' | 'jewelSocket' | 'classStart' | 'ascendancyStart';

/**
 * What a build must have for the game to offer it a passive: the passives named, all taken, and
 * the ascendancy named when there is one (the passives of the Oracle, which the tree shows in a
 * build of the Oracle only).
 */
export interface PassiveCondition {
	/** The id of the ascendancy of the build, such as `Druid1`; absent when any will do. */
	ascendancy?: string;
	/** The ids of the passives to take first. */
	passives: string[];
}

/**
 * A position in the tree, in the units of the tree export, `x` to the right and `y` down from
 * the centre of the tree.
 */
export interface TreePosition {
	x: number;
	y: number;
}

/**
 * A passive of the tree, at its position, and what it is; a passive of an ascendancy at the
 * position the tree draws it at, around its centre (`specs.md`, Passive tree).
 */
export interface TreePassive extends TreePosition {
	kind: PassiveKind;
	/**
	 * The index of its icon among those of {@link PassiveSheets}; absent for the kinds the tree
	 * draws by their frame alone, a jewel socket and the starts.
	 */
	iconIndex?: number;
	/**
	 * The id of its ascendancy, such as `Ranger1`; absent for a passive of the tree of every
	 * class, which the game may still offer to one ascendancy alone ({@link unlockedBy}).
	 */
	ascendancy?: string;
	/** Absent for a passive the game offers to every build. */
	unlockedBy?: PassiveCondition;
	/**
	 * Set for a passive whose links the game doesn't draw (`hideConnection` of the tree export:
	 * the twelve notables around « Smith's Masterwork », and seven of the Master at Arms from 1.0); the
	 * links are in
	 * {@link PassiveTree}, as the others.
	 */
	hidesItsLinks?: true;
	/**
	 * Set for a passive a build takes without spending a point: free (`isFree` of the tree
	 * export, ten notables at 1.0, « Smith's Masterwork » and seven of the Master at Arms among
	 * them), or an option of a choice of an ascendancy (`isMultipleChoiceOption`, the three « …
	 * Artefacts » of the Master at Arms at 1.0, fifteen at 0.5.5), whose notable costs the point. The starts cost none either, by their kind.
	 */
	costsNoPoint?: true;
}

/** A way to turn around a point as the screen shows it, `y` down: clockwise from right to down. */
export type TurnWay = 'clockwise' | 'anticlockwise';

/** A link between two passives of the tree, by their ids, in the direction the tree export gives. */
export interface TreeLink {
	from: string;
	to: string;
	/**
	 * The centre of the circle a curved link follows, between its two passives, both as far from
	 * it; absent for a straight link. The link takes the short way round it, unless
	 * {@link halfTurn} says its way.
	 */
	curveCentre?: TreePosition;
	/**
	 * The way a curved link turns around its centre, from `from` to `to`, when its two passives
	 * face each other across it: along half a circle, either way is as short (three links at
	 * 0.5.5). Absent for every other link.
	 */
	halfTurn?: TurnWay;
}

/** The kinds of the passives a class or an ascendancy has another in place of, and of that other. */
export type ReplaceableKind = Extract<PassiveKind, 'small' | 'notable'>;

/**
 * The passive a class or an ascendancy has in place of another, at its position and with its
 * links: another name and other stats ({@link PassiveTexts}, by its id), sometimes another kind
 * (a notable in place of a small passive). A build file names the passive replaced.
 */
export interface ReplacementPassive {
	/** Its id, such as `spell_and_minion_damage1`, the id of no passive of the tree. */
	id: string;
	kind: ReplaceableKind;
	/** The index of its icon among those of {@link PassiveSheets}. */
	iconIndex: number;
}

/** The passives a class or an ascendancy has in place of others, by the id of the passive replaced. */
export type Replacements = Record<string, ReplacementPassive>;

/** An ascendancy of a class, by what its builds have that the tree doesn't say of its passives. */
export interface TreeAscendancy {
	/**
	 * The id of the ascendancy whose passives it has, for an ascendancy without a passive of its
	 * own (`Witch3` for `Witch3b`, the Abyssal Lich); absent when it has its own, those of
	 * {@link PassiveTree} that name it.
	 */
	passivesOf?: string;
	/** Absent when none. */
	replacements?: Replacements;
}

/** A class of the tree: where it starts, its ascendancies, and the passives it alone has. */
export interface TreeClass {
	/** The id of the passive it starts from, the same for two classes. */
	start: string;
	/** Its ascendancies by their id, such as `Witch3b`. */
	ascendancies: Record<string, TreeAscendancy>;
	/** Absent when none. */
	replacements?: Replacements;
}

/**
 * The passive tree of a version of the game, in `<version>/tree.json`, without its texts
 * ({@link GAME_LANGUAGE}): read by the core, which the page gives the file to.
 */
export interface PassiveTree {
	/** The passives a build can name, by their id, such as `projectiles15`. */
	passives: Record<string, TreePassive>;
	links: TreeLink[];
	/**
	 * The classes a build can be of, by their name, such as `Witch`: a build file names its
	 * ascendancy alone.
	 */
	classes: Record<string, TreeClass>;
}

/**
 * The replacements of every class and of every ascendancy that has some, by the name of the
 * class or the id of the ascendancy, each class before its ascendancies, in the order of the tree.
 */
export function replacementsByOwnerOf(tree: PassiveTree): Map<string, Replacements> {
	return new Map(
		Object.entries(tree.classes)
			.flatMap(([name, treeClass]) => [
				{ owner: name, replacements: treeClass.replacements },
				...Object.entries(treeClass.ascendancies).map(([id, ascendancy]) => ({
					owner: id,
					replacements: ascendancy.replacements
				}))
			])
			.flatMap(({ owner, replacements }) =>
				replacements === undefined ? [] : [[owner, replacements] as const]
			)
	);
}

/**
 * The texts of a passive in a language, with the markup of the game (`[Spell]`,
 * `[Critical|Critical Hit]`): its name, and its stats, a line each, a list that may be empty (a
 * start, most jewel sockets, a notable that is a choice between others).
 */
export interface PassiveText {
	name: string;
	stats: string[];
}

/**
 * The texts of the passives by their id, in `<version>/<language>/passives.json`: those of
 * {@link PassiveTree}, and those a class or an ascendancy has in place of others
 * ({@link ReplacementPassive}).
 */
export type PassiveTexts = Record<string, PassiveText>;

/** A rectangle of a sprite or a sheet of the tree export, in pixels of its image. */
export interface Rectangle {
	x: number;
	y: number;
	width: number;
	height: number;
}

/** The folder of the sheets of the passives in the folder of a version, with their index. */
export const PASSIVE_SHEETS_FOLDER = 'passive-sheets';

/**
 * The files of {@link PASSIVE_SHEETS_FOLDER}: the sheets of the tree export, whole, the icons in
 * colour for a passive taken and greyed for the others, in the same rectangles in both, and the
 * frames; and their index ({@link PassiveSheets}).
 */
export const PASSIVE_SHEET_FILES = {
	icons: 'icons.webp',
	greyedIcons: 'icons-greyed.webp',
	frames: 'frames.webp',
	index: 'sheets.json'
} as const;

/** The sheets of the passives, the images among {@link PASSIVE_SHEET_FILES}. */
export const PASSIVE_SHEET_NAMES = ['icons', 'greyedIcons', 'frames'] as const;

/** A sheet of the passives, by its name. */
export type PassiveSheetName = (typeof PASSIVE_SHEET_NAMES)[number];

/** Where the icons and the frames of the passives are in their sheets. */
export interface PassiveSheets {
	/**
	 * How many pixels of a sheet make one pixel of the art of the game: 0.5 at 0.5.5, an icon of
	 * a small passive 34 pixels wide, of a notable 49, of a keystone 68.
	 */
	scale: number;
	/** The icons, in both sheets of icons; a passive names its own by its index in this list. */
	icons: Rectangle[];
	/** The frames by the name the tree export gives them, such as `NotableFrameAllocated`. */
	frames: Record<string, Rectangle>;
}

/** The versions of the sources a folder was converted from, in `<version>/sources.json`. */
export interface Sources {
	/** The commit of the tree export of Grinding Gear Games, that of the version of the game. */
	treeExport: string;
	/** The version of the game RePoE was exported from, its `version.txt`. */
	repoe: string;
}
