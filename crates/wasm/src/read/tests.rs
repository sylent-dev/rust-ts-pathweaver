use super::*;
use crate::hints::{HintedItem, SlotHint};
use crate::levels::{FirstAndLastLevels, LevelChangeCount};
use crate::markup::{MarkupColour, MarkupColourName, MarkupPiece, MarkupSize, MarkupStyle};

/// What the page shows of the build of a file, or why it is refused.
fn shown_or_refused(bytes: &[u8]) -> Result<ShownBuild, RefusedFile> {
    read_file(bytes).map(|build| build.shown_build().clone())
}

/// What the page shows of the build of a text that is one.
fn shown_build_of(text: &str) -> ShownBuild {
    let Ok(build) = shown_or_refused(text.as_bytes()) else {
        panic!("the text is a build");
    };
    build
}

/// The gem entry of a skill of these levels, the last included.
fn skill_gem_entry(id: &str, (first, last): (u32, u32)) -> GemEntry {
    GemEntry {
        id: id.to_owned(),
        supported_skill_id: None,
        own_levels: Some(FirstAndLastLevels { first, last }),
    }
}

/// The gem entry of a support on this skill, of these levels of its own, the last included.
fn support_gem_entry(id: &str, supported_skill_id: &str, levels: (u32, u32)) -> GemEntry {
    GemEntry {
        supported_skill_id: Some(supported_skill_id.to_owned()),
        ..skill_gem_entry(id, levels)
    }
}

/// A text that goes on no further than its pieces.
fn whole(pieces: Vec<MarkupPiece>) -> MarkupText {
    MarkupText {
        pieces,
        is_cut: false,
    }
}

#[test]
fn a_build_gives_its_key_and_what_the_page_shows_of_it() {
    let text = include_str!("../../../build-file/tests/builds/every-field.build");
    let description = "A build written for the tests: every field of version 1 of the format, in both of its forms.";

    assert_eq!(
        shown_or_refused(text.as_bytes()),
        Ok(ShownBuild {
            content_key: Build::read(text).unwrap().content_key(),
            name: Some("Every Field".to_owned()),
            author: Some("Pathweaver".to_owned()),
            ascendancy: Some("Warrior1".to_owned()),
            description: Some(whole(vec![MarkupPiece::Text {
                text: description.to_owned(),
                style: MarkupStyle::default(),
            }])),
            guide: Some(BuildGuide::Link {
                address: "https://example.com/guides/every-field".to_owned(),
            }),
            file_size_in_bytes: text.len(),
            levels: BuildLevels {
                lowest: 1,
                highest: 100,
                markers: vec![30, 51, 60],
                // A support comes at 30, passives are taken at 40, given back at
                // 51, and a ring comes at 60.
                change_counts: [30, 40, 51, 60]
                    .map(|level| LevelChangeCount {
                        level,
                        change_count: 1,
                    })
                    .to_vec(),
                is_snapshot: false,
            },
            totals: BuildTotals {
                passives: 3,
                skills: 2,
                supports: 2,
                hints: 2,
            },
            gem_entries: vec![
                skill_gem_entry("Metadata/Items/Gems/SkillGemBoneshatter", (1, 100)),
                skill_gem_entry("Metadata/Items/Gems/SkillGemEarthquake", (1, 100)),
                support_gem_entry(
                    "Metadata/Items/Gems/SupportGemFastForward",
                    "Metadata/Items/Gems/SkillGemEarthquake",
                    (1, 100),
                ),
                support_gem_entry(
                    "Metadata/Items/Gems/SupportGemAftershock",
                    "Metadata/Items/Gems/SkillGemEarthquake",
                    (30, 100),
                ),
            ],
            hint_entries: vec![
                HintEntry {
                    hint: SlotHint {
                        slot: "Weapon1".to_owned(),
                        item: HintedItem::Named {
                            name: "Any two-handed mace".to_owned(),
                        },
                    },
                    is_slot_known: true,
                    own_levels: Some(FirstAndLastLevels {
                        first: 1,
                        last: 100
                    }),
                },
                HintEntry {
                    hint: SlotHint {
                        slot: "Ring1".to_owned(),
                        item: HintedItem::Unique {
                            name: "Blackflame".to_owned(),
                        },
                    },
                    is_slot_known: true,
                    own_levels: Some(FirstAndLastLevels {
                        first: 60,
                        last: 100
                    }),
                },
            ],
            warnings: BuildWarnings {
                invalid_intervals: vec![],
                supports_outside_their_skill: vec![],
                crowded_levels: vec![],
                ignored_entries: vec![],
            },
        })
    );
}

