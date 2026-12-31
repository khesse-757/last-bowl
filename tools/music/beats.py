"""Beats for The Last Bowl, made from nothing but maths. `beats.py <out dir>` writes one seamless loop per song.

Everything lands in a ring, so whatever still rings at the end is already there at the start. No samples, no credits, no licence.

How the game should play them:

- One clock: `AudioContext.currentTime`. Never time music with frames, timers or the steps of the game.
- Loop with `AudioBufferSourceNode.loop`, `loopStart` and `loopEnd` from songs.json, and start at `loopStart`. The browser does the rest without a gap.
- A beat is 60 / bpm seconds, counted from the moment the song started. To change songs, find the next beat and schedule both there: the old one
  fades over one beat, the new one starts at its own first beat. If something big happens (the theft, a boss arriving) do not wait longer than one beat.
- Going back to a song within a minute picks it up where it was. Two changes within two seconds: only the last one counts.
- Layers start together once and never stop on their own. Only their volume moves, over one to two seconds, so they can not drift apart.
- The danger layer follows a smoothed distance, so it swells and never flickers.
- Slow motion, freezes and pause do not change the speed of the music. Pause lowers it. A hidden tab suspends the context, and it goes on from there.
- Hits and warnings are not on the beat and should not wait for it. The player comes first.
"""
import json
import sys
from pathlib import Path

import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfilt

SR = 44100
NOTE = {"C": 0, "D": 2, "E": 4, "F": 5, "G": 7, "A": 9, "B": 11}


def midi(name):
    """'F#3' to a midi number."""
    step = NOTE[name[0]] + name.count("#") - name[1:].count("b")
    return 12 * (int(name[-1]) + 1) + step


def hz(m):
    return 440 * 2 ** ((m - 69) / 12)


def band(x, kind, freq, order=2):
    return sosfilt(butter(order, freq, kind, fs=SR, output="sos"), x)


class Song:
    def __init__(self, bpm, bars, swing, seed):
        self.beat = 60 / bpm
        self.bars, self.swing = bars, swing
        self.n = int(round(bars * 4 * self.beat * SR))
        self.rng = np.random.default_rng(seed)
        self.bus = {k: np.zeros((self.n, 2)) for k in ("keys", "bass", "drums", "lead", "air")}

    def at(self, bar, step, late=0.0):
        """Time of a sixteenth. Every second one comes late, and that is the whole secret of swing."""
        s = bar * 16 + step
        whole = int(np.floor(step))
        late16 = (self.swing - 0.5) * 2 * (self.beat / 4) if whole % 2 else 0
        return s * self.beat / 4 + late16 + late

    def put(self, bus, t, x, gain=1.0, pan=0.0):
        i = (int(t * SR) + np.arange(len(x))) % self.n
        left, right = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)
        np.add.at(self.bus[bus], i, np.stack([x * left, x * right], 1) * gain * 1.41)


# --- instruments ---------------------------------------------------------------------------------------------------------------


def keys(m, seconds, vel=0.7, bright=1.0):
    """An old electric piano: a soft body, a little bell on top that is gone in a moment."""
    t = np.arange(int((seconds + 0.9) * SR)) / SR
    f = hz(m)
    body = np.exp(-t * (0.9 + f / 900))
    mod = 1.5 * vel * bright * np.exp(-t * 4.5) * np.sin(2 * np.pi * f * t)
    tine = 0.16 * vel * bright * np.exp(-t * 14) * np.sin(2 * np.pi * f * 7.02 * t)
    x = np.sin(2 * np.pi * f * 1.0015 * t + mod) * body + tine + 0.07 * np.sin(2 * np.pi * f * 0.5 * t) * body
    rel = np.clip((seconds + 0.9 - t) / 0.9, 0, 1) ** 2
    return x * rel * np.clip(t / 0.006, 0, 1) * vel


def pluck(m, seconds, vel=0.7, seed=1, damp=0.995, soft=1300, round_=0.5):
    """A nylon string, played with the side of a thumb. `soft` is how dull the touch is, `round_` how much of it is just a warm hum."""
    n = int(seconds * SR)
    period = SR / hz(m)
    size = int(period)
    ring = band(np.random.default_rng(seed).uniform(-1, 1, size * 4), "low", soft)[size * 3 :].copy()
    out = np.empty(n)
    for start in range(0, n, size):
        chunk = ring[: min(size, n - start)]
        out[start : start + len(chunk)] = chunk
        ring = damp * (0.5 * ring + 0.5 * np.roll(ring, 1))
    # the ring is a whole number of samples long, so put the pitch right by reading it a hair slower
    pos = np.arange(n) * (size + 0.5) / period
    x = np.interp(pos, np.arange(n), out, right=0)
    t = np.arange(n) / SR
    x = band(x, "low", 2500)
    x = x / (np.abs(x[:4000]).max() + 1e-9)
    f = hz(m)
    hum = (np.sin(2 * np.pi * f * t) + 0.12 * np.sin(4 * np.pi * f * t) * np.exp(-t * 6)) * np.exp(-t * 2.6)
    x = (1 - round_) * x + round_ * hum
    # no click at the start: it swells in over a hundredth of a second
    return x * np.sin(np.clip(t / 0.011, 0, 1) * np.pi / 2) ** 2 * np.clip((seconds - t) / 0.2, 0, 1) * vel


