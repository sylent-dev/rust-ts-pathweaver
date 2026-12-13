//! The passives of a build on its tree at a level of the character (`specs.md`, Passive tree):
//! those it has taken up to the level, those new at it, those it takes later, and the weapon
//! sets of each, read from its file alone, as the changes of a level are (`specs.md`, The
//! level); and the points it has spent on them.

use std::collections::BTreeMap;

use pathweaver_build_file::{Build, PassiveTaking, WeaponSet};

use crate::PassiveTree;
use crate::drawn_tree::DrawnPlace;
use crate::format::TreePassive;
use crate::neighbours::place_of;

/// The points of ascendancy a character can spend: two at each of the four trials of the
/// ascendancy (the mock-up, `ASCENDANCY_POINTS` of `js/levels.js`).
pub const ASCENDANCY_POINTS: u32 = 8;

/// The passives of a build on its tree at a level, and the points it has spent there.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct TreeAtLevel {
    /// The passives the tree draws for the build that it takes at the level or after it, by
    /// their place among the passives drawn: the others, given back or never taken, are dimmed
    /// and aren't listed.
    pub passives: Vec<PassiveAtLevel>,
    pub points_spent: PointsSpent,
}

/// The points a build has spent on the passives it has taken at a level: those the tree draws
/// for it alone, a passive the game doesn't offer it costing none (`specs.md`, Passive tree).
#[derive(Debug, Clone, Copy, Default, PartialEq, Eq)]
pub struct PointsSpent {
    /// On the passives shared by both weapon sets, but those of the ascendancy.
    pub shared: u32,
    /// On the passives of set I alone.
    pub first_set: u32,
    /// On the passives of set II alone.
    pub second_set: u32,
    /// On the passives of the ascendancy, whatever their weapon set, out of
    /// [`ASCENDANCY_POINTS`]: more for a file that takes more, which the count says as it is.
    pub ascendancy: u32,
}

impl PointsSpent {
    /// These points and those of a passive held in these weapon sets at the level: none for a
    /// passive that costs no point (a start, a free passive, an option of a choice), one point
    /// of the ascendancy for one of its passives, else one point shared, or one in each set it
    /// is taken in alone.
    fn with_the_points_of(mut self, passive: &TreePassive, sets: SetsHeld) -> Self {
        if !passive.costs_a_point() || sets.is_empty() {
            return self;
        }
        let add_one = |points: &mut u32| *points = points.saturating_add(1);
        if passive.is_of_an_ascendancy() {
            add_one(&mut self.ascendancy);
        } else if sets.shared {
            add_one(&mut self.shared);
        } else {
            if sets.first {
                add_one(&mut self.first_set);
            }
            if sets.second {
                add_one(&mut self.second_set);
            }
        }
        self
    }
}

/// A passive the tree draws for a build that the build takes at a level or after it, at that
/// level: the others, given back or never taken, are dimmed and aren't listed.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct PassiveAtLevel {
    /// Its place among the passives the tree draws for the build ([`PassiveTree::drawn_for`]).
    pub drawn_place: DrawnPlace,
    pub state: TakenState,
    /// The weapon sets it is taken in: at the level, or for a passive taken later, at the next
    /// level it is taken at, as the player will take it next.
    pub weapon_sets: TakenIn,
    /// The level it is taken since: the lowest first level of the entries that hold it at the
    /// level, whatever their weapon set (`specs.md`, Passive tree: a known limit), by which the
    /// stats of the passives are ordered; for a passive taken later, which they leave out, the
    /// next level it is taken at.
    pub taken_since: u32,
}

/// When a build takes a passive, against a level.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum TakenState {
    /// Taken at the level, and not newly ([`TakenState::NewlyTaken`]), or at the lowest level
    /// the build covers, which nothing is compared with: lit.
    Taken,
    /// Taken at the level, in a weapon set it wasn't taken in at the level before, or for a
    /// passive of the ascendancy, held in no set at the level before: lit and ringed. Never at
    /// the lowest level the build covers, which nothing comes before, nor in a snapshot, the
    /// same at every level.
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

    /// Whether one of these sets isn't one of `before`.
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

/// The next level a build takes a passive at after a level, and the weapon sets it takes it in
/// there.
#[derive(Debug, Clone, Copy)]
struct NextTaking {
    level: u32,
    sets: SetsHeld,
}

/// The weapon sets a build holds a passive in at a level, and the level it is taken since: the
/// lowest first level of the entries that hold it there.
#[derive(Debug, Clone, Copy)]
struct HeldAtTheLevel {
    sets: SetsHeld,
    taken_since: u32,
}

/// The weapon sets a build holds a passive in around a level.
#[derive(Debug, Clone, Copy)]
struct SetsAroundTheLevel {
    /// None when no entry holds the passive at the level.
    at_the_level: Option<HeldAtTheLevel>,
    /// None at the lowest level the build covers, which nothing comes before to compare with.
    at_the_level_before: Option<SetsHeld>,
    /// None for a passive the build doesn't take again after the level.
    next_taking: Option<NextTaking>,
}

impl SetsAroundTheLevel {
    /// A passive not yet read, around a level with or without a level before it to compare
    /// with.
    fn nothing_read(level_before: Option<u32>) -> Self {
        Self {
            at_the_level: None,
            at_the_level_before: level_before.map(|_| SetsHeld::default()),
            next_taking: None,
        }
    }

