//! The time and the memory the levels of a file as large as the reading allows take
//! (`MAX_BYTES`): a file of a stranger may be made to cost, and the core runs on the main thread
//! of the page. Run it with `cargo test --release -p pathweaver-build-file large_files --
//! --ignored --nocapture --test-threads=1`, one measure at a time: side by side, each slows the
//! other. The memory of a case is measured alone in its process, with its number from 1 in
//! `PATHWEAVER_CASE`: a process keeps the memory an earlier case gave back, and adds none.
//!
//! The measure is native. In the WebAssembly module of the page, the cases take about as long
//! (the ninth: 0.42 s natively, 0.48 s in the module), their ids short; but two long strings
//! are compared about 35 times slower there, and no case has a long id: a skill of an id of
//! 500 KB with 69,048 supports takes 4.7 s natively and 157 s in the module, each sorted table
//! comparing its id whole for each support (the review of 4g4c, 2026-11-28), until the length
//! of an id is bounded (`roadmap.md`, 4i).

use std::fmt::Write;
use std::time::{Duration, Instant};

use crate::{Build, ChangingLevels, HIGHEST_LEVEL, LOWEST_LEVEL, MAX_BYTES};

/// The file of a build and the number of its entries.
type File = (String, usize);

/// A file of as many entries as fit in it between `opening` and `closing`, each written by
/// `entry` from its number.
fn file_of(opening: &str, closing: &str, entry: impl Fn(usize) -> String) -> File {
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
    (text, entries)
}