def bass(m, seconds, vel=0.8, grit=1.6):
    t = np.arange(int((seconds + 0.08) * SR)) / SR
    f = hz(m)
    x = np.sin(2 * np.pi * f * t) + 0.22 * np.sin(4 * np.pi * f * t) * np.exp(-t * 5)
    x = np.tanh(x * grit) / np.tanh(grit)
    return x * np.clip(t / 0.008, 0, 1) * np.clip((seconds + 0.08 - t) / 0.08, 0, 1) * np.exp(-t * 0.8) * vel


def kick(hard=0.5):
    t = np.arange(int(0.42 * SR)) / SR
    pitch = 47 + (95 + 60 * hard) * np.exp(-t * (30 + 12 * hard))
    x = np.sin(2 * np.pi * np.cumsum(pitch) / SR) * np.exp(-t * (8 - 2 * hard))
    return np.tanh((x + 0.12 * np.exp(-t * 500)) * (1.4 + hard)) * 0.9


def snare(rng, hard=0.4):
    t = np.arange(int(0.32 * SR)) / SR
    dust = band(rng.normal(0, 1, len(t)), "band", [900, 5200 + 2500 * hard]) * np.exp(-t * (19 - 5 * hard))
    wood = np.sin(2 * np.pi * 186 * t + 2.2 * np.exp(-t * 60)) * np.exp(-t * 26)
    return np.tanh((dust * 0.85 + wood * 0.7) * 1.5) * 0.7


def rim():
    t = np.arange(int(0.06 * SR)) / SR
    return (np.sin(2 * np.pi * 1720 * t) + 0.6 * np.sin(2 * np.pi * 820 * t)) * np.exp(-t * 95) * 0.5


def hat(rng, seconds=0.05):
    t = np.arange(int((seconds * 3) * SR)) / SR
    return band(rng.normal(0, 1, len(t)), "high", 6800) * np.exp(-t / seconds * 1.6) * 0.35


def toot(seconds=0.34):
    """Of course there is one."""
    t = np.arange(int(seconds * SR)) / SR
    f = 92 - 34 * t / seconds + 9 * np.sin(2 * np.pi * 23 * t)
    x = np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * (0.6 + 0.4 * np.sin(2 * np.pi * 31 * t))
    return band(x, "low", 620) * np.sin(np.pi * t / seconds) ** 0.6 * 0.5


def bubble(rng):
    """The old pot, somewhere at the back."""
    t = np.arange(int(0.09 * SR)) / SR
    f = rng.uniform(260, 520)
    return np.sin(2 * np.pi * np.cumsum(f * (1 + 5 * t)) / SR) * np.sin(np.pi * t / 0.09) ** 2


# --- the desk ------------------------------------------------------------------------------------------------------------------


def ringed(x, fn):
    """Runs a filter around the ring twice, so there is no seam."""
    return fn(np.concatenate([x, x], 0))[len(x) :]


