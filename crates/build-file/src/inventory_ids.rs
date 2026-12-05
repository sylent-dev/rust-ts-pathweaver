//! The slots of the inventory of the game (`specs.md`, Unknown and invalid entries): a hint for a
//! slot out of them is for a slot the game doesn't have.

use crate::InventorySlot;

/// The ids of the slots of the `Inventories` table of the game, the 16 the tools write, the same
/// in every tool (`docs/build-files-in-the-wild.md`, measured on the corpus by `corpus.rs`); an id
/// out of them is a slot the game doesn't have (`specs.md`, Unknown and invalid entries).
const INVENTORY_IDS: [&str; 16] = [
    "Weapon1",
    "Weapon2",
    "Offhand1",
    "Offhand2",
    "Helm1",
    "BodyArmour1",
    "Gloves1",
    "Boots1",
    "Belt1",
    "Amulet1",
    "Ring1",
    "Ring2",
    "Flask1",
    "Flask2",
    "Charm1",
    "Trinket1",
];

impl InventorySlot {
    /// Whether the hint is for a slot of the game, its `inventory_id` compared exactly.
    #[must_use]
    pub fn has_a_known_slot(&self) -> bool {
        INVENTORY_IDS.contains(&self.inventory_id.as_str())
    }
}

#[cfg(test)]
mod corpus;
#[cfg(test)]
mod tests;
