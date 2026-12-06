//! The skills of a build at a level as its rows show them (`specs.md`, Skills): the entries of
//! the file, not the things held, which [`Build::at_level`] gives once each; two lines of the
//! same skill with different intervals are two entries, and only the one that applies is shown.

use std::collections::BTreeSet;

use crate::held::text_without_spaces_around;
use crate::held_levels::{Arrival, Holds};
use crate::levels::SupportLevels;
use crate::{Build, Change, HeldLevels, SupportOnSkill, WithoutTheTree};

/// An entry of a skill that applies at a level, with those of its supports that apply there
/// too.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct SkillRow<'a> {
    pub id: &'a str,
    /// The note of its author, without the spaces around it; none when it is only spaces.
    pub note: Option<&'a str>,
    /// Whether the skill comes at the level, as its changes say: a skill set again by another
    /// entry at the level isn't new.
    pub is_new: bool,
    /// The levels the skill is held at around the level, its entries merged, as its card says.
    pub held: HeldLevels,
    /// In the order of the file.
    pub supports: Vec<SupportRow<'a>>,
}

/// An entry of a support that applies at a level with its skill.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct SupportRow<'a> {
    pub id: &'a str,
    /// The note of its author, without the spaces around it; none when it is only spaces.
    pub note: Option<&'a str>,
    /// Whether the support comes onto a skill already there at the level, as its changes say:
    /// one that comes with its skill isn't, the skill is.
    pub is_new: bool,
    /// The levels the support is held at on its skill around the level, its entries merged, as
    /// its card says: where both it and its skill apply (a support set from level 1 under a
    /// skill that comes at 59 is held from 59), and one that comes with its skill comes at the
    /// level.
    pub held: HeldLevels,
}

/// The gems that come at a level, as its changes say.
struct GemsAdded<'a> {
    skills: BTreeSet<&'a str>,
    supports: BTreeSet<SupportOnSkill<'a>>,
}

impl<'a> GemsAdded<'a> {
    /// The skills and the supports the changes add.
    fn of(changes: &[Change<'a>]) -> Self {
        let mut added = Self {
            skills: BTreeSet::new(),
            supports: BTreeSet::new(),
        };
        for change in changes {
            match change {
                Change::SkillAdded { skill, .. } => {
                    added.skills.insert(skill.what);
                }
                Change::SupportAdded(support) => {
                    added.supports.insert(support.what);
                }
                Change::SkillRemoved { .. }
                | Change::SupportRemoved(_)
                | Change::PassivesTaken { .. }
                | Change::PassivesGivenBack(_)
                | Change::HintAdded(_)
                | Change::HintReplaced { .. }
                | Change::HintRemoved(_)
                | Change::SkillNoteChanged(_)
                | Change::SupportNoteChanged(_)
                | Change::HintTextChanged(_) => {}
            }
        }
        added
    }
}

/// The holds of each skill, and of each support on each skill, by their ids.
struct HoldsOfGems<'a> {
    skills: Holds<&'a str>,
    supports: Holds<SupportOnSkill<'a>>,
}

impl<'a> HoldsOfGems<'a> {
    /// The holds of the gems of a build, the entries that apply at no level left out.
    fn of(build: &'a Build) -> Self {
        Self {
            skills: Holds::of(build.skill_settings()),
            supports: Holds::of(build.support_settings()),
        }
    }
}

impl Build {
    /// The entries of the skills that apply at `level`, in the order of the file, each with
    /// those of its supports that apply there too, in the order of the file. None at a level
    /// a character doesn't have; nothing is new at the lowest level the build covers, which
    /// nothing comes before to compare with.
    #[must_use]
    pub fn skill_rows_at(&self, level: u32) -> Vec<SkillRow<'_>> {
        // The gems alone: the groups of the passives, which the tree tells, change nothing here.
        let added = GemsAdded::of(&self.changes_at(level, &WithoutTheTree));
        let holds = HoldsOfGems::of(self);
        let skills = self.skills_read().filter_map(|skill| {
            let levels = skill.levels().filter(|levels| levels.contains(level))?;
            let is_skill_new = added.skills.contains(skill.id());
            let supports = skill.supports_read().filter_map(|support| {
                let levels = SupportLevels::of(support, skill)
                    .applying_levels()
                    .filter(|levels| levels.contains(level))?;
                let support_on_skill = SupportOnSkill::of(support, skill);
                let is_new = added.supports.contains(&support_on_skill);
                let held_over = holds.supports.at(level, &support_on_skill, levels);
                let held = HeldLevels::of(held_over, Arrival::of(is_new || is_skill_new));
                Some(SupportRow {
                    id: support.id(),
                    note: text_without_spaces_around(support.additional_text()),
                    is_new,
                    held,
                })
            });
            let held_over = holds.skills.at(level, &skill.id(), levels);
            let held = HeldLevels::of(held_over, Arrival::of(is_skill_new));
            Some(SkillRow {
                id: skill.id(),
                note: text_without_spaces_around(skill.additional_text()),
                is_new: is_skill_new,
                held,
                supports: supports.collect(),
            })
        });
        skills.collect()
    }
}

#[cfg(test)]
mod tests;
