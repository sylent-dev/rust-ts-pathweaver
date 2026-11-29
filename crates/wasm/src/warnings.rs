//! The warnings of a build the file alone tells, as the interface reads them (`specs.md`,
//! Unknown and invalid entries): the interface adds the unknown ids, which it tells from the game
//! data, and writes them all by part.

use pathweaver_build_file::{
    Build, ChangingLevels, EntryName, EntryWarnings, IgnoredEntry, InvalidInterval, ShownInterval,
    SupportOnSkill, SupportOutsideItsSkill,
};
use serde::Serialize;
use tsify::Tsify;

use crate::hints::SlotHint;
use crate::levels::{FirstAndLastLevels, LevelChangeCount};

/// The warnings of a build the file alone tells, each list in the order of the file: the
/// passives, each skill followed by its supports, the hints of the inventory.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Tsify)]
#[serde(rename_all = "camelCase")]
pub struct BuildWarnings {
    /// The entries whose `level_interval` is invalid, which apply at no level.
    pub invalid_intervals: Vec<InvalidIntervalWarning>,
    /// The supports whose levels never meet those of their skill, which apply at no level.
    pub supports_outside_their_skill: Vec<SupportOutsideItsSkillWarning>,
    /// The levels of more than [`pathweaver_build_file::MOST_CHANGES_WITHOUT_WARNING`] changes,
    /// from the lowest to the highest.
    pub crowded_levels: Vec<LevelChangeCount>,
    /// The entries ignored, their id longer than [`pathweaver_build_file::MAX_ID_BYTES`].
    pub ignored_entries: Vec<IgnoredEntryWarning>,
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

/// A `level_interval` as the file writes it, [`ShownInterval`] as the interface reads it: a
/// number, or a list of numbers cut by the core after its first
/// [`pathweaver_build_file::INTERVAL_NUMBERS_SHOWN`].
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
        /// Its first numbers, [`pathweaver_build_file::INTERVAL_NUMBERS_SHOWN`] at most.
        first_numbers: Vec<u32>,
        /// Whether the list holds more numbers than its first.
        is_cut: bool,
    },
}

/// A support whose levels never meet those of its skill, [`SupportOutsideItsSkill`] as the
/// interface reads it.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Tsify)]
#[serde(rename_all = "camelCase")]
pub struct SupportOutsideItsSkillWarning {
    pub id: String,
    pub skill: String,
    pub support_levels: FirstAndLastLevels,
    pub skill_levels: FirstAndLastLevels,
}

/// An entry ignored, [`IgnoredEntry`] as the interface reads it: never its whole id, which may
/// be as long as the file.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Tsify)]
#[serde(rename_all = "camelCase")]
pub struct IgnoredEntryWarning {
    /// The start of its id the warnings show ([`IgnoredEntry::id_start`]).
    pub id_start: String,
    /// The length of its whole id, in bytes.
    pub id_length_in_bytes: usize,
    pub entry_kind: IgnoredEntryKind,
}

/// What an entry ignored is, [`pathweaver_build_file::IgnoredEntryKind`] as the interface reads it.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Tsify)]
#[serde(
    tag = "kind",
    rename_all = "camelCase",
    rename_all_fields = "camelCase"
)]
pub enum IgnoredEntryKind {
    Passive,
    /// A skill, ignored with its supports, however many.
    Skill {
        support_count: usize,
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
    pub(crate) fn of(build: &Build, changing_levels: &ChangingLevels) -> Self {
        let EntryWarnings {
            invalid_intervals,
            supports_outside_their_skill,
            ignored_entries,
        } = build.entry_warnings();
        Self {
            invalid_intervals: invalid_intervals.iter().map(Into::into).collect(),
            supports_outside_their_skill: supports_outside_their_skill
                .iter()
                .map(Into::into)
                .collect(),
            crowded_levels: changing_levels.crowded_levels().map(Into::into).collect(),
            ignored_entries: ignored_entries.iter().map(Into::into).collect(),
        }
    }
}

impl From<&InvalidInterval<'_>> for InvalidIntervalWarning {
    fn from(invalid_interval: &InvalidInterval<'_>) -> Self {
        let &InvalidInterval { entry, interval } = invalid_interval;
        Self {
            entry: entry.into(),
            interval: interval.shown().into(),
        }
    }
}

impl From<EntryName<'_>> for WarnedEntry {
    fn from(entry: EntryName<'_>) -> Self {
        match entry {
            EntryName::Passive { id } => Self::Passive { id: id.to_owned() },
            EntryName::Skill { id } => Self::Skill { id: id.to_owned() },
            EntryName::Support(SupportOnSkill { id, skill }) => Self::Support {
                id: id.to_owned(),
                skill: skill.to_owned(),
            },
            EntryName::Hint(hint) => Self::Hint { hint: hint.into() },
        }
    }
}

impl From<ShownInterval<'_>> for WrittenInterval {
    fn from(interval: ShownInterval<'_>) -> Self {
        match interval {
            ShownInterval::Level(level) => Self::Level { level },
            ShownInterval::Levels {
                first_numbers,
                is_cut,
            } => Self::Levels {
                first_numbers: first_numbers.to_vec(),
                is_cut,
            },
        }
    }
}

impl From<&SupportOutsideItsSkill<'_>> for SupportOutsideItsSkillWarning {
    fn from(support_outside: &SupportOutsideItsSkill<'_>) -> Self {
        let &SupportOutsideItsSkill {
            support: SupportOnSkill { id, skill },
            support_levels,
            skill_levels,
        } = support_outside;
        Self {
            id: id.to_owned(),
            skill: skill.to_owned(),
            support_levels: support_levels.into(),
            skill_levels: skill_levels.into(),
        }
    }
}

impl From<&IgnoredEntry<'_>> for IgnoredEntryWarning {
    fn from(ignored_entry: &IgnoredEntry<'_>) -> Self {
        let &IgnoredEntry { id, entry_kind } = ignored_entry;
        Self {
            id_start: ignored_entry.id_start().to_owned(),
            id_length_in_bytes: id.len(),
            entry_kind: entry_kind.into(),
        }
    }
}

impl From<pathweaver_build_file::IgnoredEntryKind<'_>> for IgnoredEntryKind {
    fn from(entry_kind: pathweaver_build_file::IgnoredEntryKind<'_>) -> Self {
        use pathweaver_build_file::IgnoredEntryKind as CoreIgnoredEntryKind;
        match entry_kind {
            CoreIgnoredEntryKind::Passive => Self::Passive,
            CoreIgnoredEntryKind::Skill { support_count } => Self::Skill { support_count },
            CoreIgnoredEntryKind::Support { skill } => Self::Support {
                skill: skill.to_owned(),
            },
            CoreIgnoredEntryKind::Slot => Self::Slot,
            CoreIgnoredEntryKind::Unique { slot } => Self::Unique {
                slot: slot.to_owned(),
            },
        }
    }
}

#[cfg(test)]
mod tests;
