//! The name of the file a build downloads as (`specs.md`, Downloading a build): its name as the
//! page shows it, made a name every system of the players can save.

use crate::Build;

/// The characters a file name can't hold on Windows, beside the control characters.
const CHARACTERS_WINDOWS_REFUSES: [char; 9] = ['<', '>', ':', '"', '/', '\\', '|', '?', '*'];

/// The most characters the name of the file keeps before its extension (`specs.md`).
const MOST_CHARACTERS_OF_A_FILE_NAME: usize = 100;

/// The most bytes the name of the file keeps before its extension, in UTF-8 (`specs.md`): 100
/// characters of Chinese would be 300, past the 255 bytes most systems allow a name.
const MOST_BYTES_OF_A_FILE_NAME: usize = 200;

/// The extension of the files of the game's Build Planner.
const BUILD_EXTENSION: &str = ".build";

impl Build {
    /// The name of the file the build downloads as: its shown name, each character Windows
    /// refuses in a file name a space, the spaces that follow one another one, cut to 100
    /// characters and 200 bytes, without spaces at its start nor spaces and dots at its end,
    /// then `.build`; `untitled_name`, the words the page shows for a build without a name, in
    /// place of a name that leaves nothing.
    #[must_use]
    pub fn file_name(&self, untitled_name: &str) -> String {
        let shown_stem = self.shown_name().map(|name| file_stem_of(&name));
        let stem = shown_stem
            .filter(|stem| !stem.is_empty())
            .unwrap_or_else(|| file_stem_of(untitled_name));
        format!("{stem}{BUILD_EXTENSION}")
    }
}

/// A name as a file name can hold it, before its extension.
fn file_stem_of(name: &str) -> String {
    let mut stem = String::new();
    let mut character_count: usize = 0;
    for character in name.chars() {
        let is_refused = character.is_control() || CHARACTERS_WINDOWS_REFUSES.contains(&character);
        let character = if is_refused { ' ' } else { character };
        if character == ' ' && (stem.is_empty() || stem.ends_with(' ')) {
            continue;
        }
        let byte_count = stem.len().saturating_add(character.len_utf8());
        if character_count >= MOST_CHARACTERS_OF_A_FILE_NAME
            || byte_count > MOST_BYTES_OF_A_FILE_NAME
        {
            break;
        }
        stem.push(character);
        character_count = character_count.saturating_add(1);
    }
    stem.trim_end_matches([' ', '.']).to_owned()
}

#[cfg(test)]
mod corpus;
#[cfg(test)]
mod tests;
