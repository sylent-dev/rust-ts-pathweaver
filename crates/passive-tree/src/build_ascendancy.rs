//! The ascendancy a build file names, as the tree has it: the passives the game offers to its
//! builds, and those it or its class has in place of others (`specs.md`, Passive tree).

use pathweaver_build_file::Build;

use crate::PassiveTree;
use crate::format::{ReplacementPassive, TreeAscendancy, TreeClass, TreePassive};
use crate::passive_offer::PassiveOffer;

/// An ascendancy of the tree, by the id a build file names it by.
#[derive(Debug, Clone, Copy)]
pub(crate) struct BuildAscendancy<'tree> {
    /// Its id, such as `Witch3b`.
    id: &'tree str,
    ascendancy: &'tree TreeAscendancy,
    class: &'tree TreeClass,
}

impl<'tree> BuildAscendancy<'tree> {
    /// The id of the ascendancy whose passives it has: its own, or for an ascendancy without a
    /// passive of its own that of another (`Witch3` for `Witch3b`, the Abyssal Lich).
    fn id_of_its_passives(&self) -> &'tree str {
        self.ascendancy.passives_of.as_deref().unwrap_or(self.id)
    }

    /// The passive the ascendancy or its class has in place of the passive of this id, if any;
    /// that of the ascendancy first, were both to replace one (none does at 0.5.5).
    pub(crate) fn replacement_of(&self, passive_id: &str) -> Option<&'tree ReplacementPassive> {
        let of_the_ascendancy = self.ascendancy.replacements.get(passive_id);
        of_the_ascendancy.or_else(|| self.class.replacements.get(passive_id))
    }

    /// Whether the game offers a passive to the builds of the ascendancy.
    fn is_offered(&self, passive: &TreePassive) -> bool {
        match passive.offer() {
            PassiveOffer::EveryBuild => true,
            PassiveOffer::ItsAscendancy(ascendancy) => ascendancy == self.id_of_its_passives(),
            PassiveOffer::OneAscendancyAlone(ascendancy) => ascendancy == self.id,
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
        None => passive.offer() == PassiveOffer::EveryBuild,
    }
}

impl PassiveTree {
    /// The ascendancy a build file names, when a class of the tree has it.
    pub(crate) fn ascendancy_of(&self, build: &Build) -> Option<BuildAscendancy<'_>> {
        let id = build.ascendancy.get()?;
        self.build_ascendancy(id)
    }

    /// The ascendancy of this id, when a class of the tree has it.
    pub(crate) fn build_ascendancy(&self, id: &str) -> Option<BuildAscendancy<'_>> {
        let mut classes = self.classes.values();
        classes.find_map(|class| {
            let (id, ascendancy) = class.ascendancies.get_key_value(id)?;
            Some(BuildAscendancy {
                id,
                ascendancy,
                class,
            })
        })
    }
}

#[cfg(test)]
mod tests;
