# MIRAGE

**MIRAGE** is a mobile-first cutecore piano instrument and phrase studio designed for a low floor and high skill cap — effortless to jam on in seconds, yet expressive enough for Japanese cutecore, J-Pop chord progressions, 32nd-note flourishes, and glitch-piano beats.

- **Live App:** https://mirage-studio.cloud.run/

## Features

- **`PLAY` Tab — Expressive Touch Instrument**
  - **Chord-Safe Easy Ribbon (`6 KEYS` / `12 KEYS`):** 6 wide, zero-clash keys that dynamically adapt in real time to every chord change—including mid-bar Beat-3 passing chords—plus a 12-key Pro mode, `FLICK` grace notes, and a 1-tap `♪` lead voice cycler.
  - **J-Pop Harmony & Voice-Leading Engine:** Two-hand piano voicing with slash-bass passing chords, secondary dominants, suspended/diminished turnarounds, and 3 switchable chord spice banks (`SPICE A/B/C`).
  - **Instant Capture & Quantize:** Retroactive `+ KEEP THAT` capture for riffs you just played, plus 1-tap `QUANT` (`1/16` → `1/8`) that locks timing to the grid while preserving grace notes and rapid swipe flourishes.
  - **5 Built-In Packs:** `01 MIRAGE SNOW`, `02 ROYAL RUSH`, `03 GLASS PRISM`, `04 CANDY GLITCH`, and `05 BLANK CANVAS` (chords & drums ready to jam over out of the box).

- **`ROLL` Tab — Accessible Toy Piano Roll**
  - **Folded `SWEET` Grid (`SWEET` ↔ `12-KEY`):** Full-screen touch canvas with 8 chord-safe rows (~40×70px finger targets on mobile), ghosted backing chord lanes, and an inline `♪` lead voice switcher.
  - **Direct Touch Gestures:** Tap to paint/audition, tap existing note to erase, drag horizontally to hold, drag diagonally to brush a melody, drag up/down on a note to slide pitch, or whip upward quickly for a 32nd-note **Stardust Whip** cascade.
  - **One-Tap Magic Tools:** `✦ SPARK` (sketch a 1-bar motif), `↻ SPREAD` (copy a bar's melodic contour across the 4-bar phrase, chord-mapped to every harmony), `FLOW` (singing piano legato), `DUET` (`OFF` → `6TH` → `OCT`), and `LOOP 1B`.

- **`SOUND & FX` Tab — Multi-Tone Engine, FX & Cloud Saves**
  - **2-Slot Cutecore Voice Engine:** Mix and match 4 chord/bass engines (`GRAND`, `FELT`, `GLASS`, `CLOUD`) with 6 lead/roll voices (`GRAND`, `CHIME`, `PIXEL`, `HARP`, `VOX`, `BUBBLE`)—all working across live playback, 9:16 Reels, and offline `.WAV` export.
  - **Studio Mastering & FX:** Dual-velocity concert grand sample engine with `CHOP`, `SPARKLE`, `AIR`, `DYN`, `BELL`, and `BASS` shaping, drum grooves, AudioWorklet stutter/tape-stop FX, and live spectrogram.
  - **Export & Share:** Offline WAV audio render, Standard MIDI (`.mid`) export, 9:16 video reel recorder, and optional Firebase Auth + Firestore cloud loop slots.

## Quick Start

Requires Node.js 22+ (no runtime npm dependencies needed to serve the app).

```bash
npm start
# Open http://localhost:8080
```

If you modify `src/cloud.js` or `firebase-applet-config.json`, rebuild the browser bundle (`public/cloud.js`) with [Bun](https://bun.sh):

```bash
bun install
npm run build
```

## Project Structure

```text
.
├── server.js                    # Zero-dependency Node HTTP static server
├── public/
│   ├── index.html               # Single-file MIRAGE Web Audio & Canvas studio UI
│   ├── cloud.js                 # Bundled Firebase Auth + Firestore cloud sync client
│   └── samples/piano/           # Multi-sampled concert grand piano (soft & hard layers)
├── src/
│   └── cloud.js                 # Source for Firebase Auth + Firestore cloud slots
├── firestore.rules              # Firestore security rules for user-scoped loop slots
├── firebase-blueprint.json      # Firestore schema blueprint
├── firebase-applet-config.json  # Firebase Web SDK client configuration (swap for your own project)
└── package.json
```

## Credits

- Piano samples in `public/samples/piano/` are derived from **Salamander Grand Piano V3** by Alexander Holm, licensed under [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/).

## License

MIT — see [LICENSE](LICENSE).
