//! The names of the hints of the corpus (`docs/build-files-in-the-wild.md`), whose files are
//! kept out of Git in `inputs/builds/`: the bases taken off, to record again when the rule of the
//! name of an item or the corpus change; the items found in the game data are checked by the
//! interface (`web/src/lib/game-data/game-data.corpus.spec.ts`). Run it with
//! `cargo test -p pathweaver-build-file corpus -- --ignored`.

use std::collections::BTreeMap;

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
