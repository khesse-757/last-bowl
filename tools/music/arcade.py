"""The arcade soundtrack of The Last Bowl: two square waves, a triangle and some noise, like the machines we grew up with.

Same rules as beats.py: made from nothing but maths, every song is a ring without a seam, and the timing notes at the top of beats.py hold here too.
`arcade.py <out dir>` writes the loops and arcade.json.
"""
import json
import sys
from pathlib import Path

import numpy as np
from beats import PAD, SR, Song, band, hz, level, master, midi
from scipy.io import wavfile

CHORD = {
    "": (0, 4, 7), "m": (0, 3, 7), "7": (0, 4, 10), "d": (0, 3, 6),
}  # prettier-ignore


def chord(name):
    """'F#m' to three notes around middle C."""
    root = name[:2] if len(name) > 1 and name[1] in "#b" else name[:1]
    base = midi(root + "4")
    base -= 12 if base > 65 else 0
    return [base + k for k in CHORD[name[len(root) :]]]


# --- the chip ------------------------------------------------------------------------------------------------------------------


def env(t, seconds, attack=0.003, fall=3.0, hold=0.55, release=0.03):
    """Sixteen steps of loudness, because that is all there ever were."""
    e = np.clip(t / attack, 0, 1) * (hold + (1 - hold) * np.exp(-t * fall * 3)) * np.clip((seconds - t) / release, 0, 1)
    return np.round(e * 15) / 15 * 0.7 + e * 0.3


