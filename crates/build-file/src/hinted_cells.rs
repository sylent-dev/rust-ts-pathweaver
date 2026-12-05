//! The hints of the inventory of a build at a level, by the cell of the drawing they go in
//! (`specs.md`, Inventory): the entries of the file that apply there, on the cell their slot and
//! their place say, the two writings of a slot the drawing has moved where the other files write
//! them.

use std::collections::{BTreeMap, BTreeSet};
use std::ops::RangeInclusive;

use crate::held_levels::{Arrival, Holds};
use crate::{Build, HeldLevels, HeldSince, HintItem, HintOnSlot, InventorySlot, LevelRange};

/// A cell of the inventory, as the drawing places it: a slot, and the place of the cell in a slot
/// of several cells (the flasks, the charms), from 0.
#[derive(Debug, Clone, Copy, PartialEq, Eq, PartialOrd, Ord)]
pub struct InventoryCell<'a> {
    /// The `inventory_id` of the slot, such as `Weapon1`.
    pub slot: &'a str,
    /// Its `slot_x`, 0 when the file leaves it out.
    pub column: u32,
    /// Its `slot_y`, 0 when the file leaves it out.
    pub row: u32,
}

/// The cell of the mana flask, where Mobalytics and Maxroll write it; Path of Building and
/// poe2-tools write it in a slot of its own, `Flask2` (`specs.md`, Inventory).
const MANA_FLASK_CELL: InventoryCell<'static> = InventoryCell {
    slot: "Flask1",
    column: 1,
    row: 0,
};

/// The slot of the mana flask in the files of Path of Building and poe2-tools.
const MANA_FLASK_SLOT: &str = "Flask2";

/// The slot of the charms in the files of Maxroll, in its cells 2 to 4 (the 7 hints of its two
/// builds of the corpus, measured on 2026-12-02); the others write them in `Charm1`, cells 0 to 2.
const MAXROLL_CHARM_SLOT: &str = "Trinket1";

/// The cells of the charms in `Trinket1`, in the files of Maxroll.
const MAXROLL_CHARM_COLUMNS: RangeInclusive<u32> = 2..=4;

/// The slot of the charms in the drawing, as the other files write them.
const CHARM_SLOT: &str = "Charm1";

/// The charms of the game data, by name: the page gives them, since the core doesn't read the
/// game data. A unique is found among the uniques, the name of a text among the bases, as the
/// page finds the item a hint names.
#[derive(Debug, Clone, Default, PartialEq, Eq)]
pub struct CharmNames {
    pub bases: BTreeSet<String>,
    pub uniques: BTreeSet<String>,
}

impl CharmNames {
    /// Whether the item a hint names is a charm of the game data.
    fn knows_as_a_charm(&self, item: HintItem<'_>) -> bool {
        let charms = match item {
            HintItem::Unique(_) => &self.uniques,
            HintItem::Named(_) => &self.bases,
            HintItem::Unnamed => return false,
        };
        item.shown_name().is_some_and(|name| charms.contains(&name))
    }
}

/// A hint that applies at a level, on its cell.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct CellHint<'a> {
    /// The hint on the slot its file writes, as the changes of the level name it.
    pub on_slot: HintOnSlot<'a>,
    /// Its text as its card shows it under the item, without its first line for a hint without
    /// a unique ([`InventorySlot::note_under_item`]); none when nothing is left.
    pub note: Option<&'a str>,
    /// The levels the item is held at on its slot around the level, its entries merged; its
    /// `since` is `ComesAtLevel` when it comes at the level ([`CellHint::is_new`]).
    pub held: HeldLevels,
}

impl CellHint<'_> {
    /// Whether the hint comes at the level, as its changes say.
    #[must_use]
    pub fn is_new(&self) -> bool {
        self.held.since == HeldSince::ComesAtLevel
    }
}

