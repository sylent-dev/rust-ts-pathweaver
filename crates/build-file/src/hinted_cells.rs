//! The hints of the inventory of a build at a level, by the cell of the drawing they go in
//! (`specs.md`, Inventory): the entries of the file that apply there, on the cell their slot and
//! their place say, the two writings of a slot the drawing has moved where the other files write
//! them.

use std::collections::{BTreeMap, BTreeSet};
use std::ops::RangeInclusive;

use crate::held::text_without_spaces_around;
use crate::held_levels::{Arrival, Holds};
use crate::{Build, Change, HeldLevels, HintItem, HintOnSlot, InventorySlot};

/// A cell of the inventory, as the drawing places it: a slot, and the place of the cell in a slot
/// of several cells (the flasks, the charms), from 0.
#[derive(Debug, Clone, Copy, PartialEq, Eq, PartialOrd, Ord)]
pub struct Cell<'a> {
    /// The `inventory_id` of the slot, such as `Weapon1`.
    pub slot: &'a str,
    /// Its `slot_x`, 0 when the file leaves it out.
    pub column: u32,
    /// Its `slot_y`, 0 when the file leaves it out.
    pub row: u32,
}

/// The ids of the slots of the `Inventories` table of the game, the 16 the tools write, the same
/// in every tool (`docs/build-files-in-the-wild.md`, measured on the corpus of 2026-11-16); an id
/// out of them is a slot the game doesn't have (`specs.md`, Unknown and invalid entries).
pub const INVENTORY_IDS: [&str; 16] = [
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

/// The cell of the mana flask, where Mobalytics and Maxroll write it; Path of Building and
/// poe2-tools write it in a slot of its own, `Flask2` (`specs.md`, Inventory).
const MANA_FLASK_CELL: Cell<'static> = Cell {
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
    fn names(&self, item: HintItem<'_>) -> bool {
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
    pub hint: HintOnSlot<'a>,
    /// Its whole text, without the spaces around it; none without one.
    pub note: Option<&'a str>,
    /// Whether the hint comes at the level, as its changes say.
    pub is_new: bool,
    /// The levels the item is held at on its slot around the level, its entries merged.
    pub held: HeldLevels,
}

/// A cell of the inventory with the hints that apply on it at a level.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct HintedCell<'a> {
    pub cell: Cell<'a>,
    /// The hint the cell shows (`specs.md`, Inventory): the one that starts last, the first of
    /// the file of those that start at the same level, a hint that names nothing only when no
    /// other applies.
    pub shown: CellHint<'a>,
    /// The other hints of the cell at the level, in the same order, for its card.
    pub others: Vec<CellHint<'a>>,
}

impl InventorySlot {
    /// Whether the hint is for a slot of the game, its `inventory_id` compared exactly.
    #[must_use]
    pub fn has_a_known_slot(&self) -> bool {
        INVENTORY_IDS.contains(&self.inventory_id.as_str())
    }

    /// The cell of the drawing the hint goes in: its slot and its place, `Flask2` in the cell of
    /// the mana flask, and a charm of `Trinket1` among the charms, its cell less 2.
    #[must_use]
    pub fn cell(&self, charms: &CharmNames) -> Cell<'_> {
        let column = self.slot_x.get().copied().unwrap_or_default();
        let row = self.slot_y.get().copied().unwrap_or_default();
        let slot = self.inventory_id.as_str();
        if slot == MANA_FLASK_SLOT {
            return MANA_FLASK_CELL;
        }
        if slot == MAXROLL_CHARM_SLOT
            && MAXROLL_CHARM_COLUMNS.contains(&column)
            && charms.names(self.on_slot().item)
        {
            let charm_column = column.saturating_sub(*MAXROLL_CHARM_COLUMNS.start());
            return Cell {
                slot: CHARM_SLOT,
                column: charm_column,
                row,
            };
        }
        Cell { slot, column, row }
    }
}

/// A hint of a cell, with what orders it among the others.
struct PlacedHint<'a> {
    hint: CellHint<'a>,
    /// The first level of its entry.
    start: u32,
}

impl PlacedHint<'_> {
    /// How the hints of a cell are ordered, the one it shows first: a hint that names an item
    /// before one that names nothing, then the one that starts last; the sort is stable, so of
    /// two that start at the same level, the first of the file.
    fn order(&self) -> (bool, std::cmp::Reverse<u32>) {
        let names_nothing = self.hint.hint.item == HintItem::Unnamed;
        (names_nothing, std::cmp::Reverse(self.start))
    }
}

