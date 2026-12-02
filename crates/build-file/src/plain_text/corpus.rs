//! The names of the hints of the corpus (`docs/build-files-in-the-wild.md`), whose files are
//! kept out of Git in `inputs/builds/`: the bases taken off, and the items found in the game data
//! of the page, to record again when the rule of the name of an item, the game data or the corpus
//! change. Run it with `cargo test -p pathweaver-build-file corpus -- --ignored`.

use std::collections::BTreeMap;

use super::game_data_items::{GameDataItems, unknown_items};
use super::*;

#[test]
#[ignore = "reads the corpus of inputs/builds, kept out of Git"]
fn the_names_of_the_corpus_that_lose_their_base() {
    let corpus = crate::fixtures::corpus();
    let first_lines = corpus.values().flat_map(|build| {
        let slots = build.inventory_slots.get().map_or(&[][..], Vec::as_slice);
        slots.iter().filter_map(|slot| match slot.on_slot().item {
            HintItem::Named(line) => Some(line),
            HintItem::Unique(_) | HintItem::Unnamed => None,
        })
    });
    let (mut lines, mut cut, mut kept_ending_in_parentheses) = (0, BTreeMap::new(), Vec::new());
    for line in first_lines {
        lines += 1;
        let whole = without_markup(line);
        let whole = plain_text(&whole).map(Cow::into_owned);
        let shown = HintItem::Named(line).shown_name();
        match (whole, shown) {
            (Some(whole), Some(shown)) if whole != shown => {
                *cut.entry((whole, shown)).or_insert(0) += 1;
            }
            (Some(whole), _) if whole.ends_with(')') => kept_ending_in_parentheses.push(whole),
            _ => {}
        }
    }

    // Measured on 2026-11-28, on the 32 files of 2026-11-16: 23 hints cut, of 12 names, each
    // with how many hints name it; none other ends in parentheses.
    let cut: Vec<(&str, &str, usize)> = cut
        .iter()
        .map(|((whole, shown), hints)| (whole.as_str(), shown.as_str(), *hints))
        .collect();
    assert_eq!(lines, 288);
    assert_eq!(
        cut,
        [
            ("Any Ring (Resistance Base)", "Any Ring", 4),
            ("Armour (Str Base)", "Armour", 8),
            ("Barbed Bracers (Dex Base)", "Barbed Bracers", 1),
            ("Bombard Crossbow (Str/Dex Base)", "Bombard Crossbow", 1),
            ("Dragonscale Boots (Dex Base)", "Dragonscale Boots", 1),
            ("Hunting Bracers (Dex Base)", "Hunting Bracers", 1),
            ("Hunting Shoes (Dex/Int Base)", "Hunting Shoes", 1),
            ("Oak Mask (Dex/Int Base)", "Oak Mask", 1),
            ("Obliterator Bow (Dex Base)", "Obliterator Bow", 1),
            ("Sacramental Robe (Int Base)", "Sacramental Robe", 1),
            ("Twin Bow (Dex Base)", "Twin Bow", 2),
            ("Wyrmscale Coat (Dex Base)", "Wyrmscale Coat", 1),
        ]
    );
    assert_eq!(kept_ending_in_parentheses, Vec::<String>::new());
}

#[test]
#[ignore = "reads the corpus of inputs/builds, kept out of Git"]
fn the_items_the_hints_of_the_corpus_name_in_the_game_data() {
    let items = GameDataItems::of_the_page();
    let (mut hints, mut known_uniques, mut known_bases) = (0, 0, 0);
    let mut uniques_with_their_tooltip = 0;
    let mut unknown: BTreeMap<String, usize> = BTreeMap::new();
    for build in crate::fixtures::corpus().values() {
        let slots = build.inventory_slots.get().map_or(&[][..], Vec::as_slice);
        for item in slots.iter().map(|slot| slot.on_slot().item) {
            hints += 1;
            uniques_with_their_tooltip += usize::from(items.have_the_tooltip_of(item));
            match item {
                HintItem::Unique(_) if items.know(item) => known_uniques += 1,
                HintItem::Named(_) if items.know(item) => known_bases += 1,
                _ => {}
            }
        }
        for item in unknown_items(build, &items) {
            // A hint without a name, its text empty, as « ».
            let name = item.shown_name().unwrap_or_default();
            *unknown.entry(name).or_insert(0) += 1;
        }
    }

    // Measured on 2026-12-02, on the 32 files of 2026-11-16 and the game data of 0.5.5.10: 281
    // hints of 326, every unique, with its tooltip from Path of Building, and every base but the
    // free texts of their authors, each by the name the page shows, with how many hints name it.
    let unknown: Vec<(&str, usize)> = unknown
        .iter()
        .map(|(name, count)| (name.as_str(), *count))
        .collect();
    assert_eq!((hints, known_uniques, known_bases), (326, 37, 244));
    assert_eq!(uniques_with_their_tooltip, 37);
    assert_eq!(
        unknown,
        [
            ("", 1),
            ("Any Amulet", 2),
            ("Any Belt", 2),
            ("Any Ring", 4),
            ("Any Two Handed Mace", 2),
            ("Any evasion body armour", 1),
            ("Armour", 8),
            ("Author stages: 1-5 opening", 3),
            ("Author stages: 1-5 opening; 6-13 Essence Drain", 3),
            (
                "Author stages: 1-5 opening; 6-13 Essence Drain; 14-19 Ember Fusillade",
                1
            ),
            ("Author stages: 14-19 Ember Fusillade", 3),
            (
                "Author stages: 6-13 Essence Drain; 14-19 Ember Fusillade",
                2
            ),
            ("Choose a bow", 1),
            ("Drop Talisman and lock Bow + Quiver on both slots", 2),
            ("Flask upgrade lvl 10, 16, 23, 30, 40, 50, 60", 2),
            (
                "Get a low level Changeling or Nettle Talisman for pounce.",
                1
            ),
            ("Get lvl 5 Shortbow at Red Vale - Trans + Aug", 1),
            (
                "Look for lvl 33 Dualstring or Cultist Bow - Craft 2 sockets + 6 mod",
                1
            ),
            ("Look for lvl 46 Artillery Bow - Craft 2 sockets + 6 mod", 1),
            ("Movement speed tiers:", 1),
            ("Quiver", 1),
            (
                "Ring (Iron Ring)\\nStat Priority\\n1. +# to maximum Life\\n2. Cold Resistance\\n3. Attack Speed",
                1
            ),
            ("T1 | 80 | 55-60%", 1),
        ]
    );
}
