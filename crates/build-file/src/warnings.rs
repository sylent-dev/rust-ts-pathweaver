//! The warnings of a build that the file alone tells (`specs.md`, Unknown and invalid entries):
//! the entries whose levels apply at none, those ignored, the levels of too many changes. The
//! unknown ids are told by the page, which holds the game data.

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
    pub ignored: Vec<IgnoredEntry<'a>>,
}

/// A support whose levels never meet those of its skill: it applies at no level.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct SupportOutsideItsSkill<'a> {
    pub support: SupportOnSkill<'a>,
    pub levels: LevelRange,
    pub skill_levels: LevelRange,
}

impl Build {
    /// The warnings of the entries of the build that the file alone tells.
    #[must_use]
    pub fn entry_warnings(&self) -> EntryWarnings<'_> {
        EntryWarnings {
            invalid_intervals: self.invalid_intervals(),
            supports_outside_their_skill: self.supports_outside_their_skill().collect(),
            ignored: self.ignored_entries().collect(),
        }
    }

    /// The supports whose valid levels never meet the valid levels of their skill, in the order
    /// of the file; neither of them ignored.
    fn supports_outside_their_skill(&self) -> impl Iterator<Item = SupportOutsideItsSkill<'_>> {
        let skills = self.skills.get().into_iter().flatten();
        skills.flat_map(|skill| {
            let skill_levels = skill.levels();
            let supports = skill.supports().iter();
            supports.filter_map(move |support| {
                let (skill_levels, levels) = skill_levels.zip(support.levels())?;
                levels
                    .shared_with(skill_levels)
                    .is_none()
                    .then_some(SupportOutsideItsSkill {
                        support: SupportOnSkill {
                            id: support.id(),
                            skill: skill.id(),
                        },
                        levels,
                        skill_levels,
                    })
            })
        })
    }
}

impl ChangingLevels {
    /// The levels of more than [`MOST_CHANGES_WITHOUT_WARNING`] changes, from the lowest to the
    /// highest.
    pub fn crowded_levels(&self) -> impl Iterator<Item = LevelChangeCount> + '_ {
        let counts = self.change_counts.iter().copied();
        counts.filter(|count| count.changes > MOST_CHANGES_WITHOUT_WARNING)
    }
}

#[cfg(test)]
mod corpus;
#[cfg(test)]
mod tests;
