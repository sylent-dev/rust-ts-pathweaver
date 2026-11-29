//! A file opened in the page (`specs.md`, Opening builds): the build it holds, or why it is
//! refused, as data the interface writes in each language.

use std::borrow::Cow;

use pathweaver_build_file::{Build, ChangingLevels, Guide, HeldTotals, LevelRange, ReadError};
use serde::Serialize;
use tsify::{Ts, Tsify};
use wasm_bindgen::prelude::{JsError, JsValue, wasm_bindgen};

use crate::gem_entries::GemEntry;
use crate::kept_build::KeptBuild;
use crate::markup::{BuildGuide, MarkupText};
use crate::warnings::BuildWarnings;

/// A build as the page opens it.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Tsify)]
#[serde(rename_all = "camelCase")]
pub struct OpenedBuild {
    /// The key of its content: two files of the same build have the same key.
    pub content_key: String,
    /// Its name, without the characters that move the text around it, nor the spaces around it;
    /// none when it shows nothing, a build the page calls « Untitled build ».
    pub name: Option<String>,
    /// Its author, without the characters that move the text around it, nor the spaces around
    /// it; none when it shows nothing.
    pub author: Option<String>,
    /// The id of the ascendancy, such as `Warrior1`.
    pub ascendancy: Option<String>,
    /// Its description with the markup of the game and its addresses as links; none when the
    /// author wrote none.
    pub description: Option<MarkupText>,
    /// Its guide: the `link` of the file, else the first address of its description among its
    /// pieces shown.
    pub guide: Option<BuildGuide>,
    pub levels: BuildLevels,
    /// How many things it holds over its levels, each once: the entries of its colophon.
    pub totals: BuildTotals,
    /// Its gems Pathweaver reads, in the order of the file, each skill followed by its supports,
    /// those ignored left out: the page looks their ids up in the game data.
    pub gem_entries: Vec<GemEntry>,
    /// What the file alone says is wrong in it; the page adds the ids the game data don't know.
    pub warnings: BuildWarnings,
}

/// The levels of a build, as far as the page moves among them (`specs.md`, The level).
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Tsify)]
#[serde(rename_all = "camelCase")]
pub struct BuildLevels {
    /// The lowest level its entries cover.
    pub lowest: u32,
    /// The highest level its entries cover, included.
    pub highest: u32,
    /// The markers: the levels where the build changes, but those where it only takes
    /// passives, each once, from the lowest to the highest.
    pub markers: Vec<u32>,
    /// How many changes each level where something changes has, the passives taken included,
    /// from the lowest to the highest: « N changes » in the level band.
    pub change_counts: Vec<LevelChangeCount>,
    /// Whether it is a snapshot, the same at every level it covers, the passives included.
    pub is_snapshot: bool,
}

/// How many changes a level has, [`pathweaver_build_file::LevelChangeCount`] as the interface
/// reads it.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Tsify)]
#[serde(rename_all = "camelCase")]
pub struct LevelChangeCount {
    pub level: u32,
    /// At least one.
    pub changes: usize,
}

/// Levels that follow one another, [`LevelRange`] as the interface reads it.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Tsify)]
#[serde(rename_all = "camelCase")]
pub struct FirstAndLastLevels {
    pub first: u32,
    /// Included.
    pub last: u32,
}

impl From<LevelRange> for FirstAndLastLevels {
    fn from(levels: LevelRange) -> Self {
        Self {
            first: levels.first(),
            last: levels.last(),
        }
    }
}

impl From<pathweaver_build_file::LevelChangeCount> for LevelChangeCount {
    fn from(count: pathweaver_build_file::LevelChangeCount) -> Self {
        let pathweaver_build_file::LevelChangeCount {
            level,
            change_count,
        } = count;
        Self {
            level,
            changes: change_count,
        }
    }
}

impl BuildLevels {
    /// The levels of a build, from where it changes over them.
    fn of(build: &Build, changing_levels: ChangingLevels) -> Self {
        let levels = build.covered_levels();
        Self {
            lowest: levels.first(),
            highest: levels.last(),
            is_snapshot: changing_levels.is_snapshot(),
            markers: changing_levels.markers,
            change_counts: changing_levels
                .change_counts
                .into_iter()
                .map(Into::into)
                .collect(),
        }
    }
}

/// How many things a build holds over its levels, each once, [`HeldTotals`] as the interface
/// reads it.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Tsify)]
#[serde(rename_all = "camelCase")]
pub struct BuildTotals {
    pub passives: usize,
    pub skills: usize,
    pub supports: usize,
    /// The hints of the inventory, the items of the colophon.
    pub hints: usize,
}

impl From<HeldTotals> for BuildTotals {
    fn from(totals: HeldTotals) -> Self {
        let HeldTotals {
            passives,
            skills,
            supports,
            hints,
        } = totals;
        Self {
            passives,
            skills,
            supports,
            hints,
        }
    }
}

