//! The cells of the builds of the corpus (`docs/build-files-in-the-wild.md`), whose files are
//! kept out of Git in `inputs/builds/`: the cells with two hints at a level `specs.md` quotes, to
//! record again when the rules of the cells or the corpus change. Run it with
//! `cargo test -p pathweaver-build-file corpus -- --ignored`.

use std::collections::BTreeSet;

use super::fixtures::{arrivals_by_the_cells, arrivals_by_the_changes, arrivals_by_upcoming};
use super::*;
use crate::fixtures::corpus;
use crate::{HIGHEST_LEVEL, LOWEST_LEVEL};

/// A cell with two hints at a level: the build, the slot of the cell, the item it shows and the
/// first of the others.
type CellOfTwoHints = (String, String, String, String);

/// The name of an item, as the window of « N changes » says it.
fn name_of(item: HintItem<'_>) -> String {
    item.shown_name().unwrap_or_else(|| "(nothing)".to_owned())
}

#[test]
#[ignore = "reads the corpus of inputs/builds/, kept out of Git"]
fn the_cells_of_two_hints_at_a_level_are_those_of_the_campaign_of_poe2_tools() {
    let mut found: BTreeSet<CellOfTwoHints> = BTreeSet::new();
    for (name, build) in corpus() {
        for level in LOWEST_LEVEL..=HIGHEST_LEVEL {
            for cell in build.hinted_cells_at(level, &CharmNames::default()) {
                for other in &cell.others {
                    found.insert((
                        name.clone(),
                        cell.cell.slot.to_owned(),
                        name_of(cell.shown.on_slot.item),
                        name_of(other.on_slot.item),
                    ));
                }
            }
        }
    }

    // Measured on 2026-12-02, on the 32 files of 2026-11-16: two weapons handed over at 32,
    // and a quiver beside a hint that names nothing.
    let campaign = "poe2-tools-fubgun-ice-shot-campaign.build";
    let expected = [
        (campaign, "Offhand1", "Quiver", "(nothing)"),
        (
            campaign,
            "Weapon1",
            "Look for lvl 33 Dualstring or Cultist Bow - Craft 2 sockets + 6 mod",
            "Get lvl 5 Shortbow at Red Vale - Trans + Aug",
        ),
        (
            campaign,
            "Weapon2",
            "Drop Talisman and lock Bow + Quiver on both slots",
            "Get a low level Changeling or Nettle Talisman for pounce.",
        ),
    ];
    let expected = expected.map(|(build, slot, shown, other)| {
        (
            build.to_owned(),
            slot.to_owned(),
            shown.to_owned(),
            other.to_owned(),
        )
    });
    assert_eq!(found, BTreeSet::from(expected));
}

#[test]
#[ignore = "reads the corpus of inputs/builds/, kept out of Git"]
fn the_hints_that_come_at_each_level_of_the_corpus_are_those_its_changes_add() {
    let charms = CharmNames::default();
    let mut arrival_count = 0;
    for (name, build) in corpus() {
        let by_the_changes = arrivals_by_the_changes(&build);
        assert_eq!(
            arrivals_by_the_cells(&build, &charms),
            by_the_changes,
            "{name}"
        );
        assert_eq!(
            arrivals_by_upcoming(&build, &charms),
            by_the_changes,
            "{name}"
        );
        arrival_count += by_the_changes.len();
    }

    // Measured on 2026-12-02, on the 32 files of 2026-11-16.
    assert_eq!(arrival_count, 202);
}