/// A cell of the inventory with the hints that apply on it at a level.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct HintedCell<'a> {
    pub cell: InventoryCell<'a>,
    /// The hint the cell shows (`specs.md`, Inventory): the one that starts last, the first of
    /// the file of those that start at the same level, a hint that names nothing only when no
    /// other applies.
    pub shown: CellHint<'a>,
    /// The other hints of the cell at the level, in the same order, for its card.
    pub others: Vec<CellHint<'a>>,
}

impl InventorySlot {
    /// The cell of the drawing the hint goes in: its slot and its place, `Flask2` in the cell of
    /// the mana flask, and a charm of `Trinket1` among the charms, its cell less 2.
    #[must_use]
    pub fn cell(&self, charms: &CharmNames) -> InventoryCell<'_> {
        let column = self.slot_x.get().copied().unwrap_or_default();
        let row = self.slot_y.get().copied().unwrap_or_default();
        let slot = self.inventory_id.as_str();
        if slot == MANA_FLASK_SLOT {
            return MANA_FLASK_CELL;
        }
        if slot == MAXROLL_CHARM_SLOT
            && MAXROLL_CHARM_COLUMNS.contains(&column)
            && charms.knows_as_a_charm(self.on_slot().item)
        {
            let charm_column = column.saturating_sub(*MAXROLL_CHARM_COLUMNS.start());
            return InventoryCell {
                slot: CHARM_SLOT,
                column: charm_column,
                row,
            };
        }
        InventoryCell { slot, column, row }
    }
}

/// A hint of a cell, with what orders it among the others.
struct OrderedHint<'a> {
    cell_hint: CellHint<'a>,
    /// The first level of its entry.
    first_level: u32,
}

impl OrderedHint<'_> {
    /// How the hints of a cell are ordered, the one it shows first: a hint that names an item
    /// before one that names nothing, then the one that starts last; the sort is stable, so of
    /// two that start at the same level, the first of the file.
    fn order(&self) -> (bool, std::cmp::Reverse<u32>) {
        let names_nothing = !self.cell_hint.on_slot.item.names_an_item();
        (names_nothing, std::cmp::Reverse(self.first_level))
    }
}

/// A hint that comes after a level, as « Upcoming » lists it (`specs.md`, Window layout).
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct UpcomingHint<'a> {
    /// The level it comes at.
    pub level: u32,
    pub cell: InventoryCell<'a>,
    pub hint: CellHint<'a>,
}

/// What places the hints of a level on their cells: the charms of the game data, and the holds
/// of the items on their slots, read once for every level.
struct HintPlacing<'b, 'a> {
    build: &'a Build,
    charms: &'b CharmNames,
    holds: Holds<HintOnSlot<'a>>,
    /// The lowest level the build covers, where nothing comes.
    lowest_covered_level: u32,
}

impl<'b, 'a> HintPlacing<'b, 'a> {
    /// What places the hints of a build, its holds read.
    fn of(build: &'a Build, charms: &'b CharmNames) -> Self {
        Self {
            build,
            charms,
            holds: Holds::of(build.hint_settings()),
            lowest_covered_level: build.covered_levels().first(),
        }
    }

    /// The hint of an entry that applies at `level`, of the levels `entry_levels`, and its cell.
    /// It comes at the level when its item starts a hold on its slot there, past the lowest
    /// level the build covers: held at the level and not at the one before, as the changes of
    /// the level say it (`HintAdded`, `HintReplaced`), read from the holds alone, without the
    /// turns of every list at every level (`large_files.rs`).
    fn cell_and_hint(
        &self,
        entry: &'a InventorySlot,
        entry_levels: LevelRange,
        level: u32,
    ) -> (InventoryCell<'a>, OrderedHint<'a>) {
        let on_slot = entry.on_slot();
        let held_over = self.holds.at(level, &on_slot, entry_levels);
        let comes_at_level = held_over.first() == level && level > self.lowest_covered_level;
        let ordered = OrderedHint {
            cell_hint: CellHint {
                on_slot,
                note: entry.note_under_item(),
                held: HeldLevels::of(held_over, Arrival::of(comes_at_level)),
            },
            first_level: entry_levels.first(),
        };
        (entry.cell(self.charms), ordered)
    }

