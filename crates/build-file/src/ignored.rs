//! The entries Pathweaver ignores (`specs.md`, Unknown and invalid entries): those of an id longer
//! than any thing of the game has, which apply at no level and cover none, and which the file
//! keeps when it is written back.

use crate::entries::Identified;
use crate::{Entry, InventorySlot};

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
        is_too_long(&self.inventory_id)
            || self
                .unique_name
                .get()
                .is_some_and(|unique| is_too_long(unique))
    }
}

#[cfg(test)]
mod tests;
