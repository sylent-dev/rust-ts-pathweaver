//! What the tree draws (`specs.md`, Passive tree): the passives the game offers to a build, or
//! to every build when it reads none, and the links between them, a curved one as the arc a
//! canvas draws. A passive without a link is drawn for the builds that take it alone, and a
//! passive the class or the ascendancy of the build has another in place of, as that other.

use std::collections::BTreeSet;
use std::f64::consts::{PI, TAU};

use pathweaver_build_file::Build;

use crate::PassiveTree;
use crate::build_ascendancy::{BuildAscendancy, is_offered_to};
use crate::format::{
    LinkCurve, PassiveKind, ReplacementPassive, TreeLink, TreePassive, TreePosition, TurnWay,
};
use crate::neighbours::place_of;

/// The passives and the links the tree draws.
#[derive(Debug, Clone, PartialEq)]
pub struct DrawnTree<'tree> {
    /// Sorted by the id a build file names them by.
    pub passives: Vec<DrawnPassive<'tree>>,
    /// In the order of their file.
    pub links: Vec<DrawnLink>,
}

/// A passive the tree draws, as the build it is drawn for has it.
#[derive(Debug, Clone, Copy, PartialEq)]
pub struct DrawnPassive<'tree> {
    /// The passive of the tree: the id a build file names it by, its position and its links.
    pub tree_passive: &'tree TreePassive,
    /// The passive the class or the ascendancy of the build has in its place, if any: what the
    /// build has there, at the same position and with the same links.
    pub replacement: Option<&'tree ReplacementPassive>,
}

impl<'tree> DrawnPassive<'tree> {
    /// The id its texts are found by, its name and its stats: its own, or that of the passive
    /// the build has in its place.
    #[must_use]
    pub fn texts_id(&self) -> &'tree str {
        match self.replacement {
            Some(replacement) => &replacement.id,
            None => &self.tree_passive.id,
        }
    }

    /// What it is, which its frame shows: for a passive the build has another in place of,
    /// the kind of that other.
    #[must_use]
    pub fn kind(&self) -> PassiveKind {
        match self.replacement {
            Some(replacement) => replacement.kind.into(),
            None => self.tree_passive.kind,
        }
    }

    /// The index of its icon in the sheets of the icons of the version, that of the passive
    /// the build has in its place when it has one; none for the kinds the tree draws by their
    /// frame alone.
    #[must_use]
    pub fn icon_index(&self) -> Option<u32> {
        match self.replacement {
            Some(replacement) => Some(replacement.icon_index),
            None => self.tree_passive.icon_index,
        }
    }
}

/// The place of a passive among those the tree draws for one build ([`DrawnTree::passives`]),
/// apart from its place in the tree, the same for every build: valid for the ascendancy and the
/// passives taken it was read with, a passive without a link taken or given back moving the
/// places after it.
#[derive(Debug, Clone, Copy, PartialEq, Eq, PartialOrd, Ord)]
pub struct DrawnPlace(pub usize);

/// Where the passives the tree draws for a build are among them.
pub(crate) struct DrawnPlaces<'tree> {
    /// The ascendancy of the build, when the tree has it: its passives, and those it or its
    /// class has in place of others.
    ascendancy_of_build: Option<BuildAscendancy<'tree>>,
    /// For each passive of the tree, in their order, its place among the passives drawn; none
    /// for a passive that isn't drawn.
    pub of_each_passive: Vec<Option<DrawnPlace>>,
}

/// A link drawn between two passives drawn, in the direction of its file.
#[derive(Debug, Clone, Copy, PartialEq)]
pub struct DrawnLink {
    /// The place of its first passive among the passives drawn.
    pub from: DrawnPlace,
    /// The place of its second passive among the passives drawn.
    pub to: DrawnPlace,
    /// None for a straight link.
    pub arc: Option<LinkArc>,
}

