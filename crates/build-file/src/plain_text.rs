//! The texts of a file the page shows as they are, without markup (`specs.md`, The header of a
//! build): the name, the author and a `link` that isn't an address; and the name of the item a
//! hint names, in the window of « N changes » (`specs.md`, Window layout). Like the author's
//! texts, they lose the characters that move the text around them (4g3, its third review): a
//! mark that turns the direction, in the name of a build, would turn the words drawn after it.

use std::borrow::Cow;

use crate::hidden_characters::{is_blank, without_characters_that_move_the_text};
use crate::{Build, HintItem, Markup, Piece};

impl Build {
    /// The name of the build as the page shows it: without the characters that move the text
    /// around it, nor the spaces around it; none when it shows nothing, a build the page calls
    /// untitled.
    #[must_use]
    pub fn shown_name(&self) -> Option<Cow<'_, str>> {
        plain_text(&self.name)
    }

    /// The author of the build as the page shows it: without the characters that move the text
    /// around it, nor the spaces around it; none when the file has none or it shows nothing.
    #[must_use]
    pub fn shown_author(&self) -> Option<Cow<'_, str>> {
        self.author.get().and_then(|author| plain_text(author))
    }
}

impl HintItem<'_> {
    /// The name of the item as the window of « N changes » says it: its unique, or the first line
    /// of its text read without its markup and without the base its author wrote after it, each
    /// shown as it is; none for a hint without either, or whose name shows nothing.
    #[must_use]
    pub fn shown_name(self) -> Option<String> {
        match self {
            Self::Unique(name) => plain_text(name).map(Cow::into_owned),
            Self::Named(line) => {
                let text = without_markup(line);
                let name = plain_text(&text)?;
                Some(without_base(&name).to_owned())
            }
            Self::Unnamed => None,
        }
    }
}

/// An author's text read without its markup: its tags gone, a line break a space.
fn without_markup(text: &str) -> String {
    let pieces = Markup::of(text).into_iter().map(|piece| match piece {
        Piece::Text { text, .. } | Piece::Link { address: text, .. } => text,
        Piece::LineBreak => " ".to_owned(),
    });
    pieces.collect()
}

/// The name of an item without the base its author wrote after it, in parentheses at its end
/// (`specs.md`, Window layout: « Sacramental Robe », not « Sacramental Robe (Int Base) »): the
/// window says what changes, not what the item is. Measured on the corpus on 2026-11-28 (the
/// owner): 23 names of its 288 end in « (… Base) », 19 of an attribute or two (« (Dex/Int
/// Base) ») and 4 « (Resistance Base) », none other in parentheses. A name that is its base alone
/// is kept whole.
fn without_base(name: &str) -> &str {
    let Some(before_closing) = name.strip_suffix(" Base)") else {
        return name;
    };
    let Some((before_base, base)) = before_closing.rsplit_once('(') else {
        return name;
    };
    let without = before_base.trim_end();
    if base.contains(')') || without.is_empty() {
        return name;
    }
    without
}

/// A text of the file shown as it is: without the characters that move the text around it,
/// nor the spaces around it; none when it shows nothing (spaces, marks that move the text and
/// characters drawn as nothing only). A character drawn as nothing stays where it is, even at
/// an end: it may shape the one before it (the form of an emoji, a flag) or set where its
/// punctuation goes (a mark of direction at the end of a name of Hebrew).
pub(crate) fn plain_text(text: &str) -> Option<Cow<'_, str>> {
    if is_blank(text) {
        return None;
    }
    Some(match without_characters_that_move_the_text(text) {
        Cow::Borrowed(text) => Cow::Borrowed(text.trim()),
        Cow::Owned(text) => Cow::Owned(text.trim().to_owned()),
    })
}

#[cfg(test)]
mod tests {
    use std::collections::BTreeMap;

    use serde_json::json;

    use super::*;
    use crate::fixtures::build;

    #[test]
    fn the_name_and_the_author_lose_what_moves_the_text_around_them() {
        let mut build = build(json!({ "author": " \u{202e}Fub\u{2066}gun\u{2069} " }));
        build.name = "\u{202b}Ice Shot\u{200f} \u{2029}Deadeye\u{85}".to_owned();

        assert_eq!(
            build.shown_name().as_deref(),
            Some("Ice Shot\u{200f} Deadeye")
        );
        assert_eq!(build.shown_author().as_deref(), Some("Fubgun"));
    }

    #[test]
    fn the_spaces_left_by_a_mark_that_moves_the_text_are_taken_off_too() {
        let mut build = build(json!({ "author": "\u{202e} Fubgun \u{2069}" }));
        build.name = "\u{2066} Ice Shot \u{2069}".to_owned();

        assert_eq!(build.shown_name().as_deref(), Some("Ice Shot"));
        assert_eq!(build.shown_author().as_deref(), Some("Fubgun"));
    }

