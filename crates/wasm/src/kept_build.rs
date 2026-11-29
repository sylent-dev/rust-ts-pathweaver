//! A build kept in the module of the core while it is open in the page (`docs/code-quality.md`,
//! The core and the bridge): its file read once, then asked for a whole view of one level at a
//! time, such as the lines of the window of « N changes »; never one passive or one gem at a
//! time, nor every level at once.

use pathweaver_build_file::{
    Build, Change, HeldLevels, HeldSince, HintItem, HintOnSlot, Markup, Notes, SkillRow,
    SupportRow, WeaponSet,
};
use serde::Serialize;
use tsify::{Ts, Tsify};
use wasm_bindgen::prelude::{JsError, wasm_bindgen};

use crate::markup::MarkupText;
use crate::read::OpenedBuild;

/// A build open in the page, kept in the module of the core: a handle in JavaScript, whose
/// `free()` lets the build go once its tab closes (wasm-bindgen frees it too, later, when the
/// garbage collector takes a handle forgotten).
#[wasm_bindgen]
#[derive(Debug)]
pub struct KeptBuild {
    build: Build,
    shown: OpenedBuild,
}

impl KeptBuild {
    /// The build of a file and what the page shows of it.
    pub(crate) fn new(build: Build) -> Self {
        let shown = OpenedBuild::of(&build);
        Self { build, shown }
    }

    /// What the page shows of the build, in plain Rust for `cargo test`.
    #[must_use]
    pub fn shown_build(&self) -> &OpenedBuild {
        &self.shown
    }

    /// What changes at a level of the build, in plain Rust for `cargo test`.
    #[must_use]
    pub fn shown_changes(&self, level: u32) -> ShownChanges {
        let shown = self.build.shown_changes_at(level);
        ShownChanges {
            changes: shown.changes.iter().map(LevelChange::from).collect(),
            more: shown.more,
        }
    }

    /// The skills of the build at a level, in plain Rust for `cargo test`.
    #[must_use]
    pub fn shown_skills(&self, level: u32) -> ShownSkills {
        let rows = self.build.skill_rows_at(level);
        ShownSkills {
            skills: rows.iter().map(ShownSkill::from).collect(),
        }
    }
}

#[wasm_bindgen]
impl KeptBuild {
    /// What the page shows of the build: its name, its levels, its colophon…
    ///
    /// # Errors
    ///
    /// When the result can't be made a JavaScript object, which it never is.
    #[wasm_bindgen(getter)]
    pub fn shown(&self) -> Result<Ts<OpenedBuild>, JsError> {
        Ok(Ts::from_rust(&self.shown)?)
    }

    /// What changes at a level of the build, the lines of its window of « N changes », in the
    /// order of the categories, the first of them and how many others; none at a level where
    /// nothing does, or that the build doesn't cover.
    ///
    /// # Errors
    ///
    /// When the result can't be made a JavaScript object, which it never is.
    #[wasm_bindgen(js_name = changesAt)]
    pub fn changes_at(&self, level: u32) -> Result<Ts<ShownChanges>, JsError> {
        Ok(Ts::from_rust(&self.shown_changes(level))?)
    }

    /// The entries of the skills that apply at a level, in the order of the file, each with
    /// those of its supports that apply there too; none at a level the build doesn't cover.
    ///
    /// # Errors
    ///
    /// When the result can't be made a JavaScript object, which it never is.
    #[wasm_bindgen(js_name = skillsAt)]
    pub fn skills_at(&self, level: u32) -> Result<Ts<ShownSkills>, JsError> {
        Ok(Ts::from_rust(&self.shown_skills(level))?)
    }
}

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
    pub held: GemHeldLevels,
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
    pub held: GemHeldLevels,
    /// The note of its author with its markup, none without one.
    pub note: Option<MarkupText>,
    /// Whether the support comes at the level onto a skill already there.
    pub is_new: bool,
}

/// The levels a gem is held at around a level, [`HeldLevels`] as the interface reads it.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Tsify)]
#[serde(rename_all = "camelCase")]
pub struct GemHeldLevels {
    pub since: GemHeldSince,
    /// The last level it is held at, none when it is held to the highest level of a character.
    pub until: Option<u32>,
}

/// Since when a gem is held at a level, [`HeldSince`] as the interface reads it.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Tsify)]
#[serde(
    tag = "kind",
    rename_all = "camelCase",
    rename_all_fields = "camelCase"
)]
pub enum GemHeldSince {
    /// It comes at the level: a skill, a support onto a skill already there or with its skill.
    ComesAtLevel,
    /// It is held since this level, past the lowest of a character.
    Level { level: u32 },
    /// It is held since the lowest level of a character.
    TheStart,
}