/// The arc of a circle a curved link follows from its first passive to its second, as a canvas
/// draws one. Its angles are in radians, as the screen turns, `y` down: 0 to the right of the
/// centre, a quarter of a turn below it.
#[derive(Debug, Clone, Copy, PartialEq)]
pub struct LinkArc {
    pub centre: TreePosition,
    /// The distance from the centre to the first passive, in the units of the tree; the second
    /// is as far, within what the file rounds.
    pub radius: f64,
    /// The angle of the first passive seen from the centre.
    pub start_angle: f64,
    /// The angle of the second passive seen from the centre.
    pub end_angle: f64,
    /// The way the link turns from the first angle to the second: the short way, or for a link
    /// along half a circle the way its file writes.
    pub turn_way: TurnWay,
}

impl LinkArc {
    /// The arc of a curve between the positions of its two passives.
    fn of(curve: LinkCurve, from: TreePosition, to: TreePosition) -> Self {
        let LinkCurve { centre, half_turn } = curve;
        let start_angle = angle_seen_from(centre, from);
        let end_angle = angle_seen_from(centre, to);
        Self {
            centre,
            radius: (from.x - centre.x).hypot(from.y - centre.y),
            start_angle,
            end_angle,
            turn_way: half_turn.unwrap_or_else(|| short_way(start_angle, end_angle)),
        }
    }
}

/// The angle of a position seen from a centre, in radians, from −π to π.
fn angle_seen_from(centre: TreePosition, position: TreePosition) -> f64 {
    (position.y - centre.y).atan2(position.x - centre.x)
}

/// The short way to turn from an angle to another.
fn short_way(start_angle: f64, end_angle: f64) -> TurnWay {
    let clockwise_turn = (end_angle - start_angle).rem_euclid(TAU);
    if clockwise_turn < PI {
        TurnWay::Clockwise
    } else {
        TurnWay::Anticlockwise
    }
}

