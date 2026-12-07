//! The inventory of a build at a level as the interface reads it (`specs.md`, Inventory): the
//! cells with a hint and the hints that come after the level, from the charms of the game data
//! the page gives.

use std::collections::BTreeSet;

use pathweaver_build_file::{CellHint, CharmNames, HintedCell, UpcomingHint};
use serde::{Deserialize, Serialize};
use tsify::Tsify;

use crate::held_levels::ShownHeldLevels;
use crate::hints::SlotHint;
use crate::markup::{MarkupText, hint_note_markup};

/// The charms of the game data by name, as the page gives them: the core doesn't read the game
/// data, and a charm of `Trinket1` goes among the charms (`specs.md`, Inventory).
#[derive(Debug, Clone, Default, PartialEq, Eq, Deserialize, Tsify)]
#[serde(rename_all = "camelCase")]
pub struct CharmsOfTheGame {
    /// The names of the bases of the charms, as the bases of the game data name them.
    pub bases: Vec<String>,
    /// The names of the unique charms.
    pub uniques: Vec<String>,
}

impl From<CharmsOfTheGame> for CharmNames {
    fn from(charms: CharmsOfTheGame) -> Self {
        let CharmsOfTheGame { bases, uniques } = charms;
        Self {
            bases: bases.into_iter().collect::<BTreeSet<_>>(),
            uniques: uniques.into_iter().collect::<BTreeSet<_>>(),
        }
    }
}

/// The cells of the inventory with a hint at a level.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Tsify)]
#[serde(rename_all = "camelCase")]
pub struct ShownInventory {
    /// In the order of the file of their first hint.
    pub cells: Vec<ShownCell>,
}

/// A cell with the hints that apply on it at a level, [`HintedCell`] as the interface reads it.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Tsify)]
#[serde(rename_all = "camelCase")]
pub struct ShownCell {
    pub cell: InventoryCell,
    /// The hint the cell shows.
    pub shown: ShownCellHint,
    /// The other hints of the cell at the level, for its card.
    pub others: Vec<ShownCellHint>,
}

/// A cell of the inventory as the drawing places it, [`pathweaver_build_file::InventoryCell`] as
/// the interface reads it.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Tsify)]
#[serde(rename_all = "camelCase")]
pub struct InventoryCell {
    /// The `inventory_id` of the slot, such as `Weapon1`; `Flask1` for the mana flask of
    /// `Flask2`, `Charm1` for a charm of `Trinket1`.
    pub slot: String,
    /// The place of the cell in a slot of several cells, from 0.
    pub column: u32,
    pub row: u32,
}

/// A hint on its cell, [`CellHint`] as the interface reads it.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Tsify)]
#[serde(rename_all = "camelCase")]
pub struct ShownCellHint {
    /// The hint on the slot its file writes, as the changes of the level name it.
    pub on_slot: SlotHint,
    /// Its text as its card shows it under the item, with its markup, without the numbers at
    /// the start of its lines; none when nothing is left.
    pub note_under_item: Option<MarkupText>,
    /// The levels its item is held at on its slot around the level, as its card says them; its
    /// `since` says whether it comes at the level.
    pub held: ShownHeldLevels,
}

/// The hints that come after a level, « Upcoming » of the Inventory tab.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Tsify)]
#[serde(rename_all = "camelCase")]
pub struct ShownUpcomingHints {
    /// By the level they come at, then in the order of the file.
    pub hints: Vec<ShownUpcomingHint>,
}

/// A hint that comes after a level, [`UpcomingHint`] as the interface reads it.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Tsify)]
#[serde(rename_all = "camelCase")]
pub struct ShownUpcomingHint {
    /// The level it comes at.
    pub level: u32,
    pub cell: InventoryCell,
    pub hint: ShownCellHint,
}

impl From<Vec<HintedCell<'_>>> for ShownInventory {
    fn from(cells: Vec<HintedCell<'_>>) -> Self {
        Self {
            cells: cells.iter().map(ShownCell::from).collect(),
        }
    }
}

impl From<Vec<UpcomingHint<'_>>> for ShownUpcomingHints {
    fn from(upcoming: Vec<UpcomingHint<'_>>) -> Self {
        Self {
            hints: upcoming.iter().map(ShownUpcomingHint::from).collect(),
        }
    }
}

impl From<pathweaver_build_file::InventoryCell<'_>> for InventoryCell {
    fn from(cell: pathweaver_build_file::InventoryCell<'_>) -> Self {
        let pathweaver_build_file::InventoryCell { slot, column, row } = cell;
        Self {
            slot: slot.to_owned(),
            column,
            row,
        }
    }
}

impl From<&CellHint<'_>> for ShownCellHint {
    fn from(cell_hint: &CellHint<'_>) -> Self {
        let &CellHint {
            on_slot,
            note_under_item,
            held,
        } = cell_hint;
        Self {
            on_slot: on_slot.into(),
            note_under_item: note_under_item.map(hint_note_markup),
            held: held.into(),
        }
    }
}

impl From<&HintedCell<'_>> for ShownCell {
    fn from(hinted: &HintedCell<'_>) -> Self {
        let HintedCell {
            cell,
            shown,
            others,
        } = hinted;
        Self {
            cell: (*cell).into(),
            shown: shown.into(),
            others: others.iter().map(ShownCellHint::from).collect(),
        }
    }
}

impl From<&UpcomingHint<'_>> for ShownUpcomingHint {
    fn from(upcoming: &UpcomingHint<'_>) -> Self {
        let UpcomingHint { level, cell, hint } = upcoming;
        Self {
            level: *level,
            cell: (*cell).into(),
            hint: hint.into(),
        }
    }
}

#[cfg(test)]
mod tests;
