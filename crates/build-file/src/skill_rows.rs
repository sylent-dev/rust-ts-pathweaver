//! The skills of a build at a level as its rows show them (`specs.md`, Skills): the entries of
//! the file, not the things held, which [`Build::at_level`] gives once each; two lines of the
//! same skill with different intervals are two entries, and only the one that applies is shown.

use std::collections::BTreeSet;

use crate::held::note;
use crate::levels::SupportLevels;
use crate::{Build, Change, LevelRange, SupportOnSkill};

/// An entry of a skill that applies at a level, with those of its supports that apply there
/// too.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct SkillRow<'a> {
    pub id: &'a str,
    /// The levels the entry applies at.
    pub levels: LevelRange,
    /// The note of its author, without the spaces around it; none when it is only spaces.
    pub note: Option<&'a str>,
    /// Whether the skill comes at the level, as its changes say: a skill set again by another
    /// entry at the level isn't new.
    pub is_new: bool,
    /// In the order of the file.
    pub supports: Vec<SupportRow<'a>>,
}

/// An entry of a support that applies at a level with its skill.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct SupportRow<'a> {
    pub id: &'a str,
    /// The levels both it and its skill apply at: a support set from level 1 under a skill that
    /// comes at 59 applies from 59.
    pub levels: LevelRange,
    /// The note of its author, without the spaces around it; none when it is only spaces.
    pub note: Option<&'a str>,
    /// Whether the support comes onto a skill already there at the level, as its changes say:
    /// one that comes with its skill isn't, the skill is.
    pub is_new: bool,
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

impl Build {
    /// The entries of the skills that apply at `level`, in the order of the file, each with
    /// those of its supports that apply there too, in the order of the file. None at a level
    /// a character doesn't have; nothing is new at the lowest level the build covers, which
    /// nothing comes before to compare with.
    #[must_use]
    pub fn skill_rows_at(&self, level: u32) -> Vec<SkillRow<'_>> {
        let added = GemsAdded::of(&self.changes_at(level));
        let skills = self.skills_read().filter_map(|skill| {
            let levels = skill.levels().filter(|levels| levels.contains(level))?;
            let supports = skill.supports_read().filter_map(|support| {
                let levels = SupportLevels::of(support, skill)
                    .applying_levels()
                    .filter(|levels| levels.contains(level))?;
                let support_on_skill = SupportOnSkill {
                    id: support.id(),
                    skill: skill.id(),
                };
                Some(SupportRow {
                    id: support.id(),
                    levels,
                    note: note(support.additional_text()),
                    is_new: added.supports.contains(&support_on_skill),
                })
            });
            Some(SkillRow {
                id: skill.id(),
                levels,
                note: note(skill.additional_text()),
                is_new: added.skills.contains(skill.id()),
                supports: supports.collect(),
            })
        });
        skills.collect()
    }
}

#[cfg(test)]
mod tests;
