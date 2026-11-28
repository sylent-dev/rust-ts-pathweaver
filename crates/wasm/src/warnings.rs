//! The warnings of a build the file alone tells, as the interface reads them (`specs.md`,
//! Unknown and invalid entries): the interface adds the unknown ids, which it tells from the game
//! data, and writes them all by part.

use pathweaver_build_file::{
    Build, ChangingLevels, EntryName, IgnoredEntry, InvalidInterval, LevelInterval, LevelRange,
    SupportOutsideItsSkill,
};
use serde::Serialize;
use tsify::Tsify;

use crate::kept_build::SlotHint;
use crate::read::LevelChangeCount;

/// The warnings of a build the file alone tells, each list in the order of the file: the
/// passives, each skill followed by its supports, the hints of the inventory.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Tsify)]
#[serde(rename_all = "camelCase")]
pub struct BuildWarnings {
    /// The entries whose `level_interval` is invalid, which apply at no level.
    pub invalid_intervals: Vec<InvalidIntervalWarning>,
    /// The supports whose levels never meet those of their skill, which apply at no level.
    pub supports_outside_their_skill: Vec<SupportOutsideWarning>,
    /// The levels of more than [`pathweaver_build_file::MOST_CHANGES_WITHOUT_WARNING`] changes,
    /// from the lowest to the highest.
    pub crowded_levels: Vec<LevelChangeCount>,
    /// The entries ignored, their id longer than [`pathweaver_build_file::MAX_ID_BYTES`].
    pub ignored: Vec<IgnoredWarning>,
}

/// An entry whose `level_interval` is invalid, [`InvalidInterval`] as the interface reads it.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Tsify)]
#[serde(rename_all = "camelCase")]
pub struct InvalidIntervalWarning {
    pub entry: WarnedEntry,
    /// The interval as the file writes it.
    pub interval: WrittenInterval,
}

/// An entry of a build by its ids, [`EntryName`] as the interface reads it.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Tsify)]
#[serde(
    tag = "kind",
    rename_all = "camelCase",
    rename_all_fields = "camelCase"
)]
pub enum WarnedEntry {
    Passive { id: String },
    Skill { id: String },
    Support { id: String, skill: String },
    Hint { hint: SlotHint },
}

/// The numbers of an interval written as a list that cross the bridge, its first: one interval of
/// a file of 1 MB may hold 524,000 numbers, which the warnings write as `[1, 2, 3, …]`
/// (`specs.md`, Unknown and invalid entries).
pub const INTERVAL_NUMBERS_SHOWN: usize = 3;

/// A `level_interval` as the file writes it, [`LevelInterval`] as the interface reads it: a
/// number, or a list of numbers cut after its first [`INTERVAL_NUMBERS_SHOWN`].
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Tsify)]
#[serde(
    tag = "kind",
    rename_all = "camelCase",
    rename_all_fields = "camelCase"
)]
pub enum WrittenInterval {
    Level {
        level: u32,
    },
    Levels {
        /// Its first numbers, [`INTERVAL_NUMBERS_SHOWN`] at most.
        first_numbers: Vec<u32>,
        /// Whether the list holds more numbers than its first.
        is_cut: bool,
    },
}

/// A support whose levels never meet those of its skill, [`SupportOutsideItsSkill`] as the
/// interface reads it.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Tsify)]
#[serde(rename_all = "camelCase")]
pub struct SupportOutsideWarning {
    pub id: String,
    pub skill: String,
    pub levels: WarnedLevels,
    pub skill_levels: WarnedLevels,
}

/// Levels that follow one another, [`LevelRange`] as the interface reads it.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Tsify)]
#[serde(rename_all = "camelCase")]
pub struct WarnedLevels {
    pub first: u32,
    /// Included.
    pub last: u32,
}

/// An entry ignored, [`IgnoredEntry`] as the interface reads it: never its whole id, which may
/// be as long as the file.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Tsify)]
#[serde(rename_all = "camelCase")]
pub struct IgnoredWarning {
    /// The start of its id the warnings show ([`IgnoredEntry::id_start`]).
    pub id_start: String,
    /// The length of its whole id, in bytes.
    pub id_bytes: usize,
    pub what: IgnoredWhat,
}

