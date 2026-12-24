# Musicfall — YouTube to Piano MIDI Visualizer

A zero-build static web studio for turning YouTube videos, audio files, live piano input, or `.mid` files into glowing **falling-notes piano videos** inspired by `@littlelouismusic` / *Falling Note* Reels, TikToks, and Shorts.

**Live Site:** https://bluedragon10.github.io/musicfall/

## Quick Start

Open `index.html` directly in Chrome, Edge, or Firefox (or visit the live GitHub Pages link above) — no Node.js, Python, or build step required.

For local hosting with **YouTube Tab Audio Capture**, **Microphone Capture**, and **Web MIDI**, run the included PowerShell server:

```powershell
powershell -ExecutionPolicy Bypass -File serve.ps1
```

Then open `http://localhost:8765/` (automatically falls back to an available port if busy).

## Features

- **Cinematic Falling-Notes Engine (`js/renderer.js`)**
  - Aspect ratios: **9:16 Reel / Short**, **16:9 YouTube**, and **Fill Studio**
  - 6 themes: **Midnight Gold**, **Neon Pulse**, **Winter Snow**, **Sakura Felt**, **Candy Cane**, and **Aurora**
  - 4 note styles: **Glass Glow**, **Neon Tube**, **Hand-Drawn**, and **Icicle**
  - Volumetric light beams, hit-line laser flare, shockwave rings, sparks/embers/snow/petals, interactive 3D-shaded keyboard, **Live Chord Badge**, editable **Reel Hook Title**, and toggleable **Live Sheet Music Ribbon**
- **One-Click YouTube → Playable Piano Keys (`js/youtube.js`, `js/transcriber.js`)**
  - Paste any YouTube URL / Short / ID to open a synced draggable PiP player with **`Convert Video → Piano Keys`**
  - Automatically plays the video, captures tab audio (`getDisplayMedia` with `preferCurrentTab`), streams live rising notes off the keyboard, and auto-plays the finished piano arrangement
  - **Piano-Smart Filter** (on by default, adjustable strictness): restricts detection to `C2–C7`, rejects drums/hi-hats/noise via spectral tonality checks, requires harmonic confirmation, locks out weak out-of-key stray blips, kills semitone rubs & octave ghosts, and caps unplayable chord clusters
  - Also supports **Audio File Drop** (`.mp3`, `.wav`, `.m4a`, `.ogg`, `.flac`), **Mic / Piano**, and **Standard MIDI (`.mid`)** import & export
- **4-Voice Piano Synthesizer (`js/pianoSynth.js`)**
  - **Grand**, **Felt**, **Upright**, and **Rhodes** tones with stereo key panning, hammer transient noise, hall convolution reverb, dynamics compressor, and metronome
- **Practice Mode & Exports**
  - Hand isolation (`Both` / `Right` / `Left`), mute hidden hand, **Wait-for-Me** practice mode (USB **Web MIDI** + computer keyboard `A–K` / `W–O` + clickable piano keys), A–B looping, speed control (`0.25×`–`1.5×`), transpose, hand split slider, and difficulty/density slider
  - Export **Video Clip (`.webm` / `.mp4`)** with canvas + piano audio via `MediaRecorder`, **PNG snapshot**, **`.mid`**, and **`.json` project**

## Built-In Full-Length Demo Library (49 Tracks)

Organized into a **4×2 category grid** (`All`, `Classic`, `🎄 Xmas`, `✨ Disney`, `🎮 Games`, `⚡ MMX`, `🌸 Touhou`, `🔥 Anime`):
- **Classics (7):** *Golden Hour Arpeggio*, *The Four Seasons — Winter*, *Moonlight Sonata (Mvt. I)*, *Great Fairy's Fountain*, *Für Elise*, *Clair de Lune*, *Nocturne in E♭, Op. 9 No. 2*
- **🎄 Xmas (10):** *Carol of the Bells*, *Jingle Bells*, *Silent Night*, *We Wish You a Merry Christmas*, *Deck the Halls*, *O Holy Night*, *Joy to the World*, *O Christmas Tree*, *The First Noel*, *Auld Lang Syne*
- **✨ Disney (8):** Public-domain classics featured in Disney films & *Fantasia* (*Sleeping Beauty Waltz*, *Sugar Plum Fairy*, *The Sorcerer's Apprentice*, *Waltz of the Flowers*, *Swan Lake Theme*, *Ave Maria*, *Brahms' Lullaby*) plus *Starlight Wish (Original)*
- **🎮 Games (6):** Public-domain classics (*Korobeiniki / Tetris*, *Hall of the Mountain King*) plus 4 original tributes
- **⚡ MMX (6), 🌸 Touhou (6), 🔥 Anime (6):** Original style-tribute piano arrangements (load any official soundtrack via YouTube URL or `.mid` file)

## Note on YouTube Audio

YouTube's cross-origin iframe blocks direct JavaScript access to raw audio PCM. Play your video using **`Convert Video → Piano Keys`** (checking *"Also share tab audio"*) to transcribe it live into playable falling piano notes, or drop any audio/`.mid` file directly onto the stage.