    #[test]
    fn a_character_drawn_as_nothing_stays_where_it_is() {
        // The emoji of a frost and of swords, the flag of England, a name of Hebrew ending on its
        // mark of direction, which sets its « ! » at its end.
        let texts = [
            "Ice Strike \u{2744}\u{fe0f}",
            "Fub\u{200b}gun \u{2694}\u{fe0f}",
            "\u{1f3f4}\u{e0067}\u{e0062}\u{e0065}\u{e006e}\u{e0067}\u{e007f}",
            "\u{5e9}\u{5dc}\u{5d5}\u{5dd}!\u{200f}",
        ];
        // At the start, the space after it stays too: the cost of the rule, a space shown.
        let mut at_start = build(json!({ "author": "\u{200b} Fubgun" }));
        at_start.name = "\u{feff} Ice Shot".to_owned();
        assert_eq!(at_start.shown_name().as_deref(), Some("\u{feff} Ice Shot"));
        assert_eq!(at_start.shown_author().as_deref(), Some("\u{200b} Fubgun"));
        for text in texts {
            let mut build = build(json!({ "author": text }));
            build.name = text.to_owned();

            assert_eq!(build.shown_name().as_deref(), Some(text));
            assert_eq!(build.shown_author().as_deref(), Some(text));
        }
    }

    #[test]
    fn a_text_without_such_characters_is_borrowed_as_it_is_but_its_spaces() {
        let mut build = build(json!({ "author": "Fubgun" }));
        build.name = "  Ice Shot  ".to_owned();

        assert!(matches!(
            build.shown_name(),
            Some(Cow::Borrowed("Ice Shot"))
        ));
        assert!(matches!(
            build.shown_author(),
            Some(Cow::Borrowed("Fubgun"))
        ));
    }

    #[test]
    fn an_item_is_named_by_its_unique_or_by_the_first_line_of_its_text_without_its_markup() {
        assert_eq!(
            HintItem::Unique(" Blackflame ").shown_name().as_deref(),
            Some("Blackflame")
        );
        assert_eq!(
            HintItem::Named("<rgb(134, 189, 163)>{<b>{<m>{Wyrmscale Coat}}} \u{202e}")
                .shown_name()
                .as_deref(),
            Some("Wyrmscale Coat")
        );
        assert_eq!(
            HintItem::Named("<rgb(162, 207, 251)>{<b>{<m>{Sacramental Robe (Int Base)}}}")
                .shown_name()
                .as_deref(),
            Some("Sacramental Robe")
        );
        // A tag the game doesn't know is written as it is, as in every author's text.
        assert_eq!(
            HintItem::Named("<shiny>{Ring}").shown_name().as_deref(),
            Some("<shiny>{Ring}")
        );
        for nothing in [
            HintItem::Unique("\u{200b}"),
            HintItem::Named("<b>{ }"),
            HintItem::Unnamed,
        ] {
            assert_eq!(nothing.shown_name(), None, "{nothing:?}");
        }
    }

    #[test]
    fn an_item_is_named_without_the_base_its_author_wrote_after_it() {
        let names = [
            ("Oak Mask (Dex/Int Base)", "Oak Mask"),
            ("Bombard Crossbow (Str/Dex Base)", "Bombard Crossbow"),
            ("Any Ring  (Resistance Base)", "Any Ring"),
            // Only a base at the end, in its parentheses, and never the whole name.
            (
                "Ring (Int Base) of the North",
                "Ring (Int Base) of the North",
            ),
            ("Ring (Int) Base)", "Ring (Int) Base)"),
            ("Ring Int Base)", "Ring Int Base)"),
            ("(Int Base)", "(Int Base)"),
            ("Ring (Int base)", "Ring (Int base)"),
            // The last parentheses alone.
            ("Oak Mask (Two) (Dex/Int Base)", "Oak Mask (Two)"),
        ];
        for (name, shown) in names {
            assert_eq!(
                HintItem::Named(name).shown_name().as_deref(),
                Some(shown),
                "{name}"
            );
        }
        // A unique is named by the game, never by its author.
        assert_eq!(
            HintItem::Unique("Ring (Int Base)").shown_name().as_deref(),
            Some("Ring (Int Base)")
        );
    }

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
    fn an_author_or_a_name_that_shows_nothing_is_none() {
        for author in [
            json!(""),
            json!(" \u{202e} \u{2069}"),
            json!("\u{200b}"),
            json!("\u{200f}\u{ad}\u{2800}"),
            json!(null),
        ] {
            let build = build(json!({ "author": author }));

            assert_eq!(build.shown_author(), None, "{author}");
        }
        let mut build = build(json!({}));
        build.name = "\u{202e} ".to_owned();
        assert_eq!(build.shown_name(), None);
    }
}
