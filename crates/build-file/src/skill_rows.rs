//! The skills of a build at a level as its rows show them (`specs.md`, Skills): the entries of
//! the file, not the things held, which [`Build::at_level`] gives once each; two lines of the
//! same skill with different intervals are two entries, and only the one that applies is shown.

use std::collections::{BTreeMap, BTreeSet};

use crate::held::{Setting, text_without_spaces_around};
use crate::levels::SupportLevels;
use crate::{Build, Change, HIGHEST_LEVEL, LOWEST_LEVEL, LevelRange, SupportOnSkill};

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

/// Since when a gem is held at a level, as its card says it (`specs.md`, Skills: « New at level
/// 59 », « From level 23 », « From the start »).
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum HeldSince {
    /// It comes at the level: a skill, a support onto a skill already there or with its skill.
    ComesAtLevel,
    /// It is held since this level, past the lowest of a character.
    Level(u32),
    /// It is held since the lowest level of a character.
    TheStart,
}

/// The levels a gem is held at around a level: the entries of the same gem (of the same
/// support on the same skill) that follow one another or overlap are one hold, so that a guide
/// that writes Lightning Arrow from 1 to 5, then from 6 to 14, holds it from the start to 14.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct HeldLevels {
    pub since: HeldSince,
    /// The last level it is held at, none when it is held to the highest level of a character.
    pub until: Option<u32>,
}

impl HeldLevels {
    /// The hold over `levels` of a gem that doesn't come at the level, as its changes say:
    /// held before it, or at the lowest level the build covers.
    fn over(levels: LevelRange) -> Self {
        let since = if levels.first() > LOWEST_LEVEL {
            HeldSince::Level(levels.first())
        } else {
            HeldSince::TheStart
        };
        Self {
            since,
            until: Self::until_of(levels),
        }
    }

    /// The hold over `levels` of a gem that comes at the level.
    fn coming_at_level(levels: LevelRange) -> Self {
        Self {
            since: HeldSince::ComesAtLevel,
            until: Self::until_of(levels),
        }
    }

    /// The last level of `levels`, none when it is the highest level of a character.
    fn until_of(levels: LevelRange) -> Option<u32> {
        (levels.last() < HIGHEST_LEVEL).then_some(levels.last())
    }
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

/// The holds of each skill, and of each support on each skill, by their ids: the levels of
/// their entries that follow one another or overlap, merged, sorted, apart from one another.
struct HoldsOfGems<'a> {
    skills: BTreeMap<&'a str, Vec<LevelRange>>,
    supports: BTreeMap<SupportOnSkill<'a>, Vec<LevelRange>>,
}

impl<'a> HoldsOfGems<'a> {
    /// The holds of the gems of a build, the entries that apply at no level left out.
    fn of(build: &'a Build) -> Self {
        Self {
            skills: holds_of(build.skill_settings()),
            supports: holds_of(build.support_settings()),
        }
    }
}

/// The holds of the things a list of a build sets, by thing: the levels of their entries that
/// follow one another or overlap, merged, sorted; the entries that apply at no level left out.
fn holds_of<'a, T: Ord>(
    settings: impl Iterator<Item = Setting<'a, T>>,
) -> BTreeMap<T, Vec<LevelRange>> {
    let mut holds: BTreeMap<T, Vec<LevelRange>> = BTreeMap::new();
    for setting in settings {
        if let Some(levels) = setting.levels {
            holds.entry(setting.what).or_default().push(levels);
        }
    }
    for levels in holds.values_mut() {
        *levels = merged(std::mem::take(levels));
    }
    holds
}

/// The levels of entries, those that follow one another or overlap merged, sorted.
fn merged(mut entries: Vec<LevelRange>) -> Vec<LevelRange> {
    entries.sort_unstable_by_key(|levels| levels.first());
    let mut holds: Vec<LevelRange> = Vec::with_capacity(entries.len());
    for levels in entries {
        match holds.last_mut() {
            Some(hold) if levels.first() <= hold.last().saturating_add(1) => {
                *hold = hold.stretched_to(levels);
            }
            _ => holds.push(levels),
        }
    }
    holds
}

/// The hold of a gem that holds `level`, among its holds; the levels of its entry when none
/// does, which never happens for an entry that applies there.
fn hold_at(level: u32, entry: LevelRange, holds: Option<&[LevelRange]>) -> LevelRange {
    let hold = holds.and_then(|holds| holds.iter().find(|hold| hold.contains(level)));
    hold.copied().unwrap_or(entry)
}

impl Build {
    /// The entries of the skills that apply at `level`, in the order of the file, each with
    /// those of its supports that apply there too, in the order of the file. None at a level
    /// a character doesn't have; nothing is new at the lowest level the build covers, which
    /// nothing comes before to compare with.
    #[must_use]
    pub fn skill_rows_at(&self, level: u32) -> Vec<SkillRow<'_>> {
        let added = GemsAdded::of(&self.changes_at(level));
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
                let hold_at_level = hold_at(
                    level,
                    levels,
                    holds.supports.get(&support_on_skill).map(Vec::as_slice),
                );
                let held = if is_new || is_skill_new {
                    HeldLevels::coming_at_level(hold_at_level)
                } else {
                    HeldLevels::over(hold_at_level)
                };
                Some(SupportRow {
                    id: support.id(),
                    note: text_without_spaces_around(support.additional_text()),
                    is_new,
                    held,
                })
            });
            let hold_at_level = hold_at(
                level,
                levels,
                holds.skills.get(skill.id()).map(Vec::as_slice),
            );
            let held = if is_skill_new {
                HeldLevels::coming_at_level(hold_at_level)
            } else {
                HeldLevels::over(hold_at_level)
            };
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
