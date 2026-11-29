//! How many things a build holds over its levels (`specs.md`, Window layout: the entries of the
//! colophon of the About tab), each thing counted once, as [`Build::at_level`] reads it: a
//! passive by its id and its weapon set, a skill by its id, a support by its id and its skill,
//! a hint by its slot and its item.

use std::collections::BTreeSet;

use crate::Build;
use crate::held::Setting;

/// How many things a build holds at one level at least: what applies at no level (an entry
/// with an invalid interval, an entry ignored, a support whose levels never meet those of its
/// skill) counts nothing.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct HeldTotals {
    pub passives: usize,
    pub skills: usize,
    pub supports: usize,
    /// The hints of the inventory, the items of the colophon.
    pub hints: usize,
}

impl Build {
    /// How many things the build holds over its levels, each once, however many entries set it
    /// and at however many levels: the same passive listed twice, or a gem listed again from
    /// level to level, is one thing. Counted from the levels of each entry, never by reading
    /// [`Build::at_level`] at each level: on a file of 1 MB of 115,965 passives, 6 ms against
    /// 1.2 s (`changes/large_files.rs`, measured on 2026-11-24, before the limit of the entries
    /// of 4i2b).
    #[must_use]
    pub fn held_totals(&self) -> HeldTotals {
        HeldTotals {
            passives: distinct(self.passive_settings()),
            skills: distinct(self.skill_settings()),
            supports: distinct(self.support_settings()),
            hints: distinct(self.hint_settings()),
        }
    }
}

/// How many different things the entries of a list set at one level at least.
fn distinct<'a, T: Ord>(settings: impl Iterator<Item = Setting<'a, T>>) -> usize {
    let applying = settings.filter(|setting| setting.levels.is_some());
    let things: BTreeSet<T> = applying.map(|setting| setting.what).collect();
    things.len()
}

#[cfg(test)]
mod corpus;
#[cfg(test)]
mod fixtures;
#[cfg(test)]
mod tests;
