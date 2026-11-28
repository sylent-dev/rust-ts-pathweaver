//! The time the levels of a file as large as the reading allows take (`MAX_BYTES`): a file of
//! a stranger may be made to cost, and the core runs on the main thread of the page. Run it
//! with `cargo test --release -p pathweaver-build-file large_files -- --ignored --nocapture
//! --test-threads=1`, one measure at a time: side by side, each slows the other.

use std::fmt::Write;
use std::time::{Duration, Instant};

use crate::{Build, HIGHEST_LEVEL, LOWEST_LEVEL, MAX_BYTES};

/// A build of as many entries as fit in a file between `opening` and `closing`, each written by
/// `entry` from its number.
fn build_of(opening: &str, closing: &str, entry: impl Fn(usize) -> String) -> (Build, usize) {
    let mut text = opening.to_owned();
    let mut entries = 0;
    loop {
        let next = entry(entries);
        if text.len() + next.len() + closing.len() + 1 > usize::try_from(MAX_BYTES).unwrap() {
            break;
        }
        if entries > 0 {
            text.push(',');
        }
        text.push_str(&next);
        entries += 1;
    }
    text.push_str(closing);
    (Build::read(&text).unwrap(), entries)
}

/// A build of as many entries of one of its lists as fit in a file.
fn list_of(part: &str, entry: impl Fn(usize) -> String) -> (Build, usize) {
    build_of(&format!(r#"{{"name":"Large","{part}":["#), "]}", entry)
}

/// The cases of many entries, each written from its number: the first four give each entry a
/// thing of its own, the next four one thing with a note of its own on each entry, the ninth one
/// support whose note changes at every level beside those its other entries carry at all, the
/// tenth a snapshot whose skill stops and starts again the same at every level.
fn cases_of_many_entries() -> [(Build, usize); 10] {
    let level = |number: usize| number % 100 + 1;
    [
        list_of("passives", |number| format!(r#""p{number}""#)),
        list_of("passives", |number| {
            format!(
                r#"{{"id":"p{number}","level_interval":[{},100]}}"#,
                level(number)
            )
        }),
        list_of("skills", |number| {
            format!(
                r#"{{"id":"s{number}","level_interval":[{},100],"additional_text":"n{number}","support_skills":["u{number}"]}}"#,
                level(number)
            )
        }),
        list_of("inventory_slots", |number| {
            let (slot, first) = (number % 100, number % 99 + 1);
            format!(
                r#"{{"inventory_id":"Slot{slot}","level_interval":[{first},{}],"additional_text":"Item {number}\nIts text"}}"#,
                first + 1
            )
        }),
        list_of("passives", |number| {
            format!(
                r#"{{"id":"p","level_interval":[{},100],"additional_text":"n{number}"}}"#,
                level(number)
            )
        }),
        list_of("skills", |number| {
            format!(
                r#"{{"id":"s","level_interval":[{},100],"additional_text":"n{number}"}}"#,
                level(number)
            )
        }),
        list_of("skills", |number| {
            format!(
                r#"{{"id":"s","support_skills":[{{"id":"u","level_interval":[{},100],"additional_text":"n{number}"}}]}}"#,
                level(number)
            )
        }),
        list_of("inventory_slots", |number| {
            format!(
                r#"{{"inventory_id":"Belt1","unique_name":"Item","level_interval":[{},100],"additional_text":"n{number}"}}"#,
                level(number)
            )
        }),
        build_of(
            r#"{"name":"Large","skills":[{"id":"s","support_skills":["#,
            "]}]}",
            |number| match number {
                0..100 => format!(
                    r#"{{"id":"u","level_interval":[{0},{0}],"additional_text":"x{0}"}}"#,
                    number + 1
                ),
                _ => format!(r#"{{"id":"u","additional_text":"n{number}"}}"#),
            },
        ),
        list_of("skills", |number| {
            format!(
                r#"{{"id":"s","level_interval":[{0},{0}],"additional_text":"n"}}"#,
                level(number)
            )
        }),
    ]
}

/// The cases where something turns at every level beside a long list, each a snapshot but
/// the third: a skill written for each level beside as many passives held at every level as
/// fit; one passive written for each level and listed again by every other entry; passives
/// that each start and stop at every other level, 50 entries each; a skill with a note of its
/// own on each entry, read beside its support, written for each level.
fn cases_of_turns_at_every_level() -> [(Build, usize); 4] {
    let of_each_level = |id: &str| {
        let entries = (LOWEST_LEVEL..=HIGHEST_LEVEL)
            .map(|level| format!(r#"{{"id":"{id}","level_interval":[{level},{level}]}}"#));
        entries.collect::<Vec<String>>().join(",")
    };
    [
        build_of(
            &format!(
                r#"{{"name":"Large","skills":[{}],"passives":["#,
                of_each_level("s")
            ),
            "]}",
            |number| format!(r#""p{number}""#),
        ),
        build_of(
            &format!(r#"{{"name":"Large","passives":[{},"#, of_each_level("p")),
            "]}",
            |_| r#""p""#.to_owned(),
        ),
        list_of("passives", |number| {
            format!(
                r#"{{"id":"p{}","level_interval":[{1},{1}]}}"#,
                number / 50,
                number % 50 * 2 + 1
            )
        }),
        build_of(
            &format!(
                r#"{{"name":"Large","skills":[{{"id":"s","support_skills":[{}]}},"#,
                of_each_level("u")
            ),
            "]}",
            |number| format!(r#"{{"id":"s","additional_text":"n{number}"}}"#),
        ),
    ]
}

/// Every case, those of many entries first.
fn cases() -> Vec<(Build, usize)> {
    let cases = cases_of_many_entries().into_iter();
    cases.chain(cases_of_turns_at_every_level()).collect()
}

/// Measured on 2026-11-28 in release, natively, one test at a time (`--test-threads=1`), each
/// file of 1 MB, in the order of the cases, the markers and whether the build is a snapshot:
/// 3.0 ms, 34 ms, 35 ms, 32 ms, 0.14 s, 76 ms, 51 ms, 46 ms, 0.46 s and 5.3 ms for the cases of
/// many entries; 3.3 ms, 44 ms, 33 ms and 21 ms for those of turns at every level. A snapshot is
/// read twice, its markers then `is_snapshot`. The ninth case peaks at about 100 MB of memory,
/// its notes copied at every level.
///
/// Before the turns of a build (`turning.rs`), each level where an entry starts or has just
/// stopped read the whole build and compared it with the level before: 27 ms, 0.36 s, 0.57 s,
/// 16 ms, 0.16 s, 83 ms, 69 ms, 52 ms, 0.48 s and 21 ms; then 8.3 s, 1.05 s, 12 ms and 0.55 s.
/// The fourth case and the thirteenth, of many things that each turn at few levels, pay the
/// tables of the turns. Tried and left: reading both levels of a turn again took 0.75 s on the
/// ninth case, so a thing is kept as last read; the entries of every thing kept, 48 ms on the
/// first case, so only those of the things a level reads; a skill read again beside its support
/// that turns, 0.53 s on the last case, so it is kept as it was.
///
/// Before the sorted tables of `held_once`, 10,000 passives (90 KB) took 6.1 s, 20,000 took
/// 23 s, and a snapshot of 1 MB took 3.8 s while every level was read; with the notes of a
/// thing looked up in a list, the cases of one thing took 2.2 to 3.7 s.
#[test]
#[ignore = "a measure, to run in release"]
fn the_levels_of_a_file_of_the_largest_size_are_read_in_less_than_a_second() {
    let mut times = String::new();
    for (build, entries) in &cases() {
        // What the bridge reads of the levels of a file it opens.
        let start = Instant::now();
        let markers = build.markers();
        let is_snapshot = build.is_snapshot();
        let elapsed = start.elapsed();
        writeln!(
            times,
            "{entries} entries, {} markers, a snapshot {is_snapshot}: {elapsed:?}",
            markers.len()
        )
        .unwrap();
        assert!(elapsed < Duration::from_secs(1), "{times}");
    }
    println!("{times}");
}

/// Measured on 2026-11-28 in release, natively, in the order of the cases: 5.0 ms, 1.4 ms,
/// 1.6 ms, 1.5 ms, 0.7 ms, 0.7 ms, 1.2 ms, 0.6 ms, 1.3 ms, 0.7 ms, then 8.0 ms, 6.6 ms, 1.3 ms
/// and 0.9 ms; reading what the build holds at each of the 100 levels, which counting it over
/// them would take at least: 1.3 s, 140 ms, 140 ms, 16 ms, 83 ms, 83 ms, 70 ms, 52 ms, 0.27 s,
/// 12 ms, then 1.7 s, 0.52 s, 8.5 ms and 0.26 s. Since each entry is read as what it sets
/// (`Setting`) before its levels are looked at, the note of an entry that doesn't apply is
/// read too: the fourth case took 5 ms level by level before, the item of a hint its costly
/// part, and the totals of the cases of one thing 0.2 to 0.6 ms less.
#[test]
#[ignore = "a measure, to run in release"]
fn the_totals_of_a_file_of_the_largest_size_are_counted_in_a_few_milliseconds() {
    let mut times = String::new();
    for (build, entries) in &cases() {
        let start = Instant::now();
        let totals = build.held_totals();
        let elapsed = start.elapsed();
        let start = Instant::now();
        for level in LOWEST_LEVEL..=HIGHEST_LEVEL {
            std::hint::black_box(build.at_level(level));
        }
        let level_by_level = start.elapsed();
        writeln!(
            times,
            "{entries} entries, {totals:?}: {elapsed:?}, level by level {level_by_level:?}"
        )
        .unwrap();
        assert!(elapsed < Duration::from_millis(100), "{times}");
    }
    println!("{times}");
}
