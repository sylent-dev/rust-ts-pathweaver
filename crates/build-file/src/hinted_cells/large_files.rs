//! The time the cells and « Upcoming » of one level take on files as large as the reading
//! allows (`MAX_ENTRIES`), where the review of 6d measured « Upcoming » as long as the markers of
//! the whole build. Run it with `cargo test --release -p pathweaver-build-file
//! hinted_cells::large_files -- --ignored --nocapture --test-threads=1`.

use std::fmt::Write;
use std::time::{Duration, Instant};

use super::*;
use crate::{HIGHEST_LEVEL, LOWEST_LEVEL, MAX_ENTRIES};

/// The slots the hints of a case go in, in turn.
const SLOTS: [&str; 4] = ["Weapon1", "Helm1", "Ring1", "Charm1"];

/// The case of long notes of `changes/large_files.rs` (one passive with a note of 475 bytes on
/// each of its entries, then alone at each level), with one hint: each turn of the build compares
/// the notes whole.
fn long_notes_and_one_hint() -> String {
    let entry_count_with_notes = MAX_ENTRIES - 101;
    let passives = (0..MAX_ENTRIES - 1).map(|number| {
        if number < entry_count_with_notes {
            let note = format!("{}{number:05}", "n".repeat(470));
            format!(r#"{{"id":"p","additional_text":"{note}"}}"#)
        } else {
            let level = number - entry_count_with_notes + 1;
            format!(r#"{{"id":"p","level_interval":[{level},{level}]}}"#)
        }
    });
    let passives = passives.collect::<Vec<_>>().join(",");
    let hint =
        r#"{"inventory_id":"Ring1","additional_text":"Ruby Ring","level_interval":[50,100]}"#;
    format!(r#"{{"name":"Large","passives":[{passives}],"inventory_slots":[{hint}]}}"#)
}

/// 2,000 hints, each its own item, starting at each level in turn, on four slots.
fn many_hints() -> String {
    let hints = (0..MAX_ENTRIES).map(|number| {
        let slot = SLOTS[number % SLOTS.len()];
        let first_level = number % 100 + 1;
        format!(
            r#"{{"inventory_id":"{slot}","slot_x":{column},"additional_text":"Item {number}","level_interval":[{first_level},100]}}"#,
            column = number % 3
        )
    });
    let hints = hints.collect::<Vec<_>>().join(",");
    format!(r#"{{"name":"Large","inventory_slots":[{hints}]}}"#)
}

/// 2,000 hints on one cell, each its own item of a long name (400 bytes) in markup, the costliest
/// name to read, starting at each level in turn: the order of the cell reads the name of each,
/// once a hint.
fn many_long_names_on_one_cell() -> String {
    let hints = (0..MAX_ENTRIES).map(|number| {
        let name = format!("<b>{{{}}}", long_name(number));
        let first_level = number % 100 + 1;
        format!(
            r#"{{"inventory_id":"Ring1","additional_text":"{name}","level_interval":[{first_level},100]}}"#
        )
    });
    let hints = hints.collect::<Vec<_>>().join(",");
    format!(r#"{{"name":"Large","inventory_slots":[{hints}]}}"#)
}

/// The name of a long item of the cases, as the game data name it (400 bytes).
fn long_name(number: usize) -> String {
    format!("{}{number:05}", "n".repeat(395))
}

/// 2,000 charms of `Trinket1` in its cells 2 to 4, each its own item of a long name in markup,
/// that the game data know as a charm, starting at each level in turn: the costliest path of a
/// cell, which reads the name of each to know it a charm before the order reads it again.
fn many_long_charms_of_trinket1() -> (String, CharmNames) {
    let hints = (0..MAX_ENTRIES).map(|number| {
        let name = format!("<b>{{{}}}", long_name(number));
        let first_level = number % 100 + 1;
        format!(
            r#"{{"inventory_id":"Trinket1","slot_x":{column},"additional_text":"{name}","level_interval":[{first_level},100]}}"#,
            column = number % 3 + 2
        )
    });
    let hints = hints.collect::<Vec<_>>().join(",");
    let charms = CharmNames {
        bases: (0..MAX_ENTRIES).map(long_name).collect(),
        uniques: BTreeSet::new(),
    };
    (
        format!(r#"{{"name":"Large","inventory_slots":[{hints}]}}"#),
        charms,
    )
}

/// The slowest level of `read` on a build, and its time.
fn slowest_level(build: &Build, read: impl Fn(&Build, u32) -> usize) -> (u32, Duration) {
    let mut slowest = (LOWEST_LEVEL, Duration::ZERO);
    for level in LOWEST_LEVEL..=HIGHEST_LEVEL {
        let start = Instant::now();
        std::hint::black_box(read(build, level));
        let elapsed = start.elapsed();
        if elapsed > slowest.1 {
            slowest = (level, elapsed);
        }
    }
    slowest
}

/// Measured on 2026-12-02 in release, natively, at the slowest level: the cells and « Upcoming »
/// in 0.006 ms and 0.003 ms for the long notes and a hint, 0.71 ms and 0.62 ms for 2,000 hints,
/// 3.8 ms and 0.86 ms for 2,000 long names in markup on one cell, whose order reads each name
/// once. Read from the changes, « Upcoming » took 12.3 ms and 12.1 ms on the first two shapes
/// (the review of 6d), and the cells 0.27 ms for the long notes. Measured on 2026-12-05, 2,000
/// long charms of `Trinket1` the game data know, each name read to know it a charm then for the
/// order: 4.6 to 9.9 ms and 3.4 to 5.5 ms from one run to the next (the review of 6h).
#[test]
#[ignore = "a measure, to run in release"]
fn the_cells_and_the_upcoming_hints_of_a_level_are_read_in_a_few_milliseconds() {
    let no_charms = CharmNames::default();
    let (long_charms, charms_of_the_game) = many_long_charms_of_trinket1();
    let long_charms_build = Build::read(&long_charms).unwrap();
    let cells = long_charms_build.hinted_cells_at(HIGHEST_LEVEL, &charms_of_the_game);
    let slots: BTreeSet<&str> = cells.iter().map(|cell| cell.cell.slot).collect();
    assert_eq!(
        slots,
        BTreeSet::from(["Charm1"]),
        "each charm of Trinket1 goes among the charms"
    );
    let mut measured_lines = String::new();
    for (name, text, charms) in [
        (
            "long notes and a hint",
            long_notes_and_one_hint(),
            &no_charms,
        ),
        ("2,000 hints", many_hints(), &no_charms),
        (
            "2,000 long names on one cell",
            many_long_names_on_one_cell(),
            &no_charms,
        ),
        (
            "2,000 long charms of Trinket1",
            long_charms,
            &charms_of_the_game,
        ),
    ] {
        let build = Build::read(&text).unwrap();
        let cells = slowest_level(&build, |build, level| {
            build.hinted_cells_at(level, charms).len()
        });
        let upcoming = slowest_level(&build, |build, level| {
            build.upcoming_hints_after(level, charms).len()
        });
        writeln!(
            measured_lines,
            "{name}: the cells {cells:?}, « Upcoming » {upcoming:?} (level, time)"
        )
        .unwrap();
        assert!(cells.1 < Duration::from_millis(20), "{measured_lines}");
        assert!(upcoming.1 < Duration::from_millis(20), "{measured_lines}");
    }
    println!("{measured_lines}");
}
