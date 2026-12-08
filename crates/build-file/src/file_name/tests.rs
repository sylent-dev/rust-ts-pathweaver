use serde_json::json;

use crate::Build;

/// The name of the file a build of this name downloads as.
fn file_name_of(name: &str) -> String {
    let text = json!({ "name": name }).to_string();
    Build::read(&text).unwrap().file_name("Untitled build")
}

#[test]
fn a_build_downloads_under_its_name() {
    assert_eq!(
        file_name_of("Ice Shot - Campaign"),
        "Ice Shot - Campaign.build"
    );
    // Dots, emoji and letters of every script are kept.
    assert_eq!(
        file_name_of("召唤奥黛丽黑本 Lv.98 ❄️"),
        "召唤奥黛丽黑本 Lv.98 ❄️.build"
    );
}

#[test]
fn each_character_windows_refuses_becomes_a_space() {
    assert_eq!(
        file_name_of("Gemling Legionnaire — Untether Physical/Bleed Mana — 123 Passives"),
        "Gemling Legionnaire — Untether Physical Bleed Mana — 123 Passives.build"
    );
    assert_eq!(
        file_name_of(r#"a<b>c:d"e/f\g|h?i*j"#),
        "a b c d e f g h i j.build"
    );
    // The control characters: a tab, a line break, DEL and the first of all.
    assert_eq!(file_name_of("a\tb\nc\u{7f}d\u{1}e"), "a b c d e.build");
}

#[test]
fn the_spaces_that_follow_one_another_become_one() {
    assert_eq!(file_name_of("Build:  Leveling"), "Build Leveling.build");
    assert_eq!(file_name_of("a / b"), "a b.build");
}

#[test]
fn the_spaces_at_the_start_and_the_spaces_and_dots_at_the_end_are_taken_off() {
    assert_eq!(file_name_of("?Build"), "Build.build");
    assert_eq!(file_name_of("Build..."), "Build.build");
    assert_eq!(file_name_of("Build. ?"), "Build.build");
}

#[test]
fn a_long_name_is_cut_to_its_first_100_characters() {
    let name = format!("{}{}", "a".repeat(99), "bcd");
    assert_eq!(file_name_of(&name), format!("{}b.build", "a".repeat(99)));
    // An emoji of several characters is cut between them, as a name of 100 is.
    let name = format!("{}❄️", "a".repeat(99));
    assert_eq!(file_name_of(&name), format!("{}❄.build", "a".repeat(99)));
}

#[test]
fn a_long_name_is_cut_to_200_bytes_before_100_characters() {
    // Three bytes each: 66 characters make 198 bytes, the 67th would make 201.
    let name = "黑".repeat(80);
    assert_eq!(file_name_of(&name), format!("{}.build", "黑".repeat(66)));
}

#[test]
fn a_name_cut_before_a_space_or_a_dot_ends_without_it() {
    let name = format!("{} . b", "a".repeat(98));
    assert_eq!(file_name_of(&name), format!("{}.build", "a".repeat(98)));
}

#[test]
fn a_name_that_leaves_nothing_downloads_under_the_untitled_name() {
    for name in ["", "   ", "\u{200b}", "???", "...", "/ ."] {
        assert_eq!(file_name_of(name), "Untitled build.build", "{name:?}");
    }
}

#[test]
fn the_characters_that_move_the_text_are_left_out_of_the_name() {
    assert_eq!(file_name_of("\u{202e}Build\u{202c}"), "Build.build");
}
