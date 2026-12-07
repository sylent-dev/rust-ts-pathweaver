//! What changes at a level of a build as the interface reads it, the lines of its window of
//! « N changes » (`specs.md`, The level).

use pathweaver_build_file::{Change, WeaponSet};
use serde::Serialize;
use tsify::Tsify;

use crate::hints::{HintedItem, SlotHint};
use crate::markup::ShownAuthorNotes;

/// What changes at a level of a build, as its window of « N changes » shows it.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Tsify)]
#[serde(rename_all = "camelCase")]
pub struct ShownChanges {
    /// Its lines, the first [`pathweaver_build_file::CHANGES_SHOWN`] at most, in the order of
    /// the categories: the skills, the supports, the passives, the hints of the inventory, the
    /// notes; each in the order of the file.
    pub changes: Vec<LevelChange>,
    /// How many changes come after them, not sent.
    pub more: usize,
}

/// One change of a build at a level, [`Change`] as the interface reads it: a gem, a hint or a
/// note counts as one change, each group of passives as one. Its gems and passives by their
/// ids, which the interface names from the game data; the things it brings by their number,
/// which the window says (« with 3 supports », « 12 passives »); the notes of the author on a
/// gem that comes or is set again, which the card of its mark shows, several when entries set it
/// with different notes, the first [`pathweaver_build_file::NOTES_SHOWN`] sent.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Tsify)]
#[serde(
    tag = "kind",
    rename_all = "camelCase",
    rename_all_fields = "camelCase"
)]
pub enum LevelChange {
    /// A skill comes, with its supports.
    SkillAdded {
        id: String,
        support_count: usize,
        author_notes: ShownAuthorNotes,
    },
    /// A skill goes, and its supports with it.
    SkillRemoved { id: String },
    /// A support comes onto a skill already there.
    SupportAdded {
        id: String,
        skill: String,
        author_notes: ShownAuthorNotes,
    },
    /// A support leaves a skill that stays.
    SupportRemoved { id: String, skill: String },
    /// Passives taken in a group: a weapon set, or the ascendancy.
    PassivesTaken {
        group: PassiveGroup,
        passive_count: usize,
    },
    /// Passives given back, of every weapon set: a respec.
    PassivesGivenBack { passive_count: usize },
    /// A hint comes on a slot.
    HintAdded { hint: SlotHint },
    /// A hint comes on a slot where the hint of another item goes.
    HintReplaced { hint: SlotHint, before: HintedItem },
    /// A hint goes.
    HintRemoved { hint: SlotHint },
    /// A skill that stays is set again with other notes of its author: the new ones.
    SkillNoteChanged {
        id: String,
        author_notes: ShownAuthorNotes,
    },
    /// A support that stays on its skill is set again with other notes: the new ones.
    SupportNoteChanged {
        id: String,
        skill: String,
        author_notes: ShownAuthorNotes,
    },
    /// A hint that stays is set again with another text.
    HintTextChanged { hint: SlotHint },
}

/// The group of passives taken, [`pathweaver_build_file::PassiveGroup`] as the interface reads
/// it: its weapon set or its ascendancy, flat.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Tsify)]
#[serde(rename_all = "camelCase")]
pub enum PassiveGroup {
    /// In both weapon sets.
    Shared,
    /// Set I.
    First,
    /// Set II.
    Second,
    /// The own passives of an ascendancy, whatever their weapon set.
    Ascendancy,
}

impl From<pathweaver_build_file::ShownChanges<'_>> for ShownChanges {
    fn from(shown: pathweaver_build_file::ShownChanges<'_>) -> Self {
        let pathweaver_build_file::ShownChanges { changes, more } = shown;
        Self {
            changes: changes.iter().map(LevelChange::from).collect(),
            more,
        }
    }
}

impl From<&Change<'_>> for LevelChange {
    fn from(change: &Change<'_>) -> Self {
        match change {
            Change::SkillAdded { skill, supports } => Self::SkillAdded {
                id: skill.what.to_owned(),
                support_count: supports.len(),
                author_notes: (&skill.notes).into(),
            },
            Change::SkillRemoved { id } => Self::SkillRemoved {
                id: (*id).to_owned(),
            },
            Change::SupportAdded(support) => Self::SupportAdded {
                id: support.what.id.to_owned(),
                skill: support.what.skill.to_owned(),
                author_notes: (&support.notes).into(),
            },
            Change::SupportRemoved(support) => Self::SupportRemoved {
                id: support.id.to_owned(),
                skill: support.skill.to_owned(),
            },
            Change::PassivesTaken { group, passives } => Self::PassivesTaken {
                group: (*group).into(),
                passive_count: passives.len(),
            },
            Change::PassivesGivenBack(passives) => Self::PassivesGivenBack {
                passive_count: passives.len(),
            },
            Change::HintAdded(hint) => Self::HintAdded {
                hint: hint.what.into(),
            },
            Change::HintReplaced { hint, before } => Self::HintReplaced {
                hint: hint.what.into(),
                before: (*before).into(),
            },
            Change::HintRemoved(hint) => Self::HintRemoved {
                hint: (*hint).into(),
            },
            Change::SkillNoteChanged(skill) => Self::SkillNoteChanged {
                id: skill.what.to_owned(),
                author_notes: (&skill.notes).into(),
            },
            Change::SupportNoteChanged(support) => Self::SupportNoteChanged {
                id: support.what.id.to_owned(),
                skill: support.what.skill.to_owned(),
                author_notes: (&support.notes).into(),
            },
            Change::HintTextChanged(hint) => Self::HintTextChanged {
                hint: hint.what.into(),
            },
        }
    }
}

impl From<pathweaver_build_file::PassiveGroup> for PassiveGroup {
    fn from(group: pathweaver_build_file::PassiveGroup) -> Self {
        use pathweaver_build_file::PassiveGroup as CorePassiveGroup;
        match group {
            CorePassiveGroup::WeaponSet(WeaponSet::Shared) => Self::Shared,
            CorePassiveGroup::WeaponSet(WeaponSet::First) => Self::First,
            CorePassiveGroup::WeaponSet(WeaponSet::Second) => Self::Second,
            CorePassiveGroup::Ascendancy => Self::Ascendancy,
        }
    }
}

#[cfg(test)]
mod tests;