    /// Each entry of a hint that applies at `level`, in the order of the file, on its cell.
    fn at(&self, level: u32) -> impl Iterator<Item = (InventoryCell<'a>, OrderedHint<'a>)> {
        self.build.hints_read().filter_map(move |entry| {
            let levels = entry.levels().filter(|levels| levels.contains(level))?;
            Some(self.cell_and_hint(entry, levels, level))
        })
    }
}

impl Build {
    /// The cells of the inventory with a hint at `level`, in the order of the file of their
    /// first hint, each with the hint it shows and the others. None at a level a character
    /// doesn't have; nothing is new at the lowest level the build covers, which nothing comes
    /// before to compare with.
    #[must_use]
    pub fn hinted_cells_at(&self, level: u32, charms: &CharmNames) -> Vec<HintedCell<'_>> {
        let placing = HintPlacing::of(self, charms);
        let mut cells: Vec<(InventoryCell<'_>, Vec<OrderedHint<'_>>)> = Vec::new();
        let mut place_of_cell: BTreeMap<InventoryCell<'_>, usize> = BTreeMap::new();
        for (cell, ordered) in placing.at(level) {
            let place = *place_of_cell.entry(cell).or_insert(cells.len());
            match cells.get_mut(place) {
                Some((_, hints)) => hints.push(ordered),
                None => cells.push((cell, vec![ordered])),
            }
        }
        cells.into_iter().filter_map(hinted_cell).collect()
    }

    /// The hints that come after `level`, by the level they come at, then in the order of the
    /// file: each item that comes on its slot once at each level it comes at, on the cell of its
    /// first entry there. None after the highest level the build covers. An item that comes at
    /// a level wasn't held at the one before, so each entry of it that applies there starts
    /// there: the entries are read once, by the level they start at.
    #[must_use]
    pub fn upcoming_hints_after(&self, level: u32, charms: &CharmNames) -> Vec<UpcomingHint<'_>> {
        let placing = HintPlacing::of(self, charms);
        let mut entries_by_first_level: BTreeMap<u32, Vec<(&InventorySlot, LevelRange)>> =
            BTreeMap::new();
        for entry in self.hints_read() {
            if let Some(levels) = entry.levels().filter(|levels| levels.first() > level) {
                let entries = entries_by_first_level.entry(levels.first()).or_default();
                entries.push((entry, levels));
            }
        }
        let mut upcoming = Vec::new();
        for (first_level, entries) in entries_by_first_level {
            let mut listed: BTreeSet<HintOnSlot<'_>> = BTreeSet::new();
            for (entry, levels) in entries {
                let (cell, ordered) = placing.cell_and_hint(entry, levels, first_level);
                let hint = ordered.cell_hint;
                if hint.is_new() && listed.insert(hint.on_slot) {
                    upcoming.push(UpcomingHint {
                        level: first_level,
                        cell,
                        hint,
                    });
                }
            }
        }
        upcoming
    }
}

/// A cell with its hints ordered, the one it shows first; none without a hint, which a cell
/// placed by one never is.
fn hinted_cell<'a>(
    (cell, mut hints): (InventoryCell<'a>, Vec<OrderedHint<'a>>),
) -> Option<HintedCell<'a>> {
    // The key reads the name of the item, built once a hint rather than at each comparison.
    hints.sort_by_cached_key(OrderedHint::order);
    let mut hints = hints.into_iter().map(|ordered| ordered.cell_hint);
    let shown = hints.next()?;
    Some(HintedCell {
        cell,
        shown,
        others: hints.collect(),
    })
}

#[cfg(test)]
mod corpus;
#[cfg(test)]
mod fixtures;
#[cfg(test)]
mod large_files;
#[cfg(test)]
mod tests;
