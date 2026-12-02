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

    /// Whether the hint names an item, as the page shows it: a unique or a text whose name shows
    /// something. One whose name shows nothing (`<b>{}`, a space of zero width) names none, as a
    /// hint without either (`specs.md`, Inventory), and crosses the bridge as `unnamed`.
    #[must_use]
    pub fn names_an_item(self) -> bool {
        self.shown_name().is_some()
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
mod corpus;
#[cfg(test)]
mod tests;