def master(s, wobble, dark, duck, kicks, crush=0.0, loud=0.8, desk=()):
    n = s.n
    for name, gain in dict(desk).items():
        s.bus[name] *= gain
    # chords stay out of the way of the bass
    for name in ("keys", "lead"):
        s.bus[name] = np.stack([ringed(s.bus[name][:, c], lambda v: band(v, "high", 170)) for c in (0, 1)], 1)
    t = np.arange(n) / n
    # everything but the drums ducks a little under each kick
    env = np.zeros(n)
    shape = np.exp(-np.arange(int(0.3 * SR)) / (0.09 * SR))
    for k in kicks:
        i = (int(k * SR) + np.arange(len(shape))) % n
        env[i] = np.maximum(env[i], shape)
    tuned = s.bus["keys"] + s.bus["lead"] + s.bus["bass"]
    tuned = tuned * (1 - duck * env)[:, None]
    # a tired tape: whole turns only, so the end meets the start
    turns = max(1, round(n / SR * 0.55)), max(1, round(n / SR * 5.3))
    drift = wobble * SR * (np.sin(2 * np.pi * turns[0] * t) + 0.12 * np.sin(2 * np.pi * turns[1] * t))
    pos = np.arange(n) + drift
    tuned = np.stack([np.interp(pos, np.arange(n), tuned[:, c], period=n) for c in (0, 1)], 1)
    drums = s.bus["drums"]
    if crush:
        step = 2.0 ** -(12 - 4 * crush)
        drums = np.round(drums / step) * step
    mix = tuned + drums
    mix = np.stack([ringed(mix[:, c], lambda v: band(band(v, "low", dark), "high", 32)) for c in (0, 1)], 1)
    # a small room
    wet = np.zeros_like(mix)
    for ms, g, flip in ((23, 0.10, 0), (37, 0.09, 1), (61, 0.07, 0), (89, 0.05, 1), (137, 0.035, 0)):
        d = np.roll(mix, int(ms * SR / 1000), 0)
        wet += g * (d[:, ::-1] if flip else d)
    mix = mix + wet + s.bus["air"]
    mix = np.tanh(mix / np.abs(mix).max() * 1.5) / np.tanh(1.5)
    return mix / np.abs(mix).max() * loud


def dust(s, amount):
    """Vinyl. Mostly nothing, sometimes a tick."""
    x = np.zeros(s.n)
    hits = s.rng.integers(0, s.n, int(s.n / SR * 9))
    x[hits] = s.rng.normal(0, 1, len(hits)) * s.rng.uniform(0.2, 1, len(hits)) ** 3
    x = ringed(x, lambda v: band(v, "band", [900, 6500]))
    hiss = ringed(s.rng.normal(0, 1, s.n), lambda v: band(v, "band", [500, 5000])) * 0.0035
    s.bus["air"] += np.stack([x * 0.9 + hiss, x * 0.6 + np.roll(hiss, 900)], 1) * amount


# --- the songs -----------------------------------------------------------------------------------------------------------------

# one bar each, low to high. Warm, a little homesick, and it wants to go round again
CHORDS = [
    ("F2", ["A3", "C4", "E4", "G4"]),
    ("E2", ["G3", "B3", "D4", "E4"]),
    ("D2", ["F3", "A3", "C4", "E4"]),
    ("G2", ["F3", "A3", "B3", "E4"]),
    ("C2", ["E3", "G3", "B3", "D4"]),
    ("A2", ["G3", "B3", "C4", "E4"]),
    ("D2", ["F3", "A3", "C4", "G4"]),
    ("G2", ["F3", "A3", "C4", "D4"]),
]
# bar, sixteenth, note, how long in beats, how hard
TUNE = [
    (0, 6, "E5", 1.0, 0.6), (0, 10, "G5", 0.5, 0.7), (0, 12, "A5", 1.6, 0.75),
    (1, 6, "G5", 0.5, 0.6), (1, 8, "E5", 0.75, 0.6), (1, 11, "D5", 1.6, 0.65),
    (2, 6, "C5", 0.5, 0.55), (2, 8, "D5", 0.5, 0.6), (2, 10, "E5", 0.75, 0.7), (2, 13, "C5", 1.4, 0.55),
    (3, 8, "B4", 0.5, 0.5), (3, 10, "D5", 1.8, 0.65),
    (4, 6, "E5", 0.75, 0.6), (4, 9, "D5", 0.5, 0.6), (4, 11, "B4", 0.5, 0.55), (4, 13, "G4", 1.6, 0.6),
    (5, 8, "A4", 0.5, 0.5), (5, 10, "C5", 0.5, 0.6), (5, 12, "E5", 1.4, 0.7),
    (6, 6, "G5", 0.75, 0.75), (6, 9, "E5", 0.5, 0.6), (6, 11, "D5", 0.5, 0.6), (6, 13, "C5", 1.2, 0.6),
    (7, 6, "D5", 2.0, 0.6),
]  # prettier-ignore


