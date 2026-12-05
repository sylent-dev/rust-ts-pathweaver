//! What the tree draws when it reads no build (`specs.md`, Passive tree): the passives of
//! every class, and the links between them, a curved one as the arc a canvas draws. The
//! passives of an ascendancy, those the game offers to one ascendancy alone and those without
//! a link are drawn for the builds that have them, which this reads none of.

use std::f64::consts::{PI, TAU};

use crate::PassiveTree;
use crate::format::{LinkCurve, TreeLink, TreePassive, TreePosition, TurnWay};
use crate::neighbours::place_of;

/// The passives and the links the tree draws.
#[derive(Debug, Clone, PartialEq)]
pub struct DrawnTree<'tree> {
    /// Sorted by id.
    pub passives: Vec<&'tree TreePassive>,
    /// In the order of their file.
    pub links: Vec<DrawnLink>,
}

/// A link drawn between two passives drawn, in the direction of its file.
#[derive(Debug, Clone, Copy, PartialEq)]
pub struct DrawnLink {
    /// The place of its first passive among the passives drawn.
    pub from: usize,
    /// The place of its second passive among the passives drawn.
    pub to: usize,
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

/// Whether the game offers a passive to the builds of every class and ascendancy: neither a
/// passive of an ascendancy, nor one behind the condition of an ascendancy (those of the
/// Oracle).
fn is_of_every_build(passive: &TreePassive) -> bool {
    let condition = passive.unlocked_by.as_ref();
    let ascendancy_of_its_condition = condition.and_then(|condition| condition.ascendancy.as_ref());
    passive.ascendancy.is_none() && ascendancy_of_its_condition.is_none()
}

impl PassiveTree {
    /// What the tree draws when it reads no build: the passives the game offers to every
    /// build, but those without a link, which float on the tree; and the links between two of
    /// them, but those of a passive whose links the game hides.
    #[must_use]
    pub fn drawn_without_a_build(&self) -> DrawnTree<'_> {
        let mut passives = Vec::new();
        // In the order of the passives of the tree; none for a passive that isn't drawn.
        let mut drawn_place_of_each_passive = Vec::with_capacity(self.passives.len());
        for (passive, neighbour_places) in self.passives.iter().zip(&self.neighbour_places) {
            let is_drawn = is_of_every_build(passive) && !neighbour_places.is_empty();
            drawn_place_of_each_passive.push(is_drawn.then_some(passives.len()));
            if is_drawn {
                passives.push(passive);
            }
        }
        let links = self.links.iter();
        DrawnTree {
            links: links
                .filter_map(|link| self.drawn_link(link, &drawn_place_of_each_passive))
                .collect(),
            passives,
        }
    }

    /// A link as the tree draws it, when its two passives are drawn and neither hides its
    /// links.
    fn drawn_link(
        &self,
        link: &TreeLink,
        drawn_place_of_each_passive: &[Option<usize>],
    ) -> Option<DrawnLink> {
        let drawn_end = |id: &str| {
            let place = place_of(&self.passives, id)?;
            let passive = self.passives.get(place)?;
            let drawn_place = (*drawn_place_of_each_passive.get(place)?)?;
            (!passive.hides_its_links).then_some((drawn_place, passive.position))
        };
        let (from, from_position) = drawn_end(&link.from)?;
        let (to, to_position) = drawn_end(&link.to)?;
        Some(DrawnLink {
            from,
            to,
            arc: link
                .curve
                .map(|curve| LinkArc::of(curve, from_position, to_position)),
        })
    }
}

#[cfg(test)]
mod tests;
