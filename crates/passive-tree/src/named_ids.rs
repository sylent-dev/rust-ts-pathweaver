//! Whether every id the passives and the classes of a tree file name is one the file has, so
//! that what reads the tree never follows an id to nothing: a class starts from a passive of
//! the tree, a passive names an ascendancy of a class, and so on. The two passives of a link
//! are checked where they are found (`neighbours.rs`). What the converter alone checks stays
//! its own (`docs/game-data.md`, The passive tree): no link from a passive to itself, no second
//! link between two passives.

use crate::format::{Replacements, TreeClass, TreeFile};
use crate::tree_error::{TreeError, TreePart};

impl TreeFile {
    /// Checks every id the passives and the classes of the file name: the ascendancy of a
    /// passive, and the ascendancy and the passives the game offers it on; the passive a class
    /// starts from, and those a class or an ascendancy has another in place of; the ascendancy
    /// whose passives another has.
    ///
    /// # Errors
    ///
    /// An id that no passive of the file has, or no ascendancy of its classes, with the part
    /// that names it.
    pub(crate) fn check_ids_of_passives_and_classes(&self) -> Result<(), TreeError> {
        self.check_ids_of_passives()?;
        self.check_ids_of_classes()
    }

    /// Checks the ascendancy of each passive, and the ascendancy and the passives the game
    /// offers it on.
    fn check_ids_of_passives(&self) -> Result<(), TreeError> {
        for (id, passive) in &self.passives {
            let this_passive = || TreePart::Passive { id: id.clone() };
            let condition = passive.unlocked_by.as_ref();
            let ascendancies = [
                passive.ascendancy.as_ref(),
                condition.and_then(|condition| condition.ascendancy.as_ref()),
            ];
            for ascendancy in ascendancies.into_iter().flatten() {
                self.check_ascendancy(ascendancy, &this_passive)?;
            }
            for passive_to_take_first in condition
                .into_iter()
                .flat_map(|condition| &condition.passives)
            {
                self.check_passive(passive_to_take_first, &this_passive)?;
            }
        }
        Ok(())
    }

    /// Checks the passive each class starts from, the passives a class or an ascendancy has
    /// another in place of, and the ascendancy whose passives another has.
    fn check_ids_of_classes(&self) -> Result<(), TreeError> {
        for (name, class) in &self.classes {
            let this_class = || TreePart::Class { name: name.clone() };
            self.check_passive(&class.start, &this_class)?;
            self.check_passives_replaced(&class.replacements, &this_class)?;
            for (id, ascendancy) in &class.ascendancies {
                let this_ascendancy = || TreePart::Ascendancy { id: id.clone() };
                if let Some(ascendancy_of_its_passives) = &ascendancy.passives_of {
                    self.check_ascendancy(ascendancy_of_its_passives, &this_ascendancy)?;
                }
                self.check_passives_replaced(&ascendancy.replacements, &this_ascendancy)?;
            }
        }
        Ok(())
    }

    /// Checks that each passive replaced is a passive of the file.
    fn check_passives_replaced(
        &self,
        replacements: &Replacements,
        named_by: &impl Fn() -> TreePart,
    ) -> Result<(), TreeError> {
        replacements
            .keys()
            .try_for_each(|replaced| self.check_passive(replaced, named_by))
    }

    /// Checks that `id` is the id of a passive of the file.
    fn check_passive(&self, id: &str, named_by: &impl Fn() -> TreePart) -> Result<(), TreeError> {
        if self.passives.contains_key(id) {
            return Ok(());
        }
        Err(TreeError::UnknownPassive {
            id: id.to_owned(),
            named_by: named_by(),
        })
    }

    /// Checks that `id` is the id of an ascendancy of a class of the file.
    fn check_ascendancy(
        &self,
        id: &str,
        named_by: &impl Fn() -> TreePart,
    ) -> Result<(), TreeError> {
        let is_of_a_class = |class: &TreeClass| class.ascendancies.contains_key(id);
        if self.classes.values().any(is_of_a_class) {
            return Ok(());
        }
        Err(TreeError::UnknownAscendancy {
            id: id.to_owned(),
            named_by: named_by(),
        })
    }
}

#[cfg(test)]
mod tests;