impl PassiveTree {
    /// What the tree draws when it reads no build: the passives the game offers to every
    /// build, but those without a link, which float on the tree; and the links between two of
    /// them, but those of a passive whose links the game hides.
    #[must_use]
    pub fn drawn_without_a_build(&self) -> DrawnTree<'_> {
        self.drawn(self.drawn_places(None, &BTreeSet::new()))
    }

    /// What the tree draws for a build, from the ascendancy its file names, such as `Witch3b`,
    /// and the passives it takes at a level or another: the passives the game offers to its
    /// ascendancy, those of every build alone for an ascendancy the tree doesn't have, a
    /// passive without a link only when the build takes it, each as its class or its
    /// ascendancy has it; and the links between two of them, but those of a passive whose
    /// links the game hides and those between an ascendancy and the rest of the tree. A
    /// passive the build takes and the game doesn't offer to its ascendancy isn't drawn.
    #[must_use]
    pub fn drawn_for(&self, build: &Build) -> DrawnTree<'_> {
        self.drawn(self.drawn_places_for(build))
    }

    /// What the tree draws for a build of the ascendancy of this id, if any, that takes the
    /// passives of these ids at a level or another, for the tests that write no build file.
    #[cfg(test)]
    pub(crate) fn drawn_for_a_build(
        &self,
        ascendancy_id: Option<&str>,
        ids_of_passives_taken: &BTreeSet<&str>,
    ) -> DrawnTree<'_> {
        let ascendancy_of_build = ascendancy_id.and_then(|id| self.build_ascendancy(id));
        self.drawn(self.drawn_places(ascendancy_of_build, ids_of_passives_taken))
    }

    /// The places of the passives the tree draws for a build, from its file: the one reading
    /// of its ascendancy and of its passives that what the tree draws for it and its passives
    /// at a level share, so that their places agree.
    pub(crate) fn drawn_places_for(&self, build: &Build) -> DrawnPlaces<'_> {
        let ascendancy_id = build.ascendancy.get().map(String::as_str);
        let ascendancy_of_build = ascendancy_id.and_then(|id| self.build_ascendancy(id));
        self.drawn_places(ascendancy_of_build, &build.ids_of_passives_taken())
    }

    /// The id a build file names the passive by that the tree draws at `drawn_place` among
    /// those it draws for the build, none for a place no passive drawn has.
    pub(crate) fn id_drawn_at(&self, build: &Build, drawn_place: DrawnPlace) -> Option<&str> {
        let drawn_place_of_each_passive = self.drawn_places_for(build).of_each_passive;
        let place_in_tree = drawn_place_of_each_passive
            .iter()
            .position(|place| *place == Some(drawn_place))?;
        let passive = self.passives.get(place_in_tree)?;
        Some(&passive.id)
    }

    /// What the tree draws, from the places of its passives drawn.
    fn drawn<'tree>(&'tree self, places: DrawnPlaces<'tree>) -> DrawnTree<'tree> {
        let DrawnPlaces {
            ascendancy_of_build,
            of_each_passive: drawn_place_of_each_passive,
        } = places;
        let drawn_passives = self.passives.iter().zip(&drawn_place_of_each_passive);
        let passives = drawn_passives
            .filter(|(_, drawn_place)| drawn_place.is_some())
            .map(|(passive, _)| DrawnPassive {
                tree_passive: passive,
                replacement: ascendancy_of_build
                    .and_then(|ascendancy| ascendancy.replacement_of(&passive.id)),
            })
            .collect();
        let links = self.links.iter();
        DrawnTree {
            links: links
                .filter_map(|link| self.drawn_link(link, &drawn_place_of_each_passive))
                .collect(),
            passives,
        }
    }

    /// The places of the passives drawn for a build of an ascendancy, or without one, that
    /// takes these passives.
    fn drawn_places<'tree>(
        &'tree self,
        ascendancy_of_build: Option<BuildAscendancy<'tree>>,
        ids_of_passives_taken: &BTreeSet<&str>,
    ) -> DrawnPlaces<'tree> {
        let mut drawn_count = 0_usize;
        let passives = self.passives.iter().zip(&self.neighbour_places);
        let of_each_passive = passives
            .map(|(passive, neighbour_places)| {
                let floats_without_being_taken = neighbour_places.is_empty()
                    && !ids_of_passives_taken.contains(passive.id.as_str());
                let is_drawn =
                    is_offered_to(ascendancy_of_build, passive) && !floats_without_being_taken;
                let drawn_place = is_drawn.then_some(DrawnPlace(drawn_count));
                drawn_count = drawn_count.saturating_add(usize::from(is_drawn));
                drawn_place
            })
            .collect();
        DrawnPlaces {
            ascendancy_of_build,
            of_each_passive,
        }
    }

    /// A link as the tree draws it, when its two passives are drawn, neither hides its links,
    /// and both or neither are of an ascendancy: a link from an ascendancy to the rest of the
    /// tree would cross the disc at its centre.
    fn drawn_link(
        &self,
        link: &TreeLink,
        drawn_place_of_each_passive: &[Option<DrawnPlace>],
    ) -> Option<DrawnLink> {
        let drawn_end = |id: &str| {
            let place = place_of(&self.passives, id)?;
            let drawn_place = (*drawn_place_of_each_passive.get(place)?)?;
            Some((drawn_place, self.passives.get(place)?))
        };
        let (from, from_passive) = drawn_end(&link.from)?;
        let (to, to_passive) = drawn_end(&link.to)?;
        let is_hidden_by_the_game = from_passive.hides_its_links || to_passive.hides_its_links;
        let leaves_an_ascendancy =
            from_passive.is_of_an_ascendancy() != to_passive.is_of_an_ascendancy();
        if is_hidden_by_the_game || leaves_an_ascendancy {
            return None;
        }
        Some(DrawnLink {
            from,
            to,
            arc: link
                .curve
                .map(|curve| LinkArc::of(curve, from_passive.position, to_passive.position)),
        })
    }
}

#[cfg(test)]
mod tests;
