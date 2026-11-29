//! The characters of a text that show nothing or move the text around them, as Unicode tells
//! them: a text of a stranger read without them, or found to show nothing.

/// Whether a character moves the text around it, the words before it or after the author's
/// text, which no style of the page contains: the embeddings, overrides and isolates of
/// Unicode, and the separators of paragraphs of its algorithm of direction (4g3, its second
/// review: U+202B before a link drew the text before it at its right, U+2069 closed the isolate
/// the page puts around the text). The strong marks U+200E, U+200F and U+061C stay: letters
/// drawn as nothing, they turn no Latin letter.
fn moves_the_text_around(character: char) -> bool {
    matches!(
        character,
        '\u{202a}'..='\u{202e}' | '\u{2066}'..='\u{2069}' | '\u{2029}' | '\u{85}' | '\u{1c}'..='\u{1e}'
    )
}

/// An author's text without the characters that move the text around it; borrowed when it holds
/// none, the most usual case (the corpus holds none).
pub(crate) fn without_characters_that_move_the_text(text: &str) -> std::borrow::Cow<'_, str> {
    if text.contains(moves_the_text_around) {
        text.chars()
            .filter(|character| !moves_the_text_around(*character))
            .collect::<String>()
            .into()
    } else {
        text.into()
    }
}

/// Whether a text of the file shows nothing: spaces, marks that move the text around them and
/// characters drawn as nothing only, or empty.
pub(crate) fn is_blank(text: &str) -> bool {
    text.chars().all(shows_nothing)
}

/// Whether a character shows nothing on its own: a space, a mark that moves the text around it
/// or a character drawn as nothing.
fn shows_nothing(character: char) -> bool {
    character.is_whitespace() || moves_the_text_around(character) || is_drawn_as_nothing(character)
}

/// Whether a character is drawn as nothing (4g4a, its reviews: an author of U+200B or U+17B5
/// alone showed « by  · Deadeye »): those Unicode says a program ignores when it can't show
/// them (`Default_Ignorable_Code_Point`, `DerivedCoreProperties.txt` of Unicode 18.0.0: the
/// joiners, the strong marks of direction, the fillers of Hangul, the vowels of Khmer without a
/// glyph, the selectors of variants, the tags…), and the blank of Braille, which it doesn't name
/// but games take for a name that looks empty.
fn is_drawn_as_nothing(character: char) -> bool {
    matches!(
        character,
        '\u{ad}'
            | '\u{34f}'
            | '\u{61c}'
            | '\u{115f}'..='\u{1160}'
            | '\u{17b4}'..='\u{17b5}'
            | '\u{180b}'..='\u{180f}'
            | '\u{200b}'..='\u{200f}'
            | '\u{202a}'..='\u{202e}'
            | '\u{2060}'..='\u{206f}'
            | '\u{2800}'
            | '\u{3164}'
            | '\u{fe00}'..='\u{fe0f}'
            | '\u{feff}'
            | '\u{ffa0}'
            | '\u{fff0}'..='\u{fff8}'
            | '\u{1bca0}'..='\u{1bca3}'
            | '\u{1d173}'..='\u{1d17a}'
            | '\u{e0000}'..='\u{e0fff}'
    )
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn the_characters_drawn_as_nothing_are_those_of_the_table_and_the_blank_of_braille() {
        // `Default_Ignorable_Code_Point` of Unicode 18.0.0, by ranges, then U+2800.
        let ranges = [
            ('\u{ad}', '\u{ad}'),
            ('\u{34f}', '\u{34f}'),
            ('\u{61c}', '\u{61c}'),
            ('\u{115f}', '\u{1160}'),
            ('\u{17b4}', '\u{17b5}'),
            ('\u{180b}', '\u{180f}'),
            ('\u{200b}', '\u{200f}'),
            ('\u{202a}', '\u{202e}'),
            ('\u{2060}', '\u{206f}'),
            ('\u{2800}', '\u{2800}'),
            ('\u{3164}', '\u{3164}'),
            ('\u{fe00}', '\u{fe0f}'),
            ('\u{feff}', '\u{feff}'),
            ('\u{ffa0}', '\u{ffa0}'),
            ('\u{fff0}', '\u{fff8}'),
            ('\u{1bca0}', '\u{1bca3}'),
            ('\u{1d173}', '\u{1d17a}'),
            ('\u{e0000}', '\u{e0fff}'),
        ];
        let neighbour = |character: char, step: i64| {
            char::from_u32(u32::try_from(i64::from(u32::from(character)) + step).unwrap()).unwrap()
        };
        let mut wrong = Vec::new();
        for (first, last) in ranges {
            for character in [first, last] {
                if !is_drawn_as_nothing(character) {
                    wrong.push(format!("U+{:04X} shows", u32::from(character)));
                }
            }
            for character in [neighbour(first, -1), neighbour(last, 1)] {
                if is_drawn_as_nothing(character) {
                    wrong.push(format!("U+{:04X} shows nothing", u32::from(character)));
                }
            }
        }
        assert_eq!(wrong, Vec::<String>::new());
    }
}
