//! Real switch recordings. Sources and licenses: sounds/CREDITS.md.
//!
//! Each .pcm file is mono 16-bit little-endian at 44.1 kHz: CLIPS clips of CLIP_LEN samples.
//! Clips 0-4: press, by keyboard row from the top. 5-7: press space, return, delete.
//! 8-11: release of any other key, space, return, delete.
const RATE: f32 = 44_100.0;
const CLIPS: usize = 12;
const CLIP_LEN: usize = 6000;

macro_rules! switches {
    ($($name:literal => $file:literal,)*) => {
        [$(($name, include_bytes!(concat!("../sounds/", $file, ".pcm")))),*]
    };
}

// The chosen position is saved, so append new ones at the end.
pub static SWITCHES: [(&str, &[u8; CLIPS * CLIP_LEN * 2]); 13] = switches! {
    "Classic Blue (clicky)" => "mxblue",
    "Classic Brown (tactile)" => "mxbrown",
    "Smooth Red (linear)" => "redink",
    "Soft Dome (tactile)" => "topre",
    "Classic Black (linear)" => "mxblack",
    "Deep Black (linear)" => "blackink",
    "Ivory (linear)" => "cream",
    "Rose (linear)" => "alpaca",
    "Teal (linear)" => "turquoise",
    "Amber (tactile)" => "holypanda",
    "Heavy Navy (clicky)" => "boxnavy",
    "Vintage Blue (clicky)" => "bluealps",
    "Vintage Spring (clicky)" => "buckling",
};

/// Every clip at the output's sample rate, indexed by `index()`.
pub fn bank(rate: f32) -> Vec<Vec<f32>> {
    SWITCHES.iter().flat_map(|(_, pcm)| pcm.chunks(CLIP_LEN * 2)).map(|c| decode(c, rate)).collect()
}

pub fn index(switch: usize, keycode: usize, down: bool) -> usize {
    // macOS virtual key codes
    let clip = match (keycode, down) {
        (49, _) => 5,
        (36 | 76, _) => 6,
        (51 | 117, _) => 7,
        (_, false) => 4, // + 4 below
        (12..=17 | 30..=35 | 42 | 48, _) => 1,
        (0..=5 | 37..=41 | 57, _) => 2,
        (6..=11 | 43..=47 | 56 | 60 | 126, _) => 3,
        (54 | 55 | 58 | 59 | 61..=63 | 123..=125, _) => 4,
        _ => 0, // number and function rows
    };
    switch * CLIPS + clip + if down { 0 } else { 4 }
}

fn decode(pcm: &[u8], rate: f32) -> Vec<f32> {
    let at = |i: usize| match pcm.get(i * 2..i * 2 + 2) {
        Some(b) => i16::from_le_bytes([b[0], b[1]]) as f32 / 32768.0,
        None => 0.0,
    };
    // ponytail: linear interpolation, a proper resampler if the highs ever sound dull
    (0..(CLIP_LEN as f32 * rate / RATE) as usize)
        .map(|n| {
            let x = n as f32 * RATE / rate;
            let (i, frac) = (x as usize, x.fract());
            at(i) * (1.0 - frac) + at(i + 1) * frac
        })
        .collect()
}

#[test]
fn every_key_has_an_audible_clip() {
    let bank = bank(48_000.0);
    assert_eq!(bank.len(), SWITCHES.len() * CLIPS);
    for (i, s) in bank.iter().enumerate() {
        let peak = |s: &[f32]| s.iter().fold(0.0f32, |m, x| m.max(x.abs()));
        assert!(peak(s) <= 0.81);
        assert!(i % CLIPS >= 8 || peak(s) > 0.1, "silent press, clip {i}");
        assert!(peak(&s[s.len() - 10..]) < 0.01, "would pop at the end");
    }
    for key in 0..256 {
        assert!(index(0, key, true) < 8);
        assert!((8..CLIPS).contains(&index(0, key, false)));
        assert!(index(SWITCHES.len() - 1, key, false) < bank.len());
    }
    assert_eq!((index(0, 49, true), index(0, 49, false), index(1, 0, true)), (5, 9, 14));
}
