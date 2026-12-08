// The folders where Path of Exile 2 reads the builds of its Build Planner (specs.md, Window layout:
// the FAQ; Downloading a build), one a system, as they are pasted in a file manager: the FAQ lists
// them, the box of Download .build shows one, that of the system of the browser first.

/** The anchor of the question of the FAQ that gives the folders, which opens it. */
export const FOLDERS_QUESTION_ID = 'build-in-game';

/** A folder of the game: the message that names its system, the folder, its note if any. */
export interface GameFolder {
	system: string;
	folder: string;
	note?: string;
}

/**
 * Windows from the folder of the user, `%USERPROFILE%`, which the address bar of the explorer
 * turns into C:\Users\<name>, whatever the name (tried on Windows by the owner, 2026-12-02), where
 * the documentation of Grinding Gear Games writes C:/Users/Name/…; nothing for a folder of
 * documents moved to OneDrive.
 */
const WINDOWS_FOLDER: GameFolder = {
	system: 'game-folder-windows',
	folder: String.raw`%USERPROFILE%\Documents\My Games\Path of Exile 2\BuildPlanner`
};

/**
 * Linux in the prefix of Proton, the game run through Steam in every case, under its app id on
 * Steam, 2694490, where the documentation writes a `compatdata/2315204395` it doesn't explain
 * (read again on 2026-12-08); `steamuser` the user of every prefix; the prefix lies in the library
 * of Steam the game is installed in, hence the note.
 */
const LINUX_FOLDER: GameFolder = {
	system: 'game-folder-linux',
	folder:
		'~/.local/share/Steam/steamapps/compatdata/2694490/pfx/drive_c/users/steamuser/Documents/My Games/Path of Exile 2/BuildPlanner',
	note: 'game-folder-other-library'
};

/** The folders of the game, in the order the FAQ lists them and the box switches them. */
export const GAME_FOLDERS: readonly GameFolder[] = [WINDOWS_FOLDER, LINUX_FOLDER];

/**
 * A folder in pieces, each ending after a slash, so that a folder too long for its line breaks
 * there, never inside a name.
 */
export function piecesOfFolder(folder: string): string[] {
	return folder.split(/(?<=[/\\])/);
}

/**
 * The folder of the system a browser runs on, by its user agent: Linux on Linux (a Steam Deck
 * among them), but Android, Windows on any other, where most players are.
 */
export function folderOfTheBrowser(userAgent: string): GameFolder {
	const isLinux = userAgent.includes('Linux') && !userAgent.includes('Android');
	return isLinux ? LINUX_FOLDER : WINDOWS_FOLDER;
}
