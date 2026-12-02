// The folders where Path of Exile 2 reads the builds of its Build Planner (specs.md, Window layout:
// the FAQ), one a system, as they are pasted in a file manager.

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
 * documents moved to OneDrive. Linux in the prefix of Proton, the game run through Steam in every
 * case, under its app id on Steam, 2694490, `steamuser` the user of every prefix; the prefix lies
 * in the library of Steam the game is installed in, hence the note.
 */
export const GAME_FOLDERS: readonly GameFolder[] = [
	{
		system: 'faq-folder-windows',
		folder: String.raw`%USERPROFILE%\Documents\My Games\Path of Exile 2\BuildPlanner`
	},
	{
		system: 'faq-folder-linux',
		folder:
			'~/.local/share/Steam/steamapps/compatdata/2694490/pfx/drive_c/users/steamuser/Documents/My Games/Path of Exile 2/BuildPlanner',
		note: 'faq-folder-other-library'
	}
];

/**
 * A folder in pieces, each ending after a slash, so that a folder too long for its line breaks
 * there, never inside a name.
 */
export function piecesOfFolder(folder: string): string[] {
	return folder.split(/(?<=[/\\])/);
}
