//! The passive tree of a version of Path of Exile 2, read from `tree.json`, the file Pathweaver
//! converts the tree export of Grinding Gear Games into (`docs/game-data.md`, The passive tree;
//! its format in `web/src/lib/game-data/format.ts`, `PassiveTree`): the passives a build can
//! name, their links and the classes.
//!
//! The crate never panics: it runs in the WebAssembly module of the website, where a panic
//! would abort the page.
#![cfg_attr(
    not(test),
    deny(
        clippy::arithmetic_side_effects,
        clippy::indexing_slicing,
        clippy::string_slice,
        clippy::unwrap_used,
        clippy::expect_used,
        clippy::panic,
        clippy::unreachable,
        clippy::todo,
        clippy::unimplemented
    )
)]

mod build_ascendancy;
#[cfg(test)]
mod corpus;
mod drawn_tree;
#[cfg(test)]
mod fixtures;
mod format;
#[cfg(test)]
mod game_version;
mod named_ids;
mod neighbours;
mod passive_card;
mod passive_offer;
mod passives_at_level;
mod passives_not_drawn;
#[cfg(test)]
mod sample_build;
#[cfg(test)]
mod tests;
mod tree_error;

use std::collections::BTreeMap;

use format::TreeFile;
use neighbours::{neighbour_places, place_of};

pub use drawn_tree::{DrawnLink, DrawnPassive, DrawnPlace, DrawnTree, LinkArc};
pub use format::{
    LinkCurve, PassiveCondition, PassiveKind, ReplaceableKind, ReplacementPassive, Replacements,
    TreeAscendancy, TreeClass, TreeLink, TreePassive, TreePosition, TurnWay,
};
pub use passive_card::{PassiveOnItsCard, TakenOnTheCard};
pub use passive_offer::PassiveOffer;
pub use passives_at_level::{
    ASCENDANCY_POINTS, PassiveAtLevel, PointsSpent, TakenIn, TakenState, TreeAtLevel,
};
pub use passives_not_drawn::{NotDrawnReason, PassiveNotDrawn};
pub use tree_error::{TreeError, TreePart};

/// The passive tree of a version of the game. Every id it names is one it has: a link joins two
/// of its passives, a class starts from one, and so on ([`TreeError`]).
#[derive(Debug, Clone, PartialEq)]
pub struct PassiveTree {
    /// Sorted by id.
    passives: Vec<TreePassive>,
    /// For each passive, in the order of `passives`, the places in that list of the passives a
    /// link joins it to.
    neighbour_places: Vec<Vec<usize>>,
    links: Vec<TreeLink>,
    classes: BTreeMap<String, TreeClass>,
}

impl PassiveTree {
    /// Reads the text of a `tree.json`.
    ///
    /// # Errors
    ///
    /// When the text isn't JSON in the format of `tree.json`, or names the id of a passive or
    /// of an ascendancy it doesn't have ([`TreeError`]).
    pub fn read(text: &str) -> Result<Self, TreeError> {
        let file: TreeFile = serde_json::from_str(text).map_err(|error| TreeError::NotATree {
            reason: error.to_string(),
        })?;
        file.check_ids_of_passives_and_classes()?;
        // A `BTreeMap` gives its entries sorted by key: the order `place_of` searches in.
        let passives_by_id = file.passives.into_iter();
        let passives: Vec<TreePassive> = passives_by_id
            .map(|(id, passive)| passive.into_tree_passive(id))
            .collect();
        Ok(Self {
            neighbour_places: neighbour_places(&passives, &file.links)?,
            passives,
            links: file.links,
            classes: file.classes,
        })
    }

    /// The passive of this id, when the tree has it.
    #[must_use]
    pub fn passive(&self, id: &str) -> Option<&TreePassive> {
        self.passives.get(place_of(&self.passives, id)?)
    }

    /// The passives a link joins to the passive of this id, in either direction, in the order
    /// of the links: none for a passive without a link; `None` when the tree doesn't have the
    /// passive.
    #[must_use]
    pub fn neighbours(&self, id: &str) -> Option<impl Iterator<Item = &TreePassive> + use<'_>> {
        let places = self.neighbour_places.get(place_of(&self.passives, id)?)?;
        Some(places.iter().filter_map(|&place| self.passives.get(place)))
    }

    /// The passives a build can name, sorted by id.
    #[must_use]
    pub fn passives(&self) -> &[TreePassive] {
        &self.passives
    }

    /// The links between the passives, in the order of their file.
    #[must_use]
    pub fn links(&self) -> &[TreeLink] {
        &self.links
    }

    /// The classes a build can be of, by their name, such as `Witch`: a build file names its
    /// ascendancy alone.
    #[must_use]
    pub fn classes(&self) -> &BTreeMap<String, TreeClass> {
        &self.classes
    }
}