/// Why a file is refused, [`ReadError`] as the interface reads it.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Tsify)]
#[serde(
    tag = "reason",
    rename_all = "camelCase",
    rename_all_fields = "camelCase"
)]
pub enum RefusedFile {
    /// Larger than the limit of the core, in bytes.
    TooLarge { bytes: u64, limit: u64 },
    /// Not text: bytes that aren't UTF-8, such as an image.
    NotText,
    /// More entries than the limit of the core.
    TooManyEntries { entry_count: usize, limit: usize },
    /// The line of the error, from 1, and its text cut to 80 characters around the error;
    /// for a text that ends too soon, its last line with a character other than a space. The
    /// column of the core, in bytes, means nothing to JavaScript, which counts in UTF-16.
    NotJson { line: usize, excerpt: String },
    /// JSON, but not an object with a `name`; or a text empty, or of spaces only.
    NotABuild,
    /// The place of a value of the wrong type, such as `skills[2].support_skills[0].id`.
    WrongValue { field: String },
    /// The place of a field an entry needs that is missing, such as `passives[0].id`.
    MissingField { field: String },
}

impl From<ReadError> for RefusedFile {
    fn from(error: ReadError) -> Self {
        match error {
            ReadError::TooLarge { bytes } => Self::TooLarge {
                bytes,
                limit: pathweaver_build_file::MAX_BYTES,
            },
            ReadError::NotText => Self::NotText,
            ReadError::TooManyEntries { entry_count } => Self::TooManyEntries {
                entry_count,
                limit: pathweaver_build_file::MAX_ENTRIES,
            },
            ReadError::NotJson { line, excerpt, .. } => Self::NotJson { line, excerpt },
            ReadError::NotABuild => Self::NotABuild,
            ReadError::WrongValue { field } => Self::WrongValue { field },
            ReadError::MissingField { field } => Self::MissingField { field },
        }
    }
}

/// Why a file of `bytes` bytes is refused from its size alone, before its text is read; none
/// when the core reads a file of that size. In plain Rust for `cargo test`.
#[must_use]
pub fn refused_by_size(bytes: u64) -> Option<RefusedFile> {
    ReadError::of_size(bytes).map(RefusedFile::from)
}

/// Why a file of `bytes` bytes is refused from its size alone, so that the page never reads
/// the text of a file the core would refuse (`specs.md`, Opening builds): the rule of the core,
/// not a copy of its limit. A `u64`, a `bigint` in JavaScript: wasm-bindgen would take a file of
/// 4 GiB or more modulo 2³² as a `u32`, as a small one.
///
/// # Errors
///
/// When the result can't be made a JavaScript object, which it never is.
#[wasm_bindgen(js_name = refusedBySize)]
pub fn refused_by_size_of_file(bytes: u64) -> Result<Option<Ts<RefusedFile>>, JsError> {
    Ok(refused_by_size(bytes)
        .map(|refused| Ts::from_rust(&refused))
        .transpose()?)
}

impl OpenedBuild {
    /// What the page shows of a build.
    pub(crate) fn of(build: &Build) -> Self {
        let description = build.description_markup();
        let guide = Guide::of(build.link.as_deref(), description.as_ref()).map(BuildGuide::from);
        let changing_levels = build.changing_levels();
        Self {
            content_key: build.content_key(),
            warnings: BuildWarnings::of(build, &changing_levels),
            levels: BuildLevels::of(build, changing_levels),
            totals: build.held_totals().into(),
            gem_entries: GemEntry::list_of(build),
            description: description.map(MarkupText::from),
            guide,
            name: build.shown_name().map(Cow::into_owned),
            author: build.shown_author().map(Cow::into_owned),
            ascendancy: build.ascendancy.get().cloned(),
        }
    }
}

/// The build of the bytes of a file, kept in the module of the core, or why it is refused, in
/// plain Rust for `cargo test`.
///
/// # Errors
///
/// Why the file is refused. Not an exception: a file of a stranger that isn't a build is
/// expected.
pub fn read_file(bytes: &[u8]) -> Result<KeptBuild, RefusedFile> {
    Ok(KeptBuild::new(Build::read_bytes(bytes)?))
}

/// The build of the bytes of a file, kept in the module of the core, or why it is refused: the
/// bytes as they are on the disk, a `Uint8Array` in JavaScript, so that the core measures the
/// file and not its text, and says when it isn't text. A file refused is a value, never an
/// exception: a file of a stranger that isn't a build is expected.
///
/// # Errors
///
/// When the reason of a file refused can't be made a JavaScript object, which it never is.
#[wasm_bindgen(js_name = readBuildFile, unchecked_return_type = "KeptBuild | RefusedFile")]
pub fn read_build_file(bytes: &[u8]) -> Result<JsValue, JsError> {
    Ok(match read_file(bytes) {
        Ok(build) => build.into(),
        Err(refused) => Ts::from_rust(&refused)?.into(),
    })
}

#[cfg(test)]
mod tests;