/// The hints that come at a level, as its changes say.
fn hints_added<'a>(changes: &[Change<'a>]) -> BTreeSet<HintOnSlot<'a>> {
    let added = changes.iter().filter_map(|change| match change {
        Change::HintAdded(hint) | Change::HintReplaced { hint, .. } => Some(hint.what),
        Change::SkillAdded { .. }
        | Change::SkillRemoved { .. }
        | Change::SupportAdded(_)
        | Change::SupportRemoved(_)
        | Change::PassivesTaken { .. }
        | Change::PassivesGivenBack(_)
        | Change::HintRemoved(_)
        | Change::SkillNoteChanged(_)
        | Change::SupportNoteChanged(_)
        | Change::HintTextChanged(_) => None,
    });
    added.collect()
}

/// A hint that comes after a level, as « Upcoming » lists it (`specs.md`, Window layout).
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct UpcomingHint<'a> {
    /// The level it comes at.
    pub level: u32,
    pub cell: Cell<'a>,
    pub hint: CellHint<'a>,
}

/// What places the hints of a level on their cells: the charms of the game data, and the holds
/// of the items on their slots, read once for every level.
struct HintPlacing<'b, 'a> {
    build: &'a Build,
    charms: &'b CharmNames,
    holds: Holds<HintOnSlot<'a>>,
}

impl<'b, 'a> HintPlacing<'b, 'a> {
    /// What places the hints of a build, its holds read.
    fn of(build: &'a Build, charms: &'b CharmNames) -> Self {
        Self {
            build,
            charms,
            holds: Holds::of(build.hint_settings()),
        }
    }

    /// Each entry of a hint that applies at `level`, in the order of the file, on its cell; new
    /// when its hint is among those that come at the level.
    fn at(
        &self,
        level: u32,
        added: &BTreeSet<HintOnSlot<'a>>,
    ) -> impl Iterator<Item = (Cell<'a>, PlacedHint<'a>)> {
        self.build.hints_read().filter_map(move |entry| {
            let levels = entry.levels().filter(|levels| levels.contains(level))?;
            let hint = entry.on_slot();
            let is_new = added.contains(&hint);
            let held_over = self.holds.at(level, &hint, levels);
            let placed = PlacedHint {
                hint: CellHint {
                    hint,
                    note: text_without_spaces_around(entry.additional_text.as_deref()),
                    is_new,
                    held: HeldLevels::of(held_over, Arrival::of(is_new)),
                },
                start: levels.first(),
            };
            Some((entry.cell(self.charms), placed))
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
        let added = hints_added(&self.changes_at(level));
        let placing = HintPlacing::of(self, charms);
        let mut cells: Vec<(Cell<'_>, Vec<PlacedHint<'_>>)> = Vec::new();
        let mut place_of_cell: BTreeMap<Cell<'_>, usize> = BTreeMap::new();
        for (cell, placed) in placing.at(level, &added) {
            let place = *place_of_cell.entry(cell).or_insert(cells.len());
            match cells.get_mut(place) {
                Some((_, hints)) => hints.push(placed),
                None => cells.push((cell, vec![placed])),
            }
        }
        cells.into_iter().filter_map(hinted_cell).collect()
    }

    /// The hints that come after `level`, by the level they come at, then in the order of the
    /// file: each item that comes on its slot once at each level it comes at, on the cell of its
    /// first entry there. None after the highest level the build covers.
    #[must_use]
    pub fn upcoming_hints_after(&self, level: u32, charms: &CharmNames) -> Vec<UpcomingHint<'_>> {
        let placing = HintPlacing::of(self, charms);
        let mut upcoming = Vec::new();
        let later_levels = self
            .levels_with_changes()
            .filter(|later| later.level > level);
        for later in later_levels {
            let added = hints_added(&later.changes);
            if added.is_empty() {
                continue;
            }
            let mut listed: BTreeSet<HintOnSlot<'_>> = BTreeSet::new();
            for (cell, placed) in placing.at(later.level, &added) {
                if placed.hint.is_new && listed.insert(placed.hint.hint) {
                    upcoming.push(UpcomingHint {
                        level: later.level,
                        cell,
                        hint: placed.hint,
                    });
                }
            }
        }
        upcoming
    }
}

/// A cell with its hints ordered, the one it shows first; none without a hint, which a cell
/// placed by one never is.
fn hinted_cell<'a>((cell, mut hints): (Cell<'a>, Vec<PlacedHint<'a>>)) -> Option<HintedCell<'a>> {
    hints.sort_by_key(PlacedHint::order);
    let mut hints = hints.into_iter().map(|placed| placed.hint);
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
mod tests;
