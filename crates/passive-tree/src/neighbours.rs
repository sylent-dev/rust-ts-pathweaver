//! The graph of the tree: where a passive is in the list of the passives, and which passives
//! its links join it to.

use crate::format::{TreeLink, TreePassive};
use crate::tree_error::{TreeError, TreePart};

/// The place of the passive `id` in `passives`, sorted by id, when it is one of them.
pub(crate) fn place_of(passives: &[TreePassive], id: &str) -> Option<usize> {
    passives
        .binary_search_by(|passive| passive.id.as_str().cmp(id))
        .ok()
}

/// For each passive of `passives`, sorted by id, in their order: the places in that list of the
/// passives a link joins it to, in either direction, in the order of the links.
///
/// # Errors
///
/// A link to or from an id that no passive has.
pub(crate) fn neighbour_places(
    passives: &[TreePassive],
    links: &[TreeLink],
) -> Result<Vec<Vec<usize>>, TreeError> {
    let mut neighbour_places = vec![Vec::new(); passives.len()];
    for link in links {
        let place_of_its_passive = |id: &str| {
            place_of(passives, id).ok_or_else(|| TreeError::UnknownPassive {
                id: id.to_owned(),
                named_by: TreePart::Link {
                    from: link.from.clone(),
                    to: link.to.clone(),
                },
            })
        };
        let from = place_of_its_passive(&link.from)?;
        let to = place_of_its_passive(&link.to)?;
        // Both places are in the list, which has one entry per passive.
        for (place, neighbour_place) in [(from, to), (to, from)] {
            if let Some(places) = neighbour_places.get_mut(place) {
                places.push(neighbour_place);
            }
        }
    }
    Ok(neighbour_places)
}

#[cfg(test)]
mod tests;
