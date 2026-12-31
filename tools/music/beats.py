"""Beats for The Last Bowl, made from nothing but maths. `beats.py <out dir>` writes one seamless loop per song.

Everything lands in a ring, so whatever still rings at the end is already there at the start. No samples, no credits, no licence.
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


SONGS = {"noodle-night": noodle_night, "stink-street": stink_street}

# seconds of the ring that are written again on both sides, so a player that is a little late or early at the seam still hears the right thing
PAD = 1.0

if __name__ == "__main__":
    out = Path(sys.argv[1] if len(sys.argv) > 1 else ".")
    out.mkdir(parents=True, exist_ok=True)
    points = {}
    for name, make in SONGS.items():
        x = make()
        pad = int(PAD * SR)
        wavfile.write(out / f"{name}.wav", SR, (np.concatenate([x[-pad:], x, x[:pad]]) * 32767).astype(np.int16))
        points[name] = {"loopStart": PAD, "loopEnd": round(PAD + len(x) / SR, 5)}
        print(f"{name}: {len(x) / SR:.2f} s")
    (out / "songs.json").write_text(json.dumps(points, indent=2) + "\n")