/// What an entry ignored is, [`pathweaver_build_file::IgnoredWhat`] as the interface reads it.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Tsify)]
#[serde(
    tag = "kind",
    rename_all = "camelCase",
    rename_all_fields = "camelCase"
)]
pub enum IgnoredWhat {
    Passive,
    /// A skill, ignored with its supports, however many.
    Skill {
        supports: usize,
    },
    /// A support, on its skill.
    Support {
        skill: String,
    },
    /// A hint, by the id of its slot.
    Slot,
    /// A hint, by its unique, on its slot.
    Unique {
        slot: String,
    },
}

impl BuildWarnings {
    /// The warnings of a build, the crowded levels read from the changes the page reads already.
    pub(crate) fn of(build: &Build, changing: &ChangingLevels) -> Self {
        let warnings = build.entry_warnings();
        Self {
            invalid_intervals: warnings.invalid_intervals.iter().map(Into::into).collect(),
            supports_outside_their_skill: (warnings.supports_outside_their_skill.iter())
                .map(Into::into)
                .collect(),
            crowded_levels: changing.crowded_levels().map(Into::into).collect(),
            ignored: warnings.ignored.iter().map(Into::into).collect(),
        }
    }
}

impl From<&InvalidInterval<'_>> for InvalidIntervalWarning {
    fn from(invalid: &InvalidInterval<'_>) -> Self {
        Self {
            entry: invalid.entry.into(),
            interval: invalid.interval.into(),
        }
    }
}

impl From<EntryName<'_>> for WarnedEntry {
    fn from(entry: EntryName<'_>) -> Self {
        match entry {
            EntryName::Passive { id } => Self::Passive { id: id.to_owned() },
            EntryName::Skill { id } => Self::Skill { id: id.to_owned() },
            EntryName::Support(support) => Self::Support {
                id: support.id.to_owned(),
                skill: support.skill.to_owned(),
            },
            EntryName::Hint(hint) => Self::Hint { hint: hint.into() },
        }
    }
}

impl From<&LevelInterval> for WrittenInterval {
    fn from(interval: &LevelInterval) -> Self {
        match interval {
            LevelInterval::Level(level) => Self::Level { level: *level },
            LevelInterval::Levels(levels) => Self::Levels {
                first_numbers: (levels.iter().take(INTERVAL_NUMBERS_SHOWN).copied()).collect(),
                is_cut: levels.len() > INTERVAL_NUMBERS_SHOWN,
            },
        }
    }
}

impl From<&SupportOutsideItsSkill<'_>> for SupportOutsideWarning {
    fn from(outside: &SupportOutsideItsSkill<'_>) -> Self {
        Self {
            id: outside.support.id.to_owned(),
            skill: outside.support.skill.to_owned(),
            levels: outside.levels.into(),
            skill_levels: outside.skill_levels.into(),
        }
    }
}

impl From<LevelRange> for WarnedLevels {
    fn from(levels: LevelRange) -> Self {
        Self {
            first: levels.first(),
            last: levels.last(),
        }
    }
}

impl From<&IgnoredEntry<'_>> for IgnoredWarning {
    fn from(ignored: &IgnoredEntry<'_>) -> Self {
        Self {
            id_start: ignored.id_start().to_owned(),
            id_bytes: ignored.id.len(),
            what: ignored.what.into(),
        }
    }
}

impl From<pathweaver_build_file::IgnoredWhat<'_>> for IgnoredWhat {
    fn from(what: pathweaver_build_file::IgnoredWhat<'_>) -> Self {
        use pathweaver_build_file::IgnoredWhat as Ignored;
        match what {
            Ignored::Passive => Self::Passive,
            Ignored::Skill { supports } => Self::Skill { supports },
            Ignored::Support { skill } => Self::Support {
                skill: skill.to_owned(),
            },
            Ignored::Slot => Self::Slot,
            Ignored::Unique { slot } => Self::Unique {
                slot: slot.to_owned(),
            },
        }
    }
}

#[cfg(test)]
mod tests;
