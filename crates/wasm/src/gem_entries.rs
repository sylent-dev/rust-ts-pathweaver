//! The gems of a build as the page looks them up in the game data (`specs.md`, Unknown and
//! invalid entries): the core has no game data, so the page tells which ids are unknown.

use pathweaver_build_file::Build;
use serde::Serialize;
use tsify::Tsify;

use crate::levels::FirstAndLastLevels;

/// An entry of a skill or of a support Pathweaver reads, by its ids.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Tsify)]
#[serde(rename_all = "camelCase")]
pub struct GemEntry {
    /// The id of its gem, such as `Metadata/Items/Gems/SkillGemBoneshatter`.
    pub id: String,
    /// The id of the skill it supports; none for a skill.
    pub supported_skill_id: Option<String>,
    /// The levels its own `level_interval` gives, before those of its skill for a support;
    /// none when its interval is invalid.
    pub own_levels: Option<FirstAndLastLevels>,
}

impl GemEntry {
    /// The gem entries of a build Pathweaver reads, in the order of the file, each skill
    /// followed by its supports: through the doors of the entries read, so that an id ignored
    /// never reaches the page whole, nor is looked up.
    pub(crate) fn list_of(build: &Build) -> Vec<Self> {
        let mut gem_entries = Vec::new();
        for skill in build.skills_read() {
            gem_entries.push(Self {
                id: skill.id().to_owned(),
                supported_skill_id: None,
                own_levels: skill.levels().map(Into::into),
            });
            gem_entries.extend(skill.supports_read().map(|support| Self {
                id: support.id().to_owned(),
                supported_skill_id: Some(skill.id().to_owned()),
                own_levels: support.levels().map(Into::into),
            }));
        }
        gem_entries
    }
}

#[cfg(test)]
mod tests;
