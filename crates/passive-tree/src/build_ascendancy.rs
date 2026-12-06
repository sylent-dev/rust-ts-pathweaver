//! The ascendancy a build file names, as the tree has it: the passives the game offers to its
//! builds (`specs.md`, Passive tree).

use crate::PassiveTree;
use crate::format::{TreeAscendancy, TreePassive};
use crate::passive_offer::PassiveOffer;

/// An ascendancy of the tree, by the id a build file names it by.
#[derive(Debug, Clone, Copy)]
pub(crate) struct BuildAscendancy<'tree> {
    /// Its id, such as `Witch3b`.
    id: &'tree str,
    ascendancy: &'tree TreeAscendancy,
}

impl<'tree> BuildAscendancy<'tree> {
    /// The id of the ascendancy whose passives it has: its own, or for an ascendancy without a
    /// passive of its own that of another (`Witch3` for `Witch3b`, the Abyssal Lich).
    fn id_of_its_passives(&self) -> &'tree str {
        self.ascendancy.passives_of.as_deref().unwrap_or(self.id)
    }

    /// Whether the game offers a passive to the builds of the ascendancy.
    fn is_offered(&self, passive: &TreePassive) -> bool {
        match passive.offer() {
            PassiveOffer::ToEveryBuild => true,
            PassiveOffer::ToItsAscendancy(ascendancy) => ascendancy == self.id_of_its_passives(),
            PassiveOffer::ToOneAscendancyAlone(ascendancy) => ascendancy == self.id,
        }
    }
}

/// Whether the game offers a passive to a build of this ascendancy: to a build without an
/// ascendancy the tree has, the passives of every build alone.
pub(crate) fn is_offered_to(
    ascendancy_of_build: Option<BuildAscendancy<'_>>,
    passive: &TreePassive,
) -> bool {
    match ascendancy_of_build {
        Some(ascendancy) => ascendancy.is_offered(passive),
        None => passive.offer() == PassiveOffer::ToEveryBuild,
    }
}

impl PassiveTree {
    /// The ascendancy of this id, when a class of the tree has it.
    pub(crate) fn build_ascendancy(&self, id: &str) -> Option<BuildAscendancy<'_>> {
        let mut classes = self.classes.values();
        classes.find_map(|class| {
            let (id, ascendancy) = class.ascendancies.get_key_value(id)?;
            Some(BuildAscendancy { id, ascendancy })
        })
    }
}

#[cfg(test)]
mod tests;
