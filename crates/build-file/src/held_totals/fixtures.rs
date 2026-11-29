//! What the tests of the totals share with the measures of the corpus: what a build holds,
//! read the long way, which the totals are compared with.

use std::collections::BTreeSet;

use crate::{Build, HIGHEST_LEVEL, HeldTotals, LOWEST_LEVEL};

/// What the build holds at one level at least, read level by level from [`Build::at_level`].
pub fn held_over_every_level(build: &Build) -> HeldTotals {
    let mut passives = BTreeSet::new();
    let mut skills = BTreeSet::new();
    let mut supports = BTreeSet::new();
    let mut hints = BTreeSet::new();
    for level in LOWEST_LEVEL..=HIGHEST_LEVEL {
        let at_level = build.at_level(level);
        passives.extend(at_level.passives.into_iter().map(|held| held.what));
        skills.extend(at_level.skills.into_iter().map(|held| held.what));
        supports.extend(at_level.supports.into_iter().map(|held| held.what));
        hints.extend(at_level.hints.into_iter().map(|held| held.what));
    }
    HeldTotals {
        passives: passives.len(),
        skills: skills.len(),
        supports: supports.len(),
        hints: hints.len(),
    }
}
