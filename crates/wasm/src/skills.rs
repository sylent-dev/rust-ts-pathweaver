//! The skills of a build at a level as the interface reads them, the rows of its Overview and
//! the cards of its Skills tab (`specs.md`, Skills).

use pathweaver_build_file::{SkillRow, SupportRow};
use serde::Serialize;
use tsify::Tsify;

use crate::held_levels::ShownHeldLevels;
use crate::markup::{MarkupText, note_markup};

/// The skills of a build at a level, as its rows show them (`specs.md`, Skills).
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Tsify)]
#[serde(rename_all = "camelCase")]
pub struct ShownSkills {
    /// In the order of the file.
    pub skills: Vec<ShownSkill>,
}

/// An entry of a skill that applies at a level, [`SkillRow`] as the interface reads it: its gem
/// by its id, which the interface names from the game data.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Tsify)]
#[serde(rename_all = "camelCase")]
pub struct ShownSkill {
    pub id: String,
    /// The levels the skill is held at around the level, as its card says them.
    pub held: ShownHeldLevels,
    /// The note of its author with its markup, none without one.
    pub note: Option<MarkupText>,
    /// Whether the skill comes at the level.
    pub is_new: bool,
    /// Those of its supports that apply at the level too, in the order of the file.
    pub supports: Vec<ShownSupport>,
}

/// An entry of a support that applies at a level with its skill, [`SupportRow`] as the
/// interface reads it.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Tsify)]
#[serde(rename_all = "camelCase")]
pub struct ShownSupport {
    pub id: String,
    /// The levels it is held at on its skill around the level, as its card says them.
    pub held: ShownHeldLevels,
    /// The note of its author with its markup, none without one.
    pub note: Option<MarkupText>,
    /// Whether the support comes at the level onto a skill already there.
    pub is_new: bool,
}

impl From<Vec<SkillRow<'_>>> for ShownSkills {
    fn from(rows: Vec<SkillRow<'_>>) -> Self {
        Self {
            skills: rows.iter().map(ShownSkill::from).collect(),
        }
    }
}

impl From<&SkillRow<'_>> for ShownSkill {
    fn from(skill: &SkillRow<'_>) -> Self {
        let &SkillRow {
            id,
            note,
            is_new,
            held,
            ref supports,
        } = skill;
        Self {
            id: id.to_owned(),
            held: held.into(),
            note: note.map(note_markup),
            is_new,
            supports: supports.iter().map(ShownSupport::from).collect(),
        }
    }
}

impl From<&SupportRow<'_>> for ShownSupport {
    fn from(support: &SupportRow<'_>) -> Self {
        let &SupportRow {
            id,
            note,
            is_new,
            held,
        } = support;
        Self {
            id: id.to_owned(),
            held: held.into(),
            note: note.map(note_markup),
            is_new,
        }
    }
}

#[cfg(test)]
mod tests;
