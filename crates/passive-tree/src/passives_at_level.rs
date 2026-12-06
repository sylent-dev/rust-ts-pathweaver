//! The passives of a build on its tree at a level of the character (`specs.md`, Passive tree):
//! those it has taken up to the level, those new at it, those it takes later, and the weapon
//! sets of each, read from its file alone, as the changes of a level are (`specs.md`, The
//! level).

use std::collections::BTreeMap;

use pathweaver_build_file::{Build, WeaponSet};

use crate::PassiveTree;
use crate::drawn_tree::build_ascendancy_id;
use crate::neighbours::place_of;

/// A passive the tree draws for a build that the build takes at a level or another, at one
/// level: the passives it doesn't take, before nor after, are dimmed and aren't listed.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct PassiveAtLevel {
    /// Its place among the passives the tree draws for the build ([`PassiveTree::drawn_for`]).
    pub drawn_place: usize,
    pub state: TakenState,
    /// The weapon sets it is taken in: at the level, or for a passive taken later, at the
    /// levels after it.
    pub weapon_sets: TakenIn,
}

/// When a build takes a passive, against a level.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum TakenState {
    /// Taken at the level, and at the level before it in the same weapon sets: lit.
    Taken,
    /// Taken at the level, in a weapon set it wasn't taken in at the level before: lit and
    /// ringed. Never at the lowest level the build covers, which nothing comes before, nor in a
    /// snapshot, the same at every level.
    NewlyTaken,
    /// Not taken at the level, but at a level after it: faded.
    TakenLater,
}

/// The weapon sets a passive is taken in, which the colour of its links shows.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum TakenIn {
    /// Both sets: shared, or taken in set I and in set II alike.
    BothSets,
    FirstSetAlone,
    SecondSetAlone,
}

/// The weapon sets a passive is held in, as its entries write them.
#[derive(Debug, Clone, Copy, Default, PartialEq, Eq)]
struct SetsHeld {
    shared: bool,
    first: bool,
    second: bool,
}

impl SetsHeld {
    /// These sets and that of one more entry.
    fn with(mut self, weapon_set: WeaponSet) -> Self {
        match weapon_set {
            WeaponSet::Shared => self.shared = true,
            WeaponSet::First => self.first = true,
            WeaponSet::Second => self.second = true,
        }
        self
    }

    fn is_empty(self) -> bool {
        self == Self::default()
    }

    /// Whether one of these sets isn't one of `before`: the passive in it is taken anew.
    fn has_one_not_in(self, before: Self) -> bool {
        (self.shared && !before.shared)
            || (self.first && !before.first)
            || (self.second && !before.second)
    }

    /// The sets the links of the passive are drawn in; none when it is held in none.
    fn taken_in(self) -> Option<TakenIn> {
        match (self.shared, self.first, self.second) {
            (true, _, _) | (false, true, true) => Some(TakenIn::BothSets),
            (false, true, false) => Some(TakenIn::FirstSetAlone),
            (false, false, true) => Some(TakenIn::SecondSetAlone),
            (false, false, false) => None,
        }
    }
}

/// The weapon sets a build holds a passive in around a level.
#[derive(Debug, Clone, Copy, Default)]
struct HoldsAround {
    at_the_level: SetsHeld,
    at_the_level_before: SetsHeld,
    after_the_level: SetsHeld,
}

impl HoldsAround {
    /// The passive at the level, if the build takes it then or later; `before_is_covered` when
    /// the build covers the level before, which its new passives are compared with.
    fn at_level(self, drawn_place: usize, before_is_covered: bool) -> Option<PassiveAtLevel> {
        let (state, sets) = if self.at_the_level.is_empty() {
            (TakenState::TakenLater, self.after_the_level)
        } else if before_is_covered && self.at_the_level.has_one_not_in(self.at_the_level_before) {
            (TakenState::NewlyTaken, self.at_the_level)
        } else {
            (TakenState::Taken, self.at_the_level)
        };
        Some(PassiveAtLevel {
            drawn_place,
            state,
            weapon_sets: sets.taken_in()?,
        })
    }
}

impl PassiveTree {
    /// The passives the tree draws for a build that the build takes at a level or another,
    /// each with its state at `level` and its weapon sets, by their place among the passives
    /// drawn. A passive the tree doesn't draw for the build (an id it doesn't have, a passive
    /// of another ascendancy) isn't listed.
    #[must_use]
    pub fn passives_at_level(&self, build: &Build, level: u32) -> Vec<PassiveAtLevel> {
        let ascendancy_of_build =
            build_ascendancy_id(build).and_then(|id| self.build_ascendancy(id));
        let ids_of_passives_taken = build.ids_of_passives_taken();
        let drawn_place_of_each_passive =
            self.drawn_place_of_each_passive(ascendancy_of_build, &ids_of_passives_taken);
        let level_before = level.saturating_sub(1);
        let mut holds_by_drawn_place = BTreeMap::<usize, HoldsAround>::new();
        for taking in build.passive_takings() {
            let place_in_tree = place_of(&self.passives, taking.passive.id);
            let drawn_place = place_in_tree
                .and_then(|place| drawn_place_of_each_passive.get(place).copied().flatten());
            let Some(drawn_place) = drawn_place else {
                continue;
            };
            let holds = holds_by_drawn_place.entry(drawn_place).or_default();
            let weapon_set = taking.passive.weapon_set;
            if taking.levels.contains(level) {
                holds.at_the_level = holds.at_the_level.with(weapon_set);
            }
            if taking.levels.contains(level_before) {
                holds.at_the_level_before = holds.at_the_level_before.with(weapon_set);
            }
            if taking.levels.first() > level {
                holds.after_the_level = holds.after_the_level.with(weapon_set);
            }
        }
        let covered = build.covered_levels();
        let before_is_covered = level > covered.first() && covered.contains(level);
        let holds = holds_by_drawn_place.into_iter();
        holds
            .filter_map(|(drawn_place, holds)| holds.at_level(drawn_place, before_is_covered))
            .collect()
    }
}

#[cfg(test)]
mod tests;
