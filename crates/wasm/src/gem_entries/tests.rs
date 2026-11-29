use pathweaver_build_file::MAX_ID_BYTES;
use serde_json::json;

use crate::read::read_file;

/// The gem entries of the build of a text, as the page reads them.
fn gem_entries_of(build: &serde_json::Value) -> serde_json::Value {
    let kept_build = read_file(build.to_string().as_bytes()).unwrap();
    serde_json::to_value(&kept_build.shown_build().gem_entries).unwrap()
}

#[test]
fn each_skill_crosses_followed_by_its_supports_with_its_own_levels() {
    let build = json!({
        "name": "Gems",
        "skills": [
            {
                "id": "Metadata/Items/Gem/SkillGemRollingSlam",
                "level_interval": [1, 21],
                "support_skills": [
                    "Metadata/Items/Gems/SupportGemBrink",
                    { "id": "Metadata/Items/Gems/SupportGemClarity", "level_interval": [60, 80] }
                ]
            },
            "Metadata/Items/Gem/SkillGemBoneshatter"
        ]
    });

    // A support crosses with its own levels, not those it shares with its skill: Clarity
    // applies at no level on Rolling Slam, a warning of its own.
    assert_eq!(
        gem_entries_of(&build),
        json!([
            { "id": "Metadata/Items/Gem/SkillGemRollingSlam", "supportedSkillId": null, "ownLevels": { "first": 1, "last": 21 } },
            {
                "id": "Metadata/Items/Gems/SupportGemBrink",
                "supportedSkillId": "Metadata/Items/Gem/SkillGemRollingSlam",
                "ownLevels": { "first": 1, "last": 100 }
            },
            {
                "id": "Metadata/Items/Gems/SupportGemClarity",
                "supportedSkillId": "Metadata/Items/Gem/SkillGemRollingSlam",
                "ownLevels": { "first": 60, "last": 80 }
            },
            { "id": "Metadata/Items/Gem/SkillGemBoneshatter", "supportedSkillId": null, "ownLevels": { "first": 1, "last": 100 } }
        ])
    );
}

#[test]
fn a_gem_of_an_invalid_interval_crosses_without_levels() {
    let build = json!({
        "name": "Gems",
        "skills": [{ "id": "s", "level_interval": [50, 10], "support_skills": [{ "id": "u", "level_interval": 130 }] }]
    });

    assert_eq!(
        gem_entries_of(&build),
        json!([
            { "id": "s", "supportedSkillId": null, "ownLevels": null },
            { "id": "u", "supportedSkillId": "s", "ownLevels": null }
        ])
    );
}

#[test]
fn a_gem_ignored_never_crosses_and_a_skill_ignored_takes_its_supports_with_it() {
    let id_too_long = format!("SkillGem{}", "A".repeat(MAX_ID_BYTES));
    let build = json!({
        "name": "Gems",
        "skills": [
            { "id": id_too_long, "support_skills": ["u"] },
            { "id": "s", "support_skills": [id_too_long, "v"] }
        ]
    });

    assert_eq!(
        gem_entries_of(&build),
        json!([
            { "id": "s", "supportedSkillId": null, "ownLevels": { "first": 1, "last": 100 } },
            { "id": "v", "supportedSkillId": "s", "ownLevels": { "first": 1, "last": 100 } }
        ])
    );
}