impl From<HeldLevels> for GemHeldLevels {
    fn from(held: HeldLevels) -> Self {
        let since = match held.since {
            HeldSince::ComesAtLevel => GemHeldSince::ComesAtLevel,
            HeldSince::Level(level) => GemHeldSince::Level { level },
            HeldSince::TheStart => GemHeldSince::TheStart,
        };
        Self {
            since,
            until: held.until,
        }
    }
}

/// The note of an author on a gem, read with the markup of the game, as the cards on hover show
/// it.
fn note_markup(note: &str) -> MarkupText {
    Markup::of(note).into()
}

/// The notes of the author on the entries that set a gem at a level as its card shows them: the
/// first [`pathweaver_build_file::NOTES_SHOWN`], in the order of the file, each read with the
/// markup of the game, the others counted.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Tsify)]
#[serde(rename_all = "camelCase")]
pub struct ShownAuthorNotes {
    /// None without a note.
    pub notes: Vec<MarkupText>,
    /// How many notes come after them, not sent.
    pub more: usize,
}

impl From<&Notes<'_>> for ShownAuthorNotes {
    fn from(notes: &Notes<'_>) -> Self {
        let shown = notes.shown();
        Self {
            notes: shown.notes.into_iter().map(note_markup).collect(),
            more: shown.more,
        }
    }
}

impl From<&SkillRow<'_>> for ShownSkill {
    fn from(skill: &SkillRow<'_>) -> Self {
        Self {
            id: skill.id.to_owned(),
            held: skill.held.into(),
            note: skill.note.map(note_markup),
            is_new: skill.is_new,
            supports: skill.supports.iter().map(ShownSupport::from).collect(),
        }
    }
}

impl From<&SupportRow<'_>> for ShownSupport {
    fn from(support: &SupportRow<'_>) -> Self {
        Self {
            id: support.id.to_owned(),
            held: support.held.into(),
            note: support.note.map(note_markup),
            is_new: support.is_new,
        }
    }
}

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
/// with different notes, the first hundred sent.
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
        supports: usize,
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
    /// Passives taken in a weapon set.
    PassivesTaken {
        weapon_set: LevelWeaponSet,
        passives: usize,
    },
    /// Passives given back, of every weapon set: a respec.
    PassivesGivenBack { passives: usize },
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

/// The weapon set passives are taken in, [`WeaponSet`] as the interface reads it.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Tsify)]
#[serde(rename_all = "camelCase")]
pub enum LevelWeaponSet {
    /// In both sets.
    Shared,
    /// Set I.
    First,
    /// Set II.
    Second,
}

/// A hint on its slot, [`HintOnSlot`] as the interface reads it.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Tsify)]
#[serde(rename_all = "camelCase")]
pub struct SlotHint {
    /// The `inventory_id` of the slot, such as `Weapon1`.
    pub slot: String,
    pub item: HintedItem,
}

/// The item a hint names, [`HintItem`] as the interface reads it.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Tsify)]
#[serde(
    tag = "kind",
    rename_all = "camelCase",
    rename_all_fields = "camelCase"
)]
pub enum HintedItem {
    /// Its `unique_name`.
    Unique { name: String },
    /// Without a unique: the first line of its text, without its markup.
    Named { name: String },
    /// A hint without a unique nor a text, or whose name shows nothing.
    Unnamed,
}

impl From<&Change<'_>> for LevelChange {
    fn from(change: &Change<'_>) -> Self {
        match change {
            Change::SkillAdded { skill, supports } => Self::SkillAdded {
                id: skill.what.to_owned(),
                supports: supports.len(),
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
            Change::PassivesTaken {
                weapon_set,
                passives,
            } => Self::PassivesTaken {
                weapon_set: (*weapon_set).into(),
                passives: passives.len(),
            },
            Change::PassivesGivenBack(passives) => Self::PassivesGivenBack {
                passives: passives.len(),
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

impl From<WeaponSet> for LevelWeaponSet {
    fn from(weapon_set: WeaponSet) -> Self {
        match weapon_set {
            WeaponSet::Shared => Self::Shared,
            WeaponSet::First => Self::First,
            WeaponSet::Second => Self::Second,
        }
    }
}

impl From<HintOnSlot<'_>> for SlotHint {
    fn from(hint: HintOnSlot<'_>) -> Self {
        Self {
            slot: hint.slot.to_owned(),
            item: hint.item.into(),
        }
    }
}

impl From<HintItem<'_>> for HintedItem {
    fn from(item: HintItem<'_>) -> Self {
        let Some(name) = item.shown_name() else {
            return Self::Unnamed;
        };
        match item {
            HintItem::Unique(_) => Self::Unique { name },
            HintItem::Named(_) => Self::Named { name },
            HintItem::Unnamed => Self::Unnamed,
        }
    }
}

#[cfg(test)]
mod tests;