#[test]
fn a_description_crosses_with_its_styles_and_its_links_and_gives_the_guide() {
    let text = r#"{ "name": "Amazon", "link": "",
        "description": "<b>{<rgb(134, 189, 163)>{Guide}}:\r\nhttps://maxroll.gg/a." }"#;

    let build = shown_build_of(text);
    let green = MarkupStyle {
        is_bold: true,
        colour: Some(MarkupColour::Rgb {
            red: 134,
            green: 189,
            blue: 163,
        }),
        ..MarkupStyle::default()
    };
    let plain = MarkupStyle::default();
    assert_eq!(
        build.description,
        Some(whole(vec![
            MarkupPiece::Text {
                text: "Guide".to_owned(),
                style: green,
            },
            MarkupPiece::Text {
                text: ":".to_owned(),
                style: plain,
            },
            MarkupPiece::LineBreak,
            MarkupPiece::Link {
                address: "https://maxroll.gg/a".to_owned(),
                style: plain,
            },
            MarkupPiece::Text {
                text: ".".to_owned(),
                style: plain,
            },
        ]))
    );
    assert_eq!(
        build.guide,
        Some(BuildGuide::FromDescription {
            address: "https://maxroll.gg/a".to_owned(),
        })
    );
}

#[test]
fn a_description_cut_by_the_core_crosses_cut() {
    let text = format!(
        r#"{{ "name": "Steps", "description": "{}" }}"#,
        "x\\n".repeat(501)
    );

    let build = shown_build_of(&text);
    let step = [
        MarkupPiece::Text {
            text: "x".to_owned(),
            style: MarkupStyle::default(),
        },
        MarkupPiece::LineBreak,
    ];
    let Some(description) = build.description else {
        panic!("a description");
    };
    assert!(description.is_cut);
    assert!(
        description.pieces == step.iter().cycle().take(1_000).cloned().collect::<Vec<_>>(),
        "x and a line break, 500 times"
    );
}

#[test]
fn each_style_and_colour_crosses_as_the_core_read_it() {
    let text = r#"{ "name": "Styles", "description":
        "<i>{<u>{<s>{a}<m>{b}<l>{c}}}<gold>{d}<gray>{e}<unique>{f}" }"#;

    let build = shown_build_of(text);
    let italic_underlined = |size| MarkupStyle {
        is_italic: true,
        is_underlined: true,
        size: Some(size),
        ..MarkupStyle::default()
    };
    let named = |name| MarkupStyle {
        colour: Some(MarkupColour::Named { name }),
        ..MarkupStyle::default()
    };
    let piece = |text: &str, style| MarkupPiece::Text {
        text: text.to_owned(),
        style,
    };
    assert_eq!(
        build.description,
        Some(whole(vec![
            piece("a", italic_underlined(MarkupSize::Small)),
            piece("b", italic_underlined(MarkupSize::Medium)),
            piece("c", italic_underlined(MarkupSize::Large)),
            piece("d", named(MarkupColourName::Gold)),
            piece("e", named(MarkupColourName::Grey)),
            piece("f", named(MarkupColourName::Unique)),
        ]))
    );
    assert_eq!(build.guide, None);
}

#[test]
fn each_named_colour_crosses_under_the_name_of_its_tag() {
    let names = [
        "white", "grey", "black", "red", "orange", "yellow", "green", "blue", "indigo", "violet",
        "bronze", "silver", "gold", "unique",
    ];
    for (written, name) in names
        .map(|name| (name, name))
        .into_iter()
        .chain([("gray", "grey")])
    {
        let text = format!(r#"{{ "name": "Colours", "description": "<{written}>{{x}}" }}"#);
        let build = shown_build_of(&text);
        let Some([MarkupPiece::Text { style, .. }]) = build
            .description
            .as_ref()
            .map(|description| description.pieces.as_slice())
        else {
            panic!("one text: {:?}", build.description);
        };
        assert_eq!(
            serde_json::to_value(style.colour).unwrap(),
            serde_json::json!({ "kind": "named", "name": name }),
            "{written}"
        );
    }
}

#[test]
fn each_guide_crosses_as_the_core_read_it() {
    let guide_of = |link: &str, description: &str| {
        let text =
            format!(r#"{{ "name": "Guide", "link": "{link}", "description": "{description}" }}"#);
        let build = shown_build_of(&text);
        serde_json::to_value(build.guide).unwrap()
    };
    assert_eq!(
        guide_of("https://a.com", ""),
        serde_json::json!({ "kind": "link", "address": "https://a.com" })
    );
    assert_eq!(
        guide_of("mobalytics.gg/a", ""),
        serde_json::json!({ "kind": "text", "text": "mobalytics.gg/a" })
    );
    assert_eq!(
        guide_of("", "See https://b.com"),
        serde_json::json!({ "kind": "fromDescription", "address": "https://b.com" })
    );
    assert_eq!(guide_of("", "none"), serde_json::Value::Null);
}

#[test]
fn the_name_the_author_and_a_link_of_text_cross_without_what_moves_the_text_around_them() {
    let text = r#"{ "name": "\u202bIce Shot\u2069", "author": "\u202e ",
        "link": "my \u2066guide" }"#;

    let build = shown_build_of(text);
    assert_eq!(
        (build.name.as_deref(), build.author, build.guide),
        (
            Some("Ice Shot"),
            None,
            Some(BuildGuide::Text {
                text: "my guide".to_owned()
            })
        )
    );
}

#[test]
fn a_build_gives_the_levels_it_covers_its_markers_and_the_count_of_their_changes() {
    let guide_of_the_maps = r#"{ "name": "Maps", "skills": [
        { "id": "Spark", "level_interval": [65, 89] },
        { "id": "Comet", "level_interval": [90, 100] }
    ], "passives": [{ "id": "melee17", "level_interval": [70, 100] }] }"#;

    let build = shown_build_of(guide_of_the_maps);
    assert_eq!(
        build.levels,
        BuildLevels {
            lowest: 65,
            highest: 100,
            markers: vec![90],
            change_counts: vec![
                LevelChangeCount {
                    level: 70,
                    change_count: 1,
                },
                LevelChangeCount {
                    level: 90,
                    change_count: 2,
                },
            ],
            is_snapshot: false,
        }
    );
}

