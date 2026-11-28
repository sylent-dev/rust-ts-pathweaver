//! The entries Pathweaver ignores (`specs.md`, Unknown and invalid entries): those of an id longer
//! than any thing of the game has, which apply at no level and cover none, and which the file
//! keeps when it is written back.

use crate::entries::Identified;
use crate::{Build, Entry, InventorySlot, Passive, Skill, Support};

/// The longest id an entry may have, in bytes: the longest of the corpus is 65 bytes. Past it,
/// an id is no id of the game, and a file made to cost would compare it whole for each entry
/// that names it: the markers of a skill of an id of 500 KB with 69,048 supports took 157 s in
/// the page, 0.42 s with an id of 200 bytes (the review of 4g4c, 2026-11-28).
pub const MAX_ID_BYTES: usize = 200;

/// Whether an id is longer than [`MAX_ID_BYTES`].
fn is_too_long(id: &str) -> bool {
    id.len() > MAX_ID_BYTES
}

impl<T: Identified> Entry<T> {
    /// Whether Pathweaver ignores the entry, its id longer than [`MAX_ID_BYTES`]. A support of a
    /// skill ignored applies at no level either, through the levels of its skill.
    #[must_use]
    pub fn is_ignored(&self) -> bool {
        is_too_long(self.id())
    }
}

impl InventorySlot {
    /// Whether Pathweaver ignores the hint, the id of its slot or its unique longer than
    /// [`MAX_ID_BYTES`].
    #[must_use]
    pub fn is_ignored(&self) -> bool {
        self.ignored().is_some()
    }

    /// The hint as an entry ignored, by the id of its slot when it is too long, else by its
    /// unique; none when neither is.
    fn ignored(&self) -> Option<IgnoredEntry<'_>> {
        if is_too_long(&self.inventory_id) {
            return Some(IgnoredEntry {
                id: &self.inventory_id,
                what: IgnoredWhat::Slot,
            });
        }
        let unique = self
            .unique_name
            .get()
            .filter(|unique| is_too_long(unique))?;
        Some(IgnoredEntry {
            id: unique,
            what: IgnoredWhat::Unique {
                slot: &self.inventory_id,
            },
        })
    }
}

impl Build {
    /// The passives Pathweaver reads, in the order of the file: all but those ignored. Every
    /// reading of the entries goes through these doors, so that an id too long never reaches a
    /// table that compares it.
    pub(crate) fn passives_read(&self) -> impl Iterator<Item = &Entry<Passive>> {
        let passives = self.passives.get().into_iter().flatten();
        passives.filter(|passive| !passive.is_ignored())
    }

    /// The skills Pathweaver reads, in the order of the file: all but those ignored, whose
    /// supports are ignored with them.
    pub(crate) fn skills_read(&self) -> impl Iterator<Item = &Entry<Skill>> {
        let skills = self.skills.get().into_iter().flatten();
        skills.filter(|skill| !skill.is_ignored())
    }

    /// The hints of the inventory Pathweaver reads, in the order of the file: all but those
    /// ignored.
    pub(crate) fn hints_read(&self) -> impl Iterator<Item = &InventorySlot> {
        let hints = self.inventory_slots.get().into_iter().flatten();
        hints.filter(|hint| !hint.is_ignored())
    }
}

impl Entry<Skill> {
    /// The supports of the skill Pathweaver reads, in the order of the file: all but those
    /// ignored.
    pub(crate) fn supports_read(&self) -> impl Iterator<Item = &Entry<Support>> {
        let supports = self.supports().iter();
        supports.filter(|support| !support.is_ignored())
    }
}

/// An entry Pathweaver ignores, its id longer than [`MAX_ID_BYTES`] (`Entry::is_ignored`).
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct IgnoredEntry<'a> {
    /// The id too long: of the entry, or of the slot or the unique of a hint.
    pub id: &'a str,
    pub what: IgnoredWhat<'a>,
}

/// What an entry ignored is.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum IgnoredWhat<'a> {
    Passive,
    /// A skill, which takes its supports with it: how many it has, ignored or not.
    Skill {
        supports: usize,
    },
    /// A support of a skill that isn't ignored.
    Support {
        skill: &'a str,
    },
    /// A hint whose slot is the id too long.
    Slot,
    /// A hint whose unique is the id too long, on its slot.
    Unique {
        slot: &'a str,
    },
}

impl<'a> IgnoredEntry<'a> {
    /// The start of its id as the warnings show it: past its last `/` among its first
    /// [`MAX_ID_BYTES`] bytes, as an unknown id shows its end, never cut inside a character;
    /// those bytes whole when nothing follows their last `/`.
    #[must_use]
    pub fn id_start(&self) -> &'a str {
        let end = self.id.floor_char_boundary(MAX_ID_BYTES);
        let start = self.id.get(..end).unwrap_or_default();
        let last_part = start.rsplit('/').next().unwrap_or_default();
        if last_part.is_empty() {
            start
        } else {
            last_part
        }
    }
}

impl Build {
    /// The entries ignored, in the order of the file; the supports of a skill ignored with it.
    pub(crate) fn ignored_entries(&self) -> impl Iterator<Item = IgnoredEntry<'_>> {
        let passives = self.passives.get().into_iter().flatten();
        let passives = passives.filter(|passive| passive.is_ignored());
        let passives = passives.map(|passive| IgnoredEntry {
            id: passive.id(),
            what: IgnoredWhat::Passive,
        });
        let skills = self.skills.get().into_iter().flatten();
        let gems = skills.flat_map(ignored_gems);
        let hints = self.inventory_slots.get().into_iter().flatten();
        let hints = hints.filter_map(InventorySlot::ignored);
        passives.chain(gems).chain(hints)
    }
}

/// A skill ignored with the count of its supports, or the supports ignored of a skill that
/// isn't.
fn ignored_gems(skill: &Entry<Skill>) -> Vec<IgnoredEntry<'_>> {
    let supports = skill.supports();
    if skill.is_ignored() {
        return vec![IgnoredEntry {
            id: skill.id(),
            what: IgnoredWhat::Skill {
                supports: supports.len(),
            },
        }];
    }
    let ignored = supports.iter().filter(|support| support.is_ignored());
    let ignored = ignored.map(|support| IgnoredEntry {
        id: support.id(),
        what: IgnoredWhat::Support { skill: skill.id() },
    });
    ignored.collect()
}

#[cfg(test)]
mod tests;
