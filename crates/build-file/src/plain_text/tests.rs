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