#[test]
fn a_snapshot_crosses_the_bridge_as_a_snapshot() {
    let snapshot = r#"{ "name": "Ninja", "skills": [{ "id": "Spark" }] }"#;

    let build = shown_build_of(snapshot);
    assert_eq!(
        build.levels,
        BuildLevels {
            lowest: 1,
            highest: 100,
            markers: vec![],
            change_counts: vec![],
            is_snapshot: true,
        }
    );
}

#[test]
fn each_error_of_the_core_crosses_with_its_values() {
    let limit = pathweaver_build_file::MAX_BYTES;
    let too_large = " ".repeat(usize::try_from(limit + 1).unwrap());
    let file_past_the_entry_limit =
        serde_json::json!({ "name": "Crowded", "passives": vec!["p"; 2001] }).to_string();
    let cases: [(&[u8], RefusedFile); 7] = [
        (
            too_large.as_bytes(),
            RefusedFile::TooLarge {
                bytes: limit + 1,
                limit,
            },
        ),
        (b"\x89PNG", RefusedFile::NotText),
        (
            file_past_the_entry_limit.as_bytes(),
            RefusedFile::TooManyEntries {
                entry_count: 2001,
                limit: 2000,
            },
        ),
        (
            b"{ oops",
            RefusedFile::NotJson {
                line: 1,
                excerpt: "{ oops".to_owned(),
            },
        ),
        (b"[]", RefusedFile::NotABuild),
        (
            br#"{ "name": 3 }"#,
            RefusedFile::WrongValue {
                field: "name".to_owned(),
            },
        ),
        (
            br#"{ "name": "Bad", "passives": [{}] }"#,
            RefusedFile::MissingField {
                field: "passives[0].id".to_owned(),
            },
        ),
    ];

    for (bytes, error) in cases {
        assert_eq!(shown_or_refused(bytes), Err(error));
    }
}

#[test]
fn a_size_is_refused_by_the_rule_of_the_core_with_its_limit() {
    let limit = pathweaver_build_file::MAX_BYTES;
    let larger = limit + 1;

    assert_eq!(refused_by_size(limit), None);
    assert_eq!(
        refused_by_size(larger),
        Some(RefusedFile::TooLarge {
            bytes: larger,
            limit
        })
    );
}

#[test]
fn a_build_downloads_as_the_bytes_of_its_file_under_its_name() {
    // A byte order mark, fields in an order of their own, one the format doesn't name, an
    // indentation of tabs: what the core would write otherwise.
    let bytes = "\u{feff}{\n\t\"x_tool\": 1,\n\t\"link\": \"https://example.com\",\n\t\"name\": \"Ice Shot: Campaign\"\n}"
        .as_bytes();
    let Ok(build) = read_file(bytes) else {
        panic!("the bytes are a build");
    };

    assert_eq!(build.downloaded_file_bytes(), bytes);
    assert_eq!(build.shown_build().file_size_in_bytes, bytes.len());
    assert_eq!(
        build.downloaded_file_name("Untitled build"),
        "Ice Shot Campaign.build"
    );
}

#[test]
fn a_build_without_a_name_downloads_under_the_words_of_the_page() {
    let Ok(build) = read_file(br#"{ "name": " " }"#) else {
        panic!("the bytes are a build");
    };

    assert_eq!(
        build.downloaded_file_name("Build sans nom"),
        "Build sans nom.build"
    );
}