def pulse(m, seconds, duty=0.5, vib=0.0, **shape):
    """A square wave without the parts that hurt. `duty` is how nasal it is."""
    t = np.arange(int(seconds * SR)) / SR
    f = hz(m)
    wave = np.cumsum(f * (1 + vib * 0.006 * np.clip((t - 0.16) * 6, 0, 1) * np.sin(2 * np.pi * 5.6 * t))) / SR
    x = np.zeros(len(t))
    for k in range(1, int(min(28, 7800 // f)) + 1):
        x += np.sin(np.pi * k * duty) / k * np.cos(2 * np.pi * k * wave) * np.exp(-((k * f / 7000) ** 2))
    return x * env(t, seconds, **shape) * 0.8


def triangle(m, seconds, fall=0.8):
    """The bass. Stairs instead of a slope."""
    t = np.arange(int(seconds * SR)) / SR
    p = (hz(m) * t) % 1
    x = np.round((4 * np.abs(p - 0.5) - 1) * 7.5) / 7.5
    return band(x, "low", 2600) * np.clip(t / 0.003, 0, 1) * np.clip((seconds - t) / 0.02, 0, 1) * np.exp(-t * fall)


def noise(rng, seconds, rate, fall):
    n = int(seconds * SR)
    x = np.repeat(rng.choice([-1.0, 1.0], int(seconds * rate) + 2), int(np.ceil(SR / rate)))[:n]
    t = np.arange(len(x)) / SR
    return x * np.exp(-t * fall) * np.clip((seconds - t) / 0.01, 0, 1)


def thump(deep=46, hard=1.0):
    t = np.arange(int(0.16 * SR)) / SR
    return np.sin(2 * np.pi * np.cumsum(deep + 170 * hard * np.exp(-t * 42)) / SR) * np.exp(-t * 15) * np.clip((0.16 - t) / 0.02, 0, 1)


def smack(rng, hard=1.0):
    x = band(noise(rng, 0.17, 14700, 24 / hard), "band", [700, 7200])
    t = np.arange(len(x)) / SR
    return x * 0.8 + 0.5 * np.sin(2 * np.pi * (170 + 90 * np.exp(-t * 50)) * t) * np.exp(-t * 30)


def tick(rng, long=False):
    return band(noise(rng, 0.13 if long else 0.04, 22050, 26 if long else 90), "high", 5200)


def tom(low):
    t = np.arange(int(0.22 * SR)) / SR
    return np.sin(2 * np.pi * np.cumsum(low * (1 + 0.9 * np.exp(-t * 16))) / SR) * np.exp(-t * 12)


def toot():
    """Two square waves that had beans."""
    t = np.arange(int(0.3 * SR)) / SR
    p = np.cumsum(88 - 90 * t + 10 * np.sin(2 * np.pi * 26 * t)) / SR
    return band(np.sign(np.sin(2 * np.pi * p)), "low", 900) * np.sin(np.pi * t / 0.3) ** 0.5 * 0.6


# --- writing it down -----------------------------------------------------------------------------------------------------------


def read(line):
    """Eight eighths: a note, '-' to hold it, '.' to breathe. Gives (sixteenth, note, how many eighths)."""
    out = []
    for k, word in enumerate(line.split()):
        if word == "-" and out:
            out[-1][2] += 1
        elif word not in "-.":
            out.append([k * 2, midi(word), 1])
    return out


def lead(s, bars, up=0, duty=0.5, gain=0.2, echo=0.3, bus="lead", pan=0.0, first=0, short=0.92):
    eighth = s.beat / 2
    for n, line in enumerate(bars):
        for step, m, long in read(line):
            x = pulse(m + up, long * eighth * short + (0.02 if long > 1 else 0), duty, vib=1.0 if long > 2 else 0)
            s.put(bus, s.at(first + n, step), x, gain, pan)
            if echo:
                # the second channel plays the same a little later. That is how you get a room out of two wires
                s.put(bus, s.at(first + n, step) + s.beat * 0.75, x, gain * echo, -0.55 if pan >= 0 else 0.55)


def third(line, chords, n):
    """A friendly second voice: the nearest note of the chord below."""
    tones = {c % 12 for c in chord(chords[n])}
    words = []
    for w in line.split():
        if w in "-.":
            words.append(w)
            continue
        m = midi(w) - 3
        while m % 12 not in tones:
            m -= 1
        words.append(["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"][m % 12] + str(m // 12 - 1))
    return " ".join(words)


def bassline(s, chords, shape, gain=0.3, first=0, bus="bass"):
    """`shape` is sixteen steps: half steps above the root in hex, or a dot."""
    for n, name in enumerate(chords):
        root = chord(name)[0] - 12
        root -= 12 if root > 52 else 0
        tones = {c % 12 for c in chord(name)}
        for step, c in enumerate(shape[n % len(shape)]):
            if c == ".":
                continue
            m = root + int(c, 16)
            # a step that does not belong to the chord slides up until it does, unless it is a fifth or an octave
            while m % 12 not in tones and int(c, 16) not in (0, 7, 12):
                m += 1
            long = 1
            while step + long < 16 and shape[n % len(shape)][step + long] == "." and long < 3:
                long += 1
            s.put(bus, s.at(first + n, step), triangle(m, long * s.beat / 4 * 0.86), gain)


def chips(s, chords, gain=0.05, first=0, duty=0.25, every=2, up=12, bus="keys", pan=-0.3):
    """The chords, one note at a time and very fast."""
    for n, name in enumerate(chords):
        notes = [c + up for c in chord(name)] + [chord(name)[0] + up + 12]
        for k in range(0, 16, every):
            s.put(bus, s.at(first + n, k), pulse(notes[(k // every) % 4], s.beat / 4 * every * 0.7, duty, fall=7, hold=0.15), gain, pan)


def drums(s, bars, kick, snare, hat, kicks, gain=1.0, first=0, fill=0):
    for n in range(bars):
        last = fill and n % fill == fill - 1
        for k in range(16):
            t = s.at(first + n, k)
            if kick[n % len(kick)][k] == "x":
                kicks.append(t)
                s.put("drums", t, thump(), 0.62 * gain)
            if snare[n % len(snare)][k] == "x" and not (last and k > 11):
                s.put("drums", t, smack(s.rng), 0.26 * gain)
            if hat[k] in "xo":
                s.put("drums", t, tick(s.rng, hat[k] == "o"), (0.17 if k % 4 == 0 else 0.1) * gain, 0.25)
            if last and k > 11:
                s.put("drums", t, tom(190 - 28 * (k - 12)), 0.4 * gain, 0.3 - 0.2 * (k - 12))


DESK = {"keys": 2.7, "bass": 0.68, "drums": 0.9, "lead": 1.6, "air": 0.0}


def press(s, kicks, duck=0.12, loud=0.8, desk=DESK):
    return master(s, 0.0, 9500, duck, kicks, 0.0, loud, desk)


# --- the songs -----------------------------------------------------------------------------------------------------------------


def bit_street():
    """A fight on the corner. Four notes, a grin and a good bass."""
    a = ["A4 . C5 D5 . E5 . D5", "C5 - A4 - . . G4 A4", "C5 . C5 D5 . C5 . A4", "B4 - D5 - . . D5 E5",
         "A4 . C5 D5 . E5 . G5", "E5 - D5 - C5 - A4 -", "A4 C5 F5 - E5 - C5 -", "B4 - G#4 - E4 - . ."]  # prettier-ignore
    b = ["E5 - G5 - E5 D5 C5 -", "D5 - B4 - G4 - . D5", "E5 - A5 - G5 E5 D5 -", "C5 - A4 - . . C5 D5",
         "E5 - G5 - C6 - G5 -", "B5 - A5 G5 - D5 - .", "A5 G5 F5 - C5 - F5 -", "E5 - - B4 G#4 - . ."]  # prettier-ignore
    ca, cb = ["Am", "Am", "F", "G", "Am", "Am", "F", "E"], ["C", "G", "Am", "F", "C", "G", "F", "E"]
    s, kicks = Song(122, 24, 0.55, 71), []
    lead(s, a, duty=0.5, gain=0.2)
    lead(s, b, duty=0.25, gain=0.2, first=8)
    lead(s, a, duty=0.5, gain=0.18, first=16)
    lead(s, [third(x, ca, n) for n, x in enumerate(a)], duty=0.25, gain=0.09, echo=0, pan=-0.5, first=16)
    for n, c in enumerate((ca, cb, ca)):
        bassline(s, c, ["0..0..c.0..7.a..", "0..0..c.0.c.7..."], first=8 * n)
        chips(s, c, 0.045, first=8 * n, every=4 if n == 0 else 2)
    drums(s, 24, ["x.....x.x.......", "x.....x...x....."], ["....x.......x..."], "x.x.x.x.x.x.x.o.", kicks, fill=8)
    return level([press(s, kicks)], -14)


def bit_roofs():
    """Hop, hop, hop. The moon is out and nobody has to be anywhere."""
    a = ["E5 G5 A5 - G5 E5 D5 C5", "D5 E5 - - . C5 D5 E5", "F5 - A5 - G5 F5 E5 F5", "D5 - - - . G4 A4 B4",
         "E5 G5 A5 - G5 E5 D5 C5", "E5 - C5 - A4 - . C5", "A4 C5 F5 - E5 D5 C5 A4", "B4 - D5 - G5 - . ."]  # prettier-ignore
    b = ["C6 - B5 A5 - E5 A5 -", "A5 - G5 F5 - C5 F5 -", "G5 - F5 E5 - C5 E5 -", "D5 E5 D5 B4 - G4 - .",
         "C6 - B5 A5 - E5 A5 B5", "C6 - A5 - F5 - A5 C6", "B5 - - D6 - - B5 -", "G5 A5 B5 D6 - . G5 F5"]  # prettier-ignore
    ca, cb = ["C", "C", "F", "G", "C", "Am", "F", "G"], ["Am", "F", "C", "G", "Am", "F", "G", "G"]
    s, kicks = Song(134, 24, 0.5, 72), []
    lead(s, a, duty=0.5, gain=0.19)
    lead(s, a, duty=0.25, gain=0.17, first=8)
    lead(s, [third(x, ca, n) for n, x in enumerate(a)], duty=0.5, gain=0.08, echo=0, pan=-0.5, first=8)
    lead(s, b, duty=0.5, gain=0.19, first=16)
    for n, c in enumerate((ca, ca, cb)):
        bassline(s, c, ["0...c...0...c.7.", "0...c...0.7.c..."], first=8 * n)
        chips(s, c, 0.042, first=8 * n)
    drums(s, 24, ["x...x...x...x..."], ["....x.......x..."], "..x...x...x...x.", kicks, 0.85, fill=8)
    return level([press(s, kicks)], -14)


def bit_truck():
    """Pedal down, and somebody left the radio on."""
    a = ["E5 . E5 G5 - F#5 E5 D5", "E5 - B4 - . B4 D5 E5", "G5 . G5 A5 - G5 E5 C5", "F#5 - D5 - . D5 E5 F#5",
         "G5 . G5 B5 - A5 G5 F#5", "E5 - G5 - B5 - . B5", "C6 - B5 A5 - G5 E5 G5", "F#5 - D#5 - B4 - . ."]  # prettier-ignore
    b = ["B5 - - D6 - B5 A5 G5", "A5 - - F#5 - D5 - .", "G5 - - B5 - G5 F#5 E5", "E5 F#5 G5 - . E5 F#5 G5",
         "B5 - - D6 - B5 G5 B5", "A5 - F#5 A5 - D6 - .", "C6 B5 A5 G5 A5 - E5 -", "F#5 - A5 - B5 - D#6 -"]  # prettier-ignore
    c = ["A4 C5 E5 A5 - E5 C5 A4", "B4 C5 E5 - . . . .", "G4 B4 E5 G5 - E5 B4 G4", "F#4 G4 B4 - . . . .",
         "C5 E5 G5 C6 - G5 E5 C5", "D5 F#5 A5 D6 - A5 F#5 D5", "D#5 F#5 B5 - D#5 F#5 B5 -", "B5 A5 F#5 D#5 B4 . . ."]  # prettier-ignore
    ca = ["Em", "Em", "C", "D", "Em", "Em", "C", "B"]
    cb, cc = ["G", "D", "Em", "C", "G", "D", "C", "B"], ["Am", "Am", "Em", "Em", "C", "D", "B", "B"]
    s, kicks = Song(166, 32, 0.5, 73), []
    for n, (x, d, ch) in enumerate(((a, 0.5, ca), (b, 0.25, cb), (a, 0.5, ca), (c, 0.5, cc))):
        lead(s, x, duty=d, gain=0.19, first=8 * n)
        bassline(s, ch, ["0.000.0.0.000.7."], first=8 * n, gain=0.28)
        chips(s, ch, 0.04, first=8 * n, every=2)
    lead(s, [third(x, ca, n) for n, x in enumerate(a)], duty=0.25, gain=0.085, echo=0, pan=-0.5, first=16)
    drums(s, 32, ["x.....x.x.....x.", "x.....x.x......."], ["....x.......x..."], "x.x.x.x.x.x.x.x.", kicks, fill=8)
    return level([press(s, kicks)], -14)


def bit_boss():
    """Somebody big. You will know it after two notes, and it leaves room for the fight."""
    a = ["D5 - - F5 - - E5 D5", "C#5 - - E5 - - . .", "F5 - - A5 - - G5 F5", "D5 - - F5 - - . .",
         "G5 - Bb5 - A5 - G5 -", "F5 - A5 - D5 - F5 -", "E5 - G5 - F5 - E5 -", "C#5 E5 A5 - . . . ."]  # prettier-ignore
    b = ["D6 . D6 . A5 . . .", "F5 . D5 . . . . .", "Eb6 . Eb6 . Bb5 . . .", "G5 . Eb5 . . . . .",
         "D6 . D6 . A5 . F5 .", "A5 . F5 . D5 . . .", "E5 - G5 - C6 - - -", "C#6 - - - A5 - - -"]  # prettier-ignore
    c = ["D5 - F5 - Bb5 - - A5", "G5 - - E5 - C5 E5 G5", "A5 - - - F5 - D5 -", ". D5 E5 F5 A5 - - -",
         "Bb5 - A5 - F5 - D5 -", "C6 - Bb5 - G5 - E5 -", "A5 - - - C#6 - - -", "E6 - - C#6 - - A5 -"]  # prettier-ignore
    ca, cb = ["Dm", "A", "Dm", "Bb", "Gm", "Dm", "A", "A"], ["Dm", "Dm", "Eb", "Eb", "Dm", "Dm", "C", "A"]
    cc = ["Bb", "C", "Dm", "Dm", "Bb", "C", "A", "A"]
    s, kicks = Song(142, 24, 0.5, 74), []
    for n, (x, d, ch) in enumerate(((a, 0.5, ca), (b, 0.25, cb), (c, 0.5, cc))):
        lead(s, x, duty=d, gain=0.17, first=8 * n)
        lead(s, [third(y, ch, k) for k, y in enumerate(x)], duty=0.25, gain=0.07, echo=0, pan=-0.5, first=8 * n)
        bassline(s, ch, ["0.00..0.c.0.7.0.", "0.00..0.c.0.3.7."], first=8 * n, gain=0.34)
        if n != 1:
            chips(s, ch, 0.034, first=8 * n, every=2, up=0)
    drums(s, 24, ["x..x..x...x.....", "x..x..x...x..x.."], ["....x.......x..."], "x.x.x.x.x.x.x.x.", kicks, 1.05, fill=4)
    return level([press(s, kicks, 0.16)], -14)


def bit_climb():
    """Up. Layer one counts the floors, layer two is right behind you."""
    a = ["A4 C5 E5 - C5 E5 A5 -", "Bb4 D5 F5 - D5 F5 Bb5 -", "C5 E5 G5 - E5 G5 C6 -", "D5 F#5 A5 - F#5 A5 D6 -",
         "C6 - A5 - F5 - C5 -", "D6 - B5 - G5 - D5 -", "E5 G#5 B5 - G#5 B5 E6 -", "D6 B5 G#5 E5 . . . ."]  # prettier-ignore
    b = ["E5 - D5 C5 - A4 C5 -", "E5 - D5 C5 - A5 - -", "F5 - D5 Bb4 - D5 F5 -", "Bb5 - F5 - D5 - F5 -",
         "G5 - E5 C5 - E5 G5 -", "C6 - G5 - E5 - G5 -", "E5 G#5 B5 E6 - B5 G#5 E5", "B5 - G#5 - B5 - . ."]  # prettier-ignore
    ca, cb = ["Am", "Bb", "C", "D", "F", "G", "E", "E"], ["Am", "Am", "Bb", "Bb", "C", "C", "E", "E"]
    s, near, kicks = Song(150, 24, 0.5, 75), Song(150, 24, 0.5, 76), []
    lead(s, a, duty=0.5, gain=0.18)
    lead(s, b, duty=0.25, gain=0.17, first=8)
    lead(s, a, duty=0.5, gain=0.16, first=16)
    lead(s, [third(x, ca, n) for n, x in enumerate(a)], duty=0.25, gain=0.08, echo=0, pan=-0.5, first=16)
    for n, ch in ((0, ca), (8, cb), (16, ca)):
        bassline(s, ch, ["0.c.0.c.0.c.0.c."], first=n, gain=0.28)
        chips(s, ch, 0.036, first=n, every=2, up=0)
        # the alarm: two notes that should not stand so close
        for bar in range(8):
            top = chord(ch[bar])[2] + 12
            for k in range(0, 16, 2):
                near.put("lead", near.at(n + bar, k), pulse(top + (k // 2) % 2, near.beat / 2 * 0.6, 0.125, fall=5, hold=0.3), 0.1, 0.35)
            for k, low in ((0, 74), (3, 88), (6, 74), (8, 74), (11, 98), (14, 110)):
                near.put("drums", near.at(n + bar, k), tom(low), 0.5, 0.25 * (-1) ** k)
        bassline(near, ch, ["0000000000000000"], first=n, gain=0.13, bus="bass")
    drums(s, 24, ["x...x...x...x..."], ["............x...", "....x.......x..."], "x.x.x.x.x.x.x.x.", kicks, 0.8, fill=8)
    for bar in range(24):
        for k in range(1, 16, 2):
            near.put("drums", near.at(bar, k), tick(near.rng), 0.13, -0.3)
    return level([press(s, kicks), press(near, [], 0, 0.62)], -14)


def bit_moon():
    """The last machine in the arcade. It starts with a heartbeat and ends with everybody."""
    tune = ["G5 - - C6 - - D6 -", "Eb6 - - C6 - - Ab5 -", "F5 - - Ab5 - - C6 -", "B5 - - D6 - - - -",
            "Eb6 - D6 - C6 - G5 -", "Bb5 - - G5 - - Eb5 -", "C6 - Bb5 - Ab5 - C6 -", "B5 - - - G5 - . .",
            "G5 C6 Eb6 - D6 C6 G5 -", "Ab5 C6 Eb6 - D6 C6 Ab5 -", "F5 Ab5 C6 - Bb5 Ab5 F5 -", "G5 B5 D6 - F6 - D6 -",
            "Eb6 - - C6 - - Ab5 -", "D6 - - Bb5 - - F5 -", "Eb6 - D6 - C6 - D6 -", "B5 - D6 - G6 - - -",
            "C6 - Ab5 - F5 - Ab5 -", "D6 - B5 - G5 - B5 -", "Eb6 - D6 C6 - G5 Eb5 -", "Ab5 - C6 - Eb6 - - -",
            "F6 - Eb6 - C6 - Ab5 -", "D6 - F6 - D6 - Bb5 -", "B5 - D6 - G6 - F6 -", "D6 - B5 - G5 - . ."]  # prettier-ignore
    slow = ["G5 - - - - - - -", "Eb5 - - - - - - -", "Ab5 - - - - - - -", "G5 - - - D5 - - -"] * 4
    ch = ["Cm", "Ab", "Fm", "G", "Cm", "Eb", "Ab", "G", "Cm", "Ab", "Fm", "G", "Ab", "Bb", "Cm", "G", "Fm", "G", "Cm", "Ab", "Fm", "Bb", "G", "G"]
    slow[4:8] = ["G5 - - - - - - -", "G5 - - - Bb5 - - -", "Ab5 - - - - - - -", "G5 - - - D5 - - -"]
    slow[12:16] = ["Ab5 - - - - - - -", "F5 - - - Bb5 - - -", "G5 - - - - - - -", "D5 - - - G5 - - -"]
    slow += ["C5 - - - - - - -", "D5 - - - - - - -", "Eb5 - - - G5 - - -", "C5 - - - Eb5 - - -",
             "F5 - - - - - - -", "D5 - - - F5 - - -", "G5 - - - - - - -", "D5 - - - B4 - - -"]  # prettier-ignore
    a, b, c, d = (Song(138, 24, 0.5, 80 + k) for k in range(4))
    kicks = []
    lead(a, slow, duty=0.25, gain=0.13, echo=0.45)
    for bar in range(24):
        for k, g in ((0, 0.8), (3, 0.5), (8, 0.35)):
            a.put("drums", a.at(bar, k), thump(52, 0.35), g)
    bassline(a, ch, ["0..............."], gain=0.2)
    bassline(b, ch, ["..00..0.c.00..7."], gain=0.3)
    drums(b, 24, ["x.....x.x...x...", "x.....x.x.x....."], ["....x.......x..."], "x.x.x.x.x.x.x.x.", kicks, fill=8)
    chips(c, ch, 0.06, every=1, up=0, duty=0.25, pan=-0.35)
    chips(c, ch, 0.04, every=2, up=12, duty=0.125, pan=0.4)
    lead(d, tune, duty=0.5, gain=0.18)
    lead(d, [third(x, ch, n) for n, x in enumerate(tune)], duty=0.25, gain=0.09, echo=0, pan=-0.45)
    for bar in range(24):
        for k, low in ((6, 120), (7, 100), (14, 90), (15, 76)):
            d.put("drums", d.at(bar, k), tom(low), 0.34, 0.3 * (-1) ** k)
    return level([press(a, [], 0, 0.56), press(b, kicks, 0.12, 0.95), press(c, kicks, 0.1, 0.42), press(d, kicks, 0.1, 0.56)], -14)


# name: how to make it, beats a minute, bars
SONGS = {
    "bit-street": (bit_street, 122, 24),
    "bit-roofs": (bit_roofs, 134, 24),
    "bit-truck": (bit_truck, 166, 32),
    "bit-boss": (bit_boss, 142, 24),
    "bit-climb": (bit_climb, 150, 24),
    "bit-moon": (bit_moon, 138, 24),
}

if __name__ == "__main__":
    out = Path(sys.argv[1] if len(sys.argv) > 1 else ".")
    out.mkdir(parents=True, exist_ok=True)
    points = {}
    for name, (make, bpm, bars) in SONGS.items():
        layers = make()
        edge = int(PAD * SR)
        files = [name if len(layers) == 1 else f"{name}-{k + 1}" for k in range(len(layers))]
        for file, x in zip(files, layers):
            wavfile.write(out / f"{file}.wav", SR, (np.concatenate([x[-edge:], x, x[:edge]]) * 32767).astype(np.int16))
        points[name] = {"files": files, "bpm": bpm, "bars": bars, "loopStart": PAD, "loopEnd": round(PAD + len(layers[0]) / SR, 5)}
        print(f"{name}: {len(layers[0]) / SR:.2f} s")
    (out / "arcade.json").write_text(json.dumps(points, indent=2) + "\n")