/// A file of as many entries of one of the lists of a build as fit in it.
fn list_of(part: &str, entry: impl Fn(usize) -> String) -> File {
    file_of(&format!(r#"{{"name":"Large","{part}":["#), "]}", entry)
}

/// The cases of many entries, each written from its number: the first four give each entry a
/// thing of its own, the next four one thing with a note of its own on each entry, the ninth one
/// support whose note changes at every level beside those its other entries carry at all, the
/// tenth a snapshot whose skill stops and starts again the same at every level.
fn cases_of_many_entries() -> [File; 10] {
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
        file_of(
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
fn cases_of_turns_at_every_level() -> [File; 4] {
    let of_each_level = |id: &str| {
        let entries = (LOWEST_LEVEL..=HIGHEST_LEVEL)
            .map(|level| format!(r#"{{"id":"{id}","level_interval":[{level},{level}]}}"#));
        entries.collect::<Vec<String>>().join(",")
    };
    [
        file_of(
            &format!(
                r#"{{"name":"Large","skills":[{}],"passives":["#,
                of_each_level("s")
            ),
            "]}",
            |number| format!(r#""p{number}""#),
        ),
        file_of(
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
        file_of(
            &format!(
                r#"{{"name":"Large","skills":[{{"id":"s","support_skills":[{}]}},"#,
                of_each_level("u")
            ),
            "]}",
            |number| format!(r#"{{"id":"s","additional_text":"n{number}"}}"#),
        ),
    ]
}

/// The cases where a turn costs the most, each the cheapest way to write it: a support whose
/// notes, the same at every level, come in another order at each, a snapshot; as many supports
/// as fit on a skill that comes and goes, each turning with it; the same on a skill that
/// stays, read beside them; a skill written for each level with the same 1,487 supports, a
/// snapshot.
fn cases_of_costly_turns() -> [File; 4] {
    let scattered = |number: usize| number * 2_654_435_769 % 1_000_003;
    let supports = |opening: &str| {
        file_of(
            &format!(
                r#"{{"name":"Large","passives":["p"],"skills":[{opening}{{"id":"s","level_interval":[2,50],"support_skills":["#
            ),
            "]}]}",
            |number| format!(r#""{number:x}""#),
        )
    };
    let the_same_supports = (0..1487).map(|number| format!(r#""{number:x}""#));
    let the_same_supports = the_same_supports.collect::<Vec<String>>().join(",");
    [
        file_of(
            r#"{"name":"Large","skills":[{"id":"s","support_skills":["#,
            "]}]}",
            |number| match number {
                0..100 => format!(
                    r#"{{"id":"u","level_interval":[{0},{0}],"additional_text":"{1}"}}"#,
                    number + 1,
                    if number % 2 == 0 { "x" } else { "y" }
                ),
                100 => r#"{"id":"u","additional_text":"x"}"#.to_owned(),
                101 => r#"{"id":"u","additional_text":"y"}"#.to_owned(),
                _ => format!(r#"{{"id":"u","additional_text":"n{}"}}"#, scattered(number)),
            },
        ),
        supports(""),
        supports(r#""s","#),
        list_of("skills", |number| {
            format!(
                r#"{{"id":"s","level_interval":[{0},{0}],"support_skills":[{the_same_supports}]}}"#,
                number % 100 + 1
            )
        }),
    ]
}

/// The cases to measure, each with its number from 1, those of many entries first: all of
/// them, or the one whose number `PATHWEAVER_CASE` gives, alone in its process.
fn cases() -> Vec<(usize, File)> {
    let only = std::env::var("PATHWEAVER_CASE").ok();
    let only: Option<usize> = only.map(|number| number.parse().unwrap());
    let cases = cases_of_many_entries().into_iter();
    let cases = cases.chain(cases_of_turns_at_every_level());
    let numbered = (1..).zip(cases.chain(cases_of_costly_turns()));
    numbered
        .filter(|(number, _)| only.is_none_or(|only| only == *number))
        .collect()
}

/// A line of `/proc/self/status`, where Linux tells the memory of the process, in kilobytes;
/// none on a system that doesn't tell it.
fn memory_in_kilobytes(line: &str) -> Option<u64> {
    let status = std::fs::read_to_string("/proc/self/status").ok()?;
    let line = status.lines().find(|status| status.starts_with(line))?;
    line.split_whitespace().nth(1)?.parse().ok()
}

/// The memory the process holds now (`VmRSS`), from which the most it holds (`VmHWM`) is
/// counted again.
fn memory_held_in_kilobytes() -> Option<u64> {
    std::fs::write("/proc/self/clear_refs", "5").ok()?;
    memory_in_kilobytes("VmRSS")
}

/// Measured on 2026-11-28 in release, natively, each file of 1 MB, each case alone in its
/// process, in the order of the cases, the markers and whether the build is a snapshot in one
/// reading: 1.9 ms, 22 ms, 21 ms, 24 ms, 73 ms, 72 ms, 47 ms, 43 ms, 0.24 s and 2.0 ms for the
/// cases of many entries; 1.7 ms, 18 ms, 18 ms and 11 ms for those of turns at every level;
/// 0.33 s, 0.16 s, 0.17 s and 0.11 s for those of costly turns. The memory they add to what
/// the process holds, on Linux: 0.1 MB, 4.2 MB, 0.1 MB, 4.2 MB, 1.4 MB, 1.9 MB, 1.0 MB, 0.6 MB,
/// 3.7 MB and 0.1 MB; 0.2 MB, 7.3 MB, 1.0 MB and 2.9 MB; 3.6 MB, 90 MB, 96 MB and 11 MB, a list
/// of entries kept for each support that turns.
///
/// While the markers were read, then whether the build is a snapshot, a snapshot was read
/// twice and the tables of the turns built twice for any build: 0.64 s for the fifteenth case,
/// 0.26 s for the sixteenth. While the notes of a thing were sorted each time two levels
/// compared them, the fifteenth case took 1.01 s and the ninth 0.42 s; kept sorted in each
/// thing held rather than behind its one pointer, they added 37 MB and 52 MB to the sixteenth
/// and the seventeenth. While the markers were read from the changes of every level gathered,
/// the sixth to the ninth cases added 23 MB, 15 MB, 14 MB and 45 MB, their notes copied at
/// every level, in the same time.
///
/// Before the turns of a build (`turning.rs`), each level where an entry starts or has just
/// stopped read the whole build and compared it with the level before, a snapshot read twice:
/// 27 ms, 0.36 s, 0.57 s, 16 ms, 0.16 s, 83 ms, 69 ms, 52 ms, 0.48 s and 21 ms; then 8.3 s,
/// 1.05 s, 12 ms and 0.55 s. The fourth case and the thirteenth, of many things that turn
/// (11,550 hints at two levels each, 544 passives at every level), pay the tables of the
/// turns. Tried and left: reading both levels of a turn again took 0.75 s on the ninth case,
/// so a thing is kept as last read; the entries of every thing kept, 48 ms on the first case,
/// so only those of the things a level reads; a skill read again beside its support that
/// turns, 0.53 s on the fourteenth case, so it is kept as it was.
///
/// Before the sorted tables of `held_once`, 10,000 passives (90 KB) took 6.1 s, 20,000 took
/// 23 s, and a snapshot of 1 MB took 3.8 s while every level was read; with the notes of a
/// thing looked up in a list, the cases of one thing took 2.2 to 3.7 s.
#[test]
#[ignore = "a measure, to run in release"]
fn the_levels_of_a_file_of_the_largest_size_are_read_in_less_than_a_second() {
    let mut times = String::new();
    for (number, (file, entries)) in &cases() {
        let build = Build::read(file).unwrap();
        let memory_before = memory_held_in_kilobytes();
        // What the bridge reads of the levels of a file it opens.
        let start = Instant::now();
        let ChangingLevels {
            markers,
            is_snapshot,
        } = build.changing_levels();
        let elapsed = start.elapsed();
        let memory_added = memory_in_kilobytes("VmHWM")
            .zip(memory_before)
            .map(|(highest, before)| highest.saturating_sub(before));
        writeln!(
            times,
            "{number}: {entries} entries, {} markers, a snapshot {is_snapshot}: {elapsed:?}, {memory_added:?} kB more",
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
    for (number, (file, entries)) in &cases() {
        let build = Build::read(file).unwrap();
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
            "{number}: {entries} entries, {totals:?}: {elapsed:?}, level by level {level_by_level:?}"
        )
        .unwrap();
        assert!(elapsed < Duration::from_millis(100), "{times}");
    }
    println!("{times}");
}
