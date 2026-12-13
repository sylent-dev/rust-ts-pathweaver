//! The levels a thing is held at around a level, as its card says them (`specs.md`, Skills and
//! Inventory): the entries of the same thing that follow one another or overlap are one hold.

use std::collections::BTreeMap;

use crate::held::{PassiveInSet, Setting};
use crate::{AscendancyPassives, Build, HIGHEST_LEVEL, LOWEST_LEVEL, LevelRange, WeaponSet};

/// Since when a thing (a gem, a hint) is held at a level, as its card says it (`specs.md`,
/// Skills: « New at level 59 », « From level 23 », « From the start »).
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum HeldSince {
    /// It comes at the level: a skill, a support onto a skill already there or with its skill,
    /// a hint on its slot.
    ComesAtLevel,
    /// It is held since this level, past the lowest of a character.
    Level(u32),
    /// It is held since the lowest level of a character.
    TheStart,
}

/// The levels a thing is held at around a level: the entries of the same thing (of the same
/// support on the same skill, of the same item on the same slot) that follow one another or
/// overlap are one hold, so that a guide that writes Lightning Arrow from 1 to 5, then from 6
/// to 14, holds it from the start to 14.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct HeldLevels {
    pub since: HeldSince,
    /// The last level it is held at, none when it is held to the highest level of a character.
    pub until: Option<u32>,
}

impl HeldLevels {
    /// The hold over `levels` of a thing that comes at the level, or that was held before it.
    pub(crate) fn of(levels: LevelRange, arrival: Arrival) -> Self {
        let since = match arrival {
            Arrival::ComesAtLevel => HeldSince::ComesAtLevel,
            Arrival::HeldBefore if levels.first() > LOWEST_LEVEL => {
                HeldSince::Level(levels.first())
            }
            Arrival::HeldBefore => HeldSince::TheStart,
        };
        let until = (levels.last() < HIGHEST_LEVEL).then_some(levels.last());
        Self { since, until }
    }
}

/// Whether a thing comes at a level, as its changes say.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub(crate) enum Arrival {
    ComesAtLevel,
    /// Held at the level before, or at the lowest level the build covers, which nothing comes
    /// before to compare with.
    HeldBefore,
}

impl Arrival {
    /// A thing comes at the level when its changes say so.
    pub(crate) fn of(comes_at_level: bool) -> Self {
        if comes_at_level {
            Self::ComesAtLevel
        } else {
            Self::HeldBefore
        }
    }
}

/// The holds of the things a list of a build sets, by thing: the levels of their entries that
/// follow one another or overlap, merged, sorted; the entries that apply at no level left out.
pub(crate) struct Holds<T>(BTreeMap<T, Vec<LevelRange>>);

impl<'a, T: Ord> Holds<T> {
    /// The holds of the things of `settings`.
    pub(crate) fn of(settings: impl Iterator<Item = Setting<'a, T>>) -> Self {
        let mut holds: BTreeMap<T, Vec<LevelRange>> = BTreeMap::new();
        for setting in settings {
            if let Some(levels) = setting.levels {
                holds.entry(setting.what).or_default().push(levels);
            }
        }
        for levels in holds.values_mut() {
            *levels = merged(std::mem::take(levels));
        }
        Self(holds)
    }

    /// The hold of a thing that holds `level`, among its holds; the levels of its entry when
    /// none does, which never happens for an entry that applies there.
    pub(crate) fn at(&self, level: u32, thing: &T, entry: LevelRange) -> LevelRange {
        self.holding(level, thing).unwrap_or(entry)
    }

    /// The hold of a thing that holds `level`, none when the thing isn't held there.
    fn holding(&self, level: u32, thing: &T) -> Option<LevelRange> {
        let holds = self.0.get(thing).map(Vec::as_slice).unwrap_or_default();
        holds.iter().find(|hold| hold.contains(level)).copied()
    }
}

impl Build {
    /// The level the build holds a passive since, without a break up to `level`, as its card
    /// says it (`specs.md`, Passive tree: « Taken at level N »): in each weapon set it holds it
    /// in at the level, its entries of that set and its shared ones (which hold it in both) that
    /// follow one another or overlap are one hold, as those of a gem; the earliest of these
    /// holds. A passive of an ascendancy is one thing whatever its weapon sets, as its changes
    /// say (`specs.md`, The level): its entries of every set are one hold. None when it doesn't
    /// take the passive at the level.
    #[must_use]
    pub fn passive_held_since(
        &self,
        id: &str,
        level: u32,
        ascendancy_passives: &dyn AscendancyPassives,
    ) -> Option<u32> {
        self.passives_held_since(level, ascendancy_passives)
            .get(id)
            .copied()
    }

    /// For each passive the build takes at `level`, by its id, the level it holds it since, as
    /// its card says it ([`Build::passive_held_since`]): read in one pass over the entries, for
    /// every passive of a level at once.
    #[must_use]
    pub fn passives_held_since(
        &self,
        level: u32,
        ascendancy_passives: &dyn AscendancyPassives,
    ) -> BTreeMap<&str, u32> {
        let settings = self.passive_settings().flat_map(|setting| {
            let PassiveInSet { id, weapon_set } = setting.what;
            let groups = HoldGroup::of(weapon_set, ascendancy_passives.is_of_an_ascendancy(id));
            groups.iter().map(move |&group| Setting {
                what: (id, group),
                levels: setting.levels,
                note: setting.note,
            })
        });
        let Holds(holds) = Holds::of(settings);
        let mut held_since = BTreeMap::new();
        for ((id, _), levels) in holds {
            let Some(hold) = levels.iter().find(|hold| hold.contains(level)) else {
                continue;
            };
            held_since
                .entry(id)
                .and_modify(|since: &mut u32| *since = (*since).min(hold.first()))
                .or_insert(hold.first());
        }
        held_since
    }
}

/// The entries of a passive that make one hold together: those of a weapon set and the shared
/// ones, which hold it in both; every entry of a passive of an ascendancy, one thing whatever
/// its weapon sets.
#[derive(Debug, Clone, Copy, PartialEq, Eq, PartialOrd, Ord)]
enum HoldGroup {
    /// The entries of set I and the shared ones.
    First,
    /// The entries of set II and the shared ones.
    Second,
    /// Every entry, of a passive of an ascendancy.
    Any,
}

impl HoldGroup {
    /// The groups an entry of a passive in `weapon_set` counts in.
    fn of(weapon_set: WeaponSet, is_of_an_ascendancy: bool) -> &'static [Self] {
        match (is_of_an_ascendancy, weapon_set) {
            (true, _) => &[Self::Any],
            (false, WeaponSet::Shared) => &[Self::First, Self::Second],
            (false, WeaponSet::First) => &[Self::First],
            (false, WeaponSet::Second) => &[Self::Second],
        }
    }
}

/// The levels of entries, those that follow one another or overlap merged, sorted.
fn merged(mut entries: Vec<LevelRange>) -> Vec<LevelRange> {
    entries.sort_unstable_by_key(|levels| levels.first());
    let mut holds: Vec<LevelRange> = Vec::with_capacity(entries.len());
    for levels in entries {
        match holds.last_mut() {
            Some(hold) if levels.first() <= hold.last().saturating_add(1) => {
                *hold = hold.stretched_to(levels);
            }
            _ => holds.push(levels),
        }
    }
    holds
}

#[cfg(test)]
mod tests;
