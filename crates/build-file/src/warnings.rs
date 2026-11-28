//! The warnings of a build that the file alone tells (`specs.md`, Unknown and invalid entries):
//! the entries whose levels apply at none, those ignored, the levels of too many changes. The
//! unknown ids are told by the page, which holds the game data.

use crate::levels::SupportLevels;
use crate::{
    Build, ChangingLevels, IgnoredEntry, InvalidInterval, LevelChangeCount, LevelRange,
    SupportOnSkill,
};

/// The most changes a level may have without a warning: no player changes a thousand things at a
/// level, where the levels of the corpus change 27 at most (the owner, 2026-11-28).
pub const MOST_CHANGES_WITHOUT_WARNING: usize = 1000;

/// The warnings of the entries of a build, each list in the order of the file: the passives,
/// each skill followed by its supports, the hints of the inventory.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct EntryWarnings<'a> {
    /// The entries whose `level_interval` is invalid.
    pub invalid_intervals: Vec<InvalidInterval<'a>>,
    /// The supports whose valid levels never meet the valid levels of their skill.
    pub supports_outside_their_skill: Vec<SupportOutsideItsSkill<'a>>,
    /// The entries whose id is longer than [`crate::MAX_ID_BYTES`].
    pub ignored_entries: Vec<IgnoredEntry<'a>>,
}

/// A support whose levels never meet those of its skill: it applies at no level.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct SupportOutsideItsSkill<'a> {
    pub support: SupportOnSkill<'a>,
    pub support_levels: LevelRange,
    pub skill_levels: LevelRange,
}

impl Build {
    /// The warnings of the entries of the build that the file alone tells.
    #[must_use]
    pub fn entry_warnings(&self) -> EntryWarnings<'_> {
        EntryWarnings {
            invalid_intervals: self.invalid_intervals(),
            supports_outside_their_skill: self.supports_outside_their_skill().collect(),
            ignored_entries: self.ignored_entries().collect(),
        }
    }

    /// The supports whose valid levels never meet the valid levels of their skill, in the order
    /// of the file; neither of them ignored.
    fn supports_outside_their_skill(&self) -> impl Iterator<Item = SupportOutsideItsSkill<'_>> {
        self.skills_read().flat_map(|skill| {
            skill.supports_read().filter_map(move |support| {
                match SupportLevels::of(support, skill) {
                    SupportLevels::Outside {
                        support_levels,
                        skill_levels,
                    } => Some(SupportOutsideItsSkill {
                        support: SupportOnSkill {
                            id: support.id(),
                            skill: skill.id(),
                        },
                        support_levels,
                        skill_levels,
                    }),
                    SupportLevels::Applying(_) | SupportLevels::Never => None,
                }
            })
        })
    }
}

impl ChangingLevels {
    /// The levels of more than [`MOST_CHANGES_WITHOUT_WARNING`] changes, from the lowest to the
    /// highest.
    pub fn crowded_levels(&self) -> impl Iterator<Item = LevelChangeCount> + '_ {
        let change_counts = self.change_counts.iter().copied();
        change_counts
            .filter(|level_change_count| level_change_count.changes > MOST_CHANGES_WITHOUT_WARNING)
    }
}

#[cfg(test)]
mod corpus;
#[cfg(test)]
mod tests;