def noodle_night():
    """The shop after midnight: 76 beats a minute, rain on the window, one pot on."""
    s = Song(76, 16, 0.59, 7)
    kicks = []
    for bar in range(16):
        root, notes = CHORDS[bar % 8]
        second = bar >= 8
        # chords: one long, one late answer. Rolled, never all at once
        for step, long, vel in ((0, 2.3, 0.62), (10, 1.3, 0.42)):
            for k, name in enumerate(notes):
                s.put("keys", s.at(bar, step, 0.014 * k + s.rng.uniform(0, 0.008)), keys(midi(name), long * s.beat, vel * s.rng.uniform(0.9, 1.05), 0.8), 0.17, -0.35 + 0.23 * k)
        r = midi(root)
        for step, m, long, vel in ((0, r, 1.4, 0.85), (7, r + 7, 0.35, 0.5), (10, r, 1.1, 0.75)):
            s.put("bass", s.at(bar, step, 0.012), bass(m + 12 if m < 36 else m, long * s.beat, vel), 0.34)
        if bar % 4 == 3:
            s.put("bass", s.at(bar, 15), bass(r + 10, 0.3 * s.beat, 0.5), 0.3)
        # drums come in after two bars of nothing but the piano, and leave for one bar in the middle
        if bar in (0, 1, 8):
            if bar:
                for step in range(0, 16, 4):
                    s.put("drums", s.at(bar, step), hat(s.rng, 0.03), 0.16, 0.2)
        else:
            for step in (0, 7, 10) if bar % 2 else (0, 10):
                t = s.at(bar, step, 0.004)
                kicks.append(t)
                s.put("drums", t, kick(0.35), 0.5 if step != 7 else 0.34)
            for step in (4, 12):
                s.put("drums", s.at(bar, step, 0.017), snare(s.rng, 0.25), 0.33, 0.05)
            if bar % 4 == 1:
                s.put("drums", s.at(bar, 15), snare(s.rng, 0.1), 0.1, 0.05)
            for step in range(0, 16, 2):
                s.put("drums", s.at(bar, step, s.rng.uniform(0, 0.006)), hat(s.rng, 0.09 if step == 14 and bar % 4 == 2 else 0.028), (0.24, 0.15)[step % 4 // 2] * s.rng.uniform(0.8, 1.1), 0.25)
            for step in (3, 9) if bar % 2 else (11,):
                s.put("drums", s.at(bar, step), hat(s.rng, 0.018), 0.08, 0.25)
            if bar % 8 == 6:
                for step in (13, 15):
                    s.put("drums", s.at(bar, step), rim(), 0.16, -0.3)
    # the string plays the tune, and the second time a quiet bell answers
    for bar, step, name, long, vel in TUNE:
        if bar < 2:
            pass
        for turn in (0, 8):
            if turn == 0 and bar < 2:
                continue
            t = s.at(bar + turn, step, s.rng.uniform(0, 0.012))
            x = pluck(midi(name) - 12, long * s.beat + 0.7, vel, seed=bar * 16 + step)
            s.put("lead", t, x, 0.26, 0.12)
            s.put("lead", t + s.beat * 0.75, x, 0.07, -0.5)
            if turn and step >= 10:
                s.put("lead", t + s.beat * 0.5, keys(midi(name) + 12, 0.4, 0.3, 1.2), 0.07, 0.55)
    for _ in range(46):
        s.put("air", s.rng.uniform(0, s.n / SR), bubble(s.rng), s.rng.uniform(0.008, 0.022), s.rng.uniform(-0.8, -0.2))
    # the last thing you hear before it goes round
    s.put("drums", s.at(15, 14), toot(), 0.2, 0.3)
    dust(s, 0.55)
    return master(s, 0.0011, 7200, 0.28, kicks, 0.3, 0.8, {"keys": 1.75, "bass": 0.52, "drums": 0.95, "lead": 3.4, "air": 2.2})


def stink_street():
    """The same shop, but somebody took dinner. Same chords, faster, harder, for a fight."""
    s = Song(94, 16, 0.57, 11)
    kicks = []
    for bar in range(16):
        root, notes = CHORDS[bar % 8]
        fill = bar % 8 == 7
        # stabs, cut short like a sample
        for step, vel in ((0, 0.8), (3, 0.5), (10, 0.7)) if bar % 2 == 0 else ((2, 0.6), (6, 0.5), (11, 0.75)):
            for k, name in enumerate(notes):
                s.put("keys", s.at(bar, step, 0.004 * k), keys(midi(name) + 12 * (k == 0), 0.32 * s.beat, vel, 1.25), 0.17, -0.4 + 0.27 * k)
        r = midi(root)
        r = r + 12 if r < 36 else r
        line = ((0, 0, 0.7), (3, 0, 0.35), (6, 12, 0.3), (8, 10, 0.4), (10, 7, 0.5), (14, 5, 0.35))
        for step, up, long in line:
            s.put("bass", s.at(bar, step), bass(r + up, long * s.beat, 0.85, 2.6), 0.36)
        for step in (0, 3, 10) if bar % 2 == 0 else (0, 6, 10, 11):
            t = s.at(bar, step)
            kicks.append(t)
            s.put("drums", t, kick(0.9), 0.6)
        for step in (4, 12):
            s.put("drums", s.at(bar, step, 0.006), snare(s.rng, 0.9), 0.5, 0.05)
        for step in range(16):
            if fill and step > 11:
                s.put("drums", s.at(bar, step), snare(s.rng, 0.6), 0.2 + 0.07 * (step - 12), -0.3 + 0.2 * (step - 12))
            open_hat = step == 14 and bar % 2
            s.put("drums", s.at(bar, step), hat(s.rng, 0.12 if open_hat else 0.024), (0.3, 0.1, 0.2, 0.1)[step % 4] * s.rng.uniform(0.85, 1.1), 0.25)
        if bar % 4 == 2:
            s.put("drums", s.at(bar, 7), rim(), 0.25, -0.4)
    for bar, step, name, long, vel in TUNE:
        for turn in (0, 8):
            t = s.at(bar + turn, step)
            x = pluck(midi(name) - (0 if turn else 12), long * s.beat * 0.7 + 0.35, vel, seed=bar * 16 + step, damp=0.994, soft=1500, round_=0.45)
            x = np.tanh(x * 1.2) * 0.75
            s.put("lead", t, x, 0.26, 0.1)
            s.put("lead", t + s.beat * 0.75, x, 0.08, -0.6)
    s.put("drums", s.at(7, 14), toot(0.28), 0.26, -0.2)
    dust(s, 0.25)
    return master(s, 0.0005, 11500, 0.4, kicks, 0.6, 0.86, {"keys": 1.6, "bass": 0.42, "drums": 0.8, "lead": 4.4, "air": 1.6})


# The same tune fits over these, and suddenly it is worried. One bar each
DARK = [
    ("A2", ["G3", "B3", "C4", "E4"]),
    ("F2", ["A3", "C4", "E4", "G4"]),
    ("D2", ["F3", "A3", "C4", "E4"]),
    ("E2", ["G#3", "B3", "D4", "E4"]),
    ("A2", ["G3", "B3", "C4", "E4"]),
    ("G2", ["G3", "C4", "D4", "E4"]),
    ("F2", ["A3", "C4", "E4", "G4"]),
    ("E2", ["A3", "B3", "D4", "E4"]),
]


def horns(m, seconds, vel=0.7):
    """Three tired trumpets from the bar next door."""
    t = np.arange(int((seconds + 0.12) * SR)) / SR
    f = hz(m)
    x = sum(np.sin(2 * np.pi * f * d * k * t + p) / k ** 1.35 for d, p in ((0.997, 0), (1.0, 1), (1.004, 2)) for k in range(1, 8)) / 3
    x = band(x, "low", 1900)
    return x * np.sin(np.clip(t / 0.03, 0, 1) * np.pi / 2) ** 2 * np.clip((seconds + 0.12 - t) / 0.12, 0, 1) * vel


def pad(m, seconds, vel=0.5):
    """Fog, but you can hear it."""
    t = np.arange(int((seconds + 0.6) * SR)) / SR
    f = hz(m)
    x = sum(np.sin(2 * np.pi * f * d * t + p) + 0.3 * np.sin(4 * np.pi * f * d * t) for d, p in ((0.996, 0), (1.0, 2), (1.005, 4))) / 3
    return x * np.clip(t / 0.5, 0, 1) * np.clip((seconds + 0.6 - t) / 0.6, 0, 1) * vel


def drum(low=80.0):
    """A big one. Somebody hits a pot with a ladle, but the pot is a building."""
    t = np.arange(int(0.55 * SR)) / SR
    x = np.sin(2 * np.pi * np.cumsum(low * (1 + 0.7 * np.exp(-t * 22))) / SR) * np.exp(-t * 7)
    return np.tanh(x * 1.6) * 0.8


def tock(high=True):
    t = np.arange(int(0.07 * SR)) / SR
    return np.sin(2 * np.pi * (980 if high else 720) * t) * np.exp(-t * 60) * np.clip(t / 0.001, 0, 1) * 0.5


def fit(m):
    """The nearest white key at or above. No bass note argues with the chord."""
    return m + 1 if m % 12 in (1, 3, 6, 8, 10) else m


def chord(s, bar, step, notes, long, vel, bright=1.0, gain=0.17, roll=0.006, up=0, bus="keys", make=None):
    for k, name in enumerate(notes):
        x = make(midi(name) + up, long * s.beat, vel) if make else keys(midi(name) + up, long * s.beat, vel, bright)
        s.put(bus, s.at(bar, step, roll * k), x, gain, -0.36 + 0.24 * k)


def tune(s, bars, up, gain, long=1.0, soft=1300, round_=0.5, echo=0.25, bus="lead", make=None):
    for first in range(0, bars, 8):
        for bar, step, name, n, vel in TUNE:
            m, t = midi(name) + up, s.at(bar + first, step)
            x = make(m, n * s.beat * long, vel) if make else pluck(m, n * s.beat * long + 0.45, vel, bar * 16 + step, 0.995, soft, round_)
            s.put(bus, t, x, gain, 0.12)
            if echo:
                s.put(bus, t + s.beat * 0.75, x, gain * echo, -0.5)


def beat(s, bar, kicks, kick_at, snare_at, hats, hard, loud=1.0):
    for step in kick_at:
        t = s.at(bar, step)
        kicks.append(t)
        s.put("drums", t, kick(hard), 0.52 * loud)
    for step in snare_at:
        s.put("drums", s.at(bar, step, 0.008), snare(s.rng, hard), 0.36 * loud, 0.05)
    for step, g in hats:
        s.put("drums", s.at(bar, step), hat(s.rng, 0.026), g * s.rng.uniform(0.85, 1.1), 0.25)


def level(parts, target=-13.2):
    """Same loudness for every song. Layers share one gain, so they still fit when they play together."""
    whole = sum(parts)
    gain = 10 ** (target / 20) / np.sqrt((whole**2).mean())
    parts = [p * gain for p in parts]
    top = np.abs(sum(parts)).max()
    if len(parts) == 1:
        # a soft ceiling
        x = parts[0]
        return [np.where(np.abs(x) > 0.6, np.sign(x) * (0.6 + 0.28 * np.tanh((np.abs(x) - 0.6) / 0.28)), x)]
    return [p * min(1.0, 0.9 / top) for p in parts]


EVEN = [(k, (0.26, 0.09, 0.18, 0.09)[k % 4]) for k in range(16)]


def going_up():
    """The fire escape. Layer one climbs, layer two is what comes after you."""
    calm, near = Song(112, 16, 0.55, 21), Song(112, 16, 0.55, 22)
    kicks = []
    for bar in range(16):
        root, notes = DARK[bar % 8]
        r = midi(root) + (12 if midi(root) < 41 else 0)
        for step in range(0, 16, 2):
            calm.put("bass", calm.at(bar, step), bass(r + (12 if step in (6, 14) else 0), 0.36 * calm.beat, 0.8 if step % 4 == 0 else 0.55), 0.3)
        # steps, up and up, and at the top it starts again
        for k in range(8):
            m = midi(notes[k % 4]) + 12 * (k // 4)
            calm.put("keys", calm.at(bar, k * 2 + (bar % 2)), keys(m, 0.4 * calm.beat, 0.35 + 0.04 * k, 0.8), 0.16, -0.5 + 0.14 * k)
        beat(calm, bar, kicks, (0, 8) if bar % 2 == 0 else (0, 6, 8), (12,) if bar % 4 else (), [(k, 0.14 if k % 4 == 2 else 0.07) for k in range(0, 16, 2)], 0.4)
        for step in (4, 10):
            calm.put("drums", calm.at(bar, step), tock(step == 4), 0.2, -0.4)
        # and here it comes
        for step, low, g in ((0, 62, 0.62), (3, 74, 0.4), (6, 74, 0.45), (8, 62, 0.55), (11, 88, 0.42), (14, 100, 0.45)):
            near.put("drums", near.at(bar, step), drum(low), g, 0.3 * (-1) ** step)
        chord(near, bar, 0, notes[:3], 3.6, 0.42, gain=0.2, bus="keys", make=pad)
        for step in range(16):
            near.put("drums", near.at(bar, step), hat(near.rng, 0.02), 0.14 if step % 2 else 0.2, 0.4)
        # two notes too close together
        for step in (2, 6, 10, 14):
            near.put("lead", near.at(bar, step), horns(midi("E5") + (step in (6, 14)), 0.3 * near.beat, 0.4 + 0.02 * bar), 0.1, -0.3)
        if bar % 4 == 3:
            for step in range(8, 16):
                near.put("drums", near.at(bar, step), snare(near.rng, 0.4), 0.07 + 0.025 * (step - 8), 0.2)
    tune(calm, 16, -12, 0.27, 0.8)
    calm.put("drums", calm.at(15, 14), toot(0.26), 0.2, -0.3)
    dust(calm, 0.3)
    one = master(calm, 0.0006, 8500, 0.3, kicks, 0.3, 0.8, {"keys": 1.8, "bass": 0.5, "drums": 0.9, "lead": 3.0, "air": 1.5})
    two = master(near, 0.0006, 8500, 0.0, [], 0.3, 0.62, {"keys": 1.6, "drums": 0.85, "lead": 2.4})
    return level([one, two])


def getaway():
    """The truck. Nobody touches the brakes."""
    s = Song(148, 24, 0.54, 31)
    kicks = []
    for bar in range(24):
        root, notes = CHORDS[bar % 8]
        r = midi(root) + (12 if midi(root) < 41 else 0)
        # a bass that runs
        for k, up in enumerate((0, 0, 7, 12, 10, 7, 5, 3 if bar % 2 else 7)):
            s.put("bass", s.at(bar, k * 2), bass(fit(r + up), 0.4 * s.beat, 0.85 if k % 4 == 0 else 0.65, 2.2), 0.32)
        for step in (2, 6, 10, 14):
            chord(s, bar, step, notes, 0.22, 0.62, 1.1, 0.16, 0.002)
        beat(s, bar, kicks, (0, 4, 8, 12) if 8 <= bar < 16 else (0, 6, 8), (4, 12), EVEN, 0.75)
        if bar % 4 == 3:
            for step in (13, 14, 15):
                s.put("drums", s.at(bar, step), snare(s.rng, 0.5), 0.16 + 0.05 * (step - 13), 0.2)
        if bar >= 16:
            for step in (0, 3, 6, 10):
                chord(s, bar, step, notes[1:], 0.3, 0.5, gain=0.09, roll=0.0, bus="lead", make=horns)
    tune(s, 24, -12, 0.3, 1.0, 1700, 0.42)
    s.put("drums", s.at(23, 14), toot(0.24), 0.24, 0.4)
    dust(s, 0.2)
    return level([master(s, 0.0004, 10500, 0.32, kicks, 0.4, 0.86, {"keys": 1.6, "bass": 0.46, "drums": 0.78, "lead": 3.1, "air": 1.2})])


def heavy_hitter():
    """Anybody with a health bar. Slow, wide, and it does not get out of the way."""
    s = Song(86, 16, 0.58, 41)
    kicks = []
    for bar in range(16):
        root, notes = DARK[bar % 8]
        r = midi(root) + (12 if midi(root) < 41 else 0)
        for step, up, long in ((0, 0, 0.7), (3, 0, 0.3), (5, 3, 0.3), (6, 5, 0.5), (10, 0, 0.6), (13, -2, 0.3), (14, 0, 0.3)):
            s.put("bass", s.at(bar, step), bass(fit(r + up), long * s.beat, 0.9, 4.0), 0.34)
        beat(s, bar, kicks, (0, 3, 10) if bar % 2 == 0 else (0, 6, 7, 10), (4, 12), [(k, 0.24 if k % 4 == 0 else 0.13) for k in range(0, 16, 2)], 1.0, 1.1)
        chord(s, bar, 0, notes, 0.5, 0.75, 1.2, 0.15)
        chord(s, bar, 0, notes[1:], 0.45, 0.7, gain=0.12, roll=0.0, bus="keys", make=horns)
        if bar % 2:
            chord(s, bar, 6, notes[1:], 0.25, 0.6, gain=0.1, roll=0.0, bus="keys", make=horns)
            chord(s, bar, 14, notes[1:], 0.4, 0.75, gain=0.12, roll=0.0, bus="keys", make=horns)
        for step, low in ((8, 70), (9, 82), (11, 96)) if bar % 4 == 3 else ((15, 70),):
            s.put("drums", s.at(bar, step), drum(low), 0.42, 0.3)
    tune(s, 16, -12, 0.28, 0.9, 1500, 0.45)
    s.put("drums", s.at(7, 15), toot(0.4), 0.26, 0.0)
    dust(s, 0.3)
    return level([master(s, 0.0006, 9500, 0.36, kicks, 0.6, 0.86, {"keys": 1.6, "bass": 0.4, "drums": 0.8, "lead": 3.4, "air": 1.4})])


def blue_moon():
    """Four layers. A heartbeat in the dark, then a beat, then the band, then everybody."""
    a, b, c, d = (Song(92, 16, 0.56, 50 + k) for k in range(4))
    kicks = []
    for bar in range(16):
        root, notes = DARK[bar % 8]
        r = midi(root) + (12 if midi(root) < 41 else 0)
        # 1: it breathes
        for step, g in ((0, 0.6), (3, 0.36)):
            a.put("drums", a.at(bar, step), drum(56), g)
        chord(a, bar, 0, notes[:3], 3.7, 0.5, gain=0.18, bus="keys", make=pad)
        for bar_, step, name, long, vel in TUNE:
            if bar_ == bar % 8 and (step >= 10 or step == 6):
                x = keys(midi(name), long * a.beat + 0.5, vel * 0.7, 0.9)
                a.put("lead", a.at(bar, step), x, 0.12, 0.3)
                a.put("lead", a.at(bar, step) + a.beat * 1.5, x, 0.05, -0.6)
        # 2: somebody fights back
        beat(b, bar, kicks, (0, 7, 10) if bar % 2 else (0, 10), (4, 12), [(k, 0.22 if k % 4 == 0 else 0.13) for k in range(0, 16, 2)], 0.75)
        for step, up, long in ((0, 0, 0.8), (3, 0, 0.3), (6, 12, 0.3), (8, 7, 0.4), (10, 0, 0.5), (14, 3, 0.35)):
            b.put("bass", b.at(bar, step), bass(fit(r + up), long * b.beat, 0.85, 2.4), 0.34)
        # 3: the band comes in
        for step, vel in ((2, 0.55), (6, 0.5), (11, 0.6), (14, 0.45)):
            chord(c, bar, step, notes, 0.3, vel, 1.1, 0.15)
        for k in range(8):
            c.put("lead", c.at(bar, k * 2 + 1), pluck(midi(notes[(k * 3) % 4]) + 12, 0.3, 0.45, k + bar, 0.99, 1500, 0.4), 0.13, 0.5 - 0.14 * k)
        # 4: everybody
        chord(d, bar, 0, notes[1:], 0.6, 0.75, gain=0.13, roll=0.0, bus="keys", make=horns)
        chord(d, bar, 10, notes[1:], 0.5, 0.65, gain=0.12, roll=0.0, bus="keys", make=horns)
        for step in range(16):
            d.put("drums", d.at(bar, step), hat(d.rng, 0.02), 0.16 if step % 2 else 0.1, 0.4)
        for step, low in ((0, 62), (6, 78), (8, 62), (14, 92)):
            d.put("drums", d.at(bar, step), drum(low), 0.4, 0.3 * (-1) ** (step // 2))
        if bar % 8 == 7:
            for step in range(8, 16):
                d.put("drums", d.at(bar, step), snare(d.rng, 0.7), 0.1 + 0.03 * (step - 8), 0.0)
    tune(d, 16, 0, 0.1, 0.95, echo=0.3, make=horns)
    tune(d, 16, -12, 0.26, 1.0, 1600, 0.45, echo=0)
    dust(a, 0.4)
    desk = {"keys": 1.6, "bass": 0.5, "drums": 0.85, "lead": 2.6, "air": 1.5}
    return level(
        [
            master(a, 0.0014, 6500, 0.0, [], 0.0, 0.5, {**desk, "lead": 3.4}),
            master(b, 0.0005, 9500, 0.3, kicks, 0.5, 0.74, desk),
            master(c, 0.0005, 9500, 0.3, kicks, 0.3, 0.5, desk),
            master(d, 0.0005, 9500, 0.2, kicks, 0.4, 0.74, desk),
        ]
    )


# a song with more than one layer writes one file for each, all of the same length
SONGS = {
    "noodle-night": noodle_night,
    "stink-street": stink_street,
    "going-up": going_up,
    "getaway": getaway,
    "heavy-hitter": heavy_hitter,
    "blue-moon": blue_moon,
}

# seconds of the ring that are written again on both sides, so a player that is a little late or early at the seam still hears the right thing
PAD = 1.0
# beats a minute and bars, so the game can change songs exactly on a beat. Always four beats to a bar, and the first one is at loopStart
TEMPO = {"noodle-night": (76, 16), "stink-street": (94, 16), "going-up": (112, 16), "getaway": (148, 24), "heavy-hitter": (86, 16), "blue-moon": (92, 16)}

if __name__ == "__main__":
    out = Path(sys.argv[1] if len(sys.argv) > 1 else ".")
    out.mkdir(parents=True, exist_ok=True)
    points = {}
    for name, make in SONGS.items():
        made = make()
        layers = made if isinstance(made, list) else [made]
        edge = int(PAD * SR)
        files = [name if len(layers) == 1 else f"{name}-{k + 1}" for k in range(len(layers))]
        for file, x in zip(files, layers):
            wavfile.write(out / f"{file}.wav", SR, (np.concatenate([x[-edge:], x, x[:edge]]) * 32767).astype(np.int16))
        points[name] = {"files": files, "bpm": TEMPO[name][0], "bars": TEMPO[name][1], "loopStart": PAD, "loopEnd": round(PAD + len(x) / SR, 5)}
        print(f"{name}: {len(x) / SR:.2f} s")
    (out / "songs.json").write_text(json.dumps(points, indent=2) + "\n")