    /// These sets and an entry that takes the passive in its weapon set at its levels, read
    /// around `level` and the level before it, if any.
    fn with_a_taking(
        mut self,
        taking: PassiveTaking<'_>,
        level: u32,
        level_before: Option<u32>,
    ) -> Self {
        let (levels, weapon_set) = (taking.levels, taking.passive.weapon_set);
        if levels.contains(level) {
            let first = levels.first();
            self.at_the_level = Some(match self.at_the_level {
                Some(held) => HeldAtTheLevel {
                    sets: held.sets.with(weapon_set),
                    taken_since: held.taken_since.min(first),
                },
                None => HeldAtTheLevel {
                    sets: SetsHeld::default().with(weapon_set),
                    taken_since: first,
                },
            });
        }
        let is_taken_before = level_before.is_some_and(|before| levels.contains(before));
        if let Some(before) = self
            .at_the_level_before
            .as_mut()
            .filter(|_| is_taken_before)
        {
            *before = before.with(weapon_set);
        }
        if levels.first() > level {
            self = self.with_a_taking_after(levels.first(), weapon_set);
        }
        self
    }

    /// These sets and an entry that starts to take the passive in `weapon_set` at `level`,
    /// after the level: the next taking is that of the lowest such level, its sets those of
    /// every entry that starts there.
    fn with_a_taking_after(mut self, level: u32, weapon_set: WeaponSet) -> Self {
        self.next_taking = match self.next_taking {
            Some(next) if next.level < level => Some(next),
            Some(next) if next.level == level => Some(NextTaking {
                level,
                sets: next.sets.with(weapon_set),
            }),
            Some(_) | None => Some(NextTaking {
                level,
                sets: SetsHeld::default().with(weapon_set),
            }),
        };
        self
    }

    /// The weapon sets the passive is held in at the level; none when it isn't.
    fn sets_at_the_level(self) -> SetsHeld {
        self.at_the_level
            .map_or(SetsHeld::default(), |held| held.sets)
    }

    /// Whether the passive, held in `sets` at the level, is taken anew there: in a set it wasn't
    /// in at the level before; one of its ascendancy, one thing whatever its sets (`changes.rs`
    /// of the build file), only when it was in none.
    fn is_newly_taken(self, sets: SetsHeld, is_of_an_ascendancy: bool) -> bool {
        let Some(before) = self.at_the_level_before else {
            return false;
        };
        if is_of_an_ascendancy {
            before.is_empty()
        } else {
            sets.has_one_not_in(before)
        }
    }

    /// The passive at the level, if the build takes it then or later.
    fn at_level(self, drawn_place: DrawnPlace, passive: &TreePassive) -> Option<PassiveAtLevel> {
        let (state, sets, taken_since) = match self.at_the_level {
            None => {
                let next = self.next_taking?;
                (TakenState::TakenLater, next.sets, next.level)
            }
            Some(held) if self.is_newly_taken(held.sets, passive.is_of_an_ascendancy()) => {
                (TakenState::NewlyTaken, held.sets, held.taken_since)
            }
            Some(held) => (TakenState::Taken, held.sets, held.taken_since),
        };
        Some(PassiveAtLevel {
            drawn_place,
            state,
            weapon_sets: sets.taken_in()?,
            taken_since,
        })
    }
}

impl PassiveTree {
    /// The passives the tree draws for a build that the build takes at `level` or after it,
    /// each with its state at the level and its weapon sets, by their place among the passives
    /// drawn, and the points it has spent at the level. A passive the tree doesn't draw for the
    /// build (an id it doesn't have, a passive of another ascendancy) isn't listed and costs no
    /// point.
    #[must_use]
    pub fn at_level(&self, build: &Build, level: u32) -> TreeAtLevel {
        let drawn_place_of_each_passive = self.drawn_places_for(build).of_each_passive;
        let covered = build.covered_levels();
        // None at the lowest level the build covers, and at a level it doesn't cover.
        let level_before =
            (level > covered.first() && covered.contains(level)).then(|| level.saturating_sub(1));
        // By the place of the passive in the tree, with its place among the passives drawn: in
        // the same order.
        let mut sets_by_place = BTreeMap::<usize, (DrawnPlace, SetsAroundTheLevel)>::new();
        for taking in build.passive_takings() {
            let Some(place_in_tree) = place_of(&self.passives, taking.passive.id) else {
                continue;
            };
            let drawn_place = drawn_place_of_each_passive
                .get(place_in_tree)
                .copied()
                .flatten();
            let Some(drawn_place) = drawn_place else {
                continue;
            };
            let (_, sets) = sets_by_place
                .entry(place_in_tree)
                .or_insert((drawn_place, SetsAroundTheLevel::nothing_read(level_before)));
            *sets = sets.with_a_taking(taking, level, level_before);
        }
        let mut passives = Vec::with_capacity(sets_by_place.len());
        let mut points_spent = PointsSpent::default();
        for (place_in_tree, (drawn_place, sets)) in sets_by_place {
            let Some(passive) = self.passives.get(place_in_tree) else {
                continue;
            };
            points_spent = points_spent.with_the_points_of(passive, sets.sets_at_the_level());
            passives.extend(sets.at_level(drawn_place, passive));
        }
        TreeAtLevel {
            passives,
            points_spent,
        }
    }
}

#[cfg(test)]
mod tests;
