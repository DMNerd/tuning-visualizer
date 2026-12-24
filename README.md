# TuningViz (Tuning Visualizer)

An interactive fretboard visualizer for exploring scales, tunings, and microtonal systems.
Built with React.

Why? Because my friend is a big [King Gizzard & the Lizard Wizard](https://kinggizzardandthelizardwizard.com/) fan, and finding any resources on microtonal music is can be painful

Images of guitar scales are inconsistent or paywalled, and finding ones you like is equally painful

This app will be free and open source forever and is completely self-hostable

---

## Live Demo

[Try it here](https://tune.nrds.cz/)

![TuningViz](https://i.imgur.com/HOlzRt7.png "The app")

![TuningViz Mobile](https://i.imgur.com/6b9Cy8E.png "The app - on mobile")
(works on mobile - landscape recommended)

---

## Features

- **Tuning Systems**
  - Standard **12-TET** library (Major, Natural/Harmonic Minor, etc.)
  - **24-TET** microtonal scales with distinct coloring for microtonal notes
  - Theoretical support for any TET/EDO system

- **Scales & Chords**
  - Scale picker filtered by tuning system
  - **Scale tones panel**: displays the selected scale as note chips with degree numbers; tones that are also part of the active chord are visually highlighted
  - **Chord Builder**: highlight chord tones on top of the selected scale
  - **Chord fit + tone analysis**: compact chord-fit status plus per-tone chips showing whether each chord tone is in the selected scale (`deg n`) or outside
  - Select any **root** note, choose **sharps/flats**, or use the **Random root & scale** control (`r`)
  - **Favorites**: star presets, scales and chord types to pin them to the top of their dropdowns (saved in the browser)

- **Tunings**
  - Presets for **6/7/8-string guitar**, **violin family (G–D–A–E)**, and **experimental** sets (e.g., King Gizzard C#–F#–C#–F#–B–E)
  - Custom tunings with dedicated **New custom tuning** and **Edit custom tuning** workflows for organizing instruments
  - Built-in modal **JSON editor** lets you inspect and fine-tune tuning definitions without leaving the app
  - Per string tuning

- **Display**
  - Multiple label modes: **note names**, **degrees/intervals**, **fret numbers (relative to 12-TET)**, or **fret numbers**
  - "**Micro-fret labels**" selector with styles for **letters**, **accidentals**, or **fractions** to match your preferred microtonal notation
  - **German/Czech note names** for labels and tuning input (e.g. `B♭ → B`, `B → H`, `C# → Cis`, `E♭ → Es`) with microtonal `-ih/-eh` aliases in 24-TET (e.g. `Cih`, `Cisih`)
  - Option to color the notes based on **degrees** (independently)
  - Toggle **open strings** and **fret numbers**
  - Classic **inlay markers**
  - **Light/Dark** theme with preference saved
  - Interface in **English** and **Czech**, following the browser's language or picked in the top bar ([help translate](https://github.com/DMNerd/tuning-visualizer/blob/main/docs/translating.md))
  - Option to mirror the fretboard for lefties

- **Layout & Controls**
  - Consistent, responsive fretboard geometry across any fret/string count
  - Quick visual **capo** setting via fret numbers
  - Validated numeric inputs for frets (friendly warnings on out-of-range values)
  - **Fullscreen** viewing mode
  - **Hotkeys** with cheatsheet (press f1)

- **Export & Print**
  - Export fretboard as **PNG** or **SVG** with any setting you desire
  - **Print** directly from the browser
  - [TuningIO](https://github.com/DMNerd/tuning-visualizer/blob/main/docs/custom-tunings.md) **Export** and edit your presets as JSON
  - [Link parameters](https://github.com/DMNerd/tuning-visualizer/blob/main/docs/link-parameters.md): open the app from another one with a **chord**, **scale** and **capo** already set

Example of exported scales (microtonal, colored degrees)

![Scales](https://i.imgur.com/qE3y8SS.png "Microtonal scale example")

---

## Also by me: Guitarstack

[**Guitarstack**](https://github.com/DMNerd/guitarstack) is a self-hosted app for finding songs, keeping your chord sheets and playing Guitar Pro, MusicXML and text tabs.

---

## Getting Started

### Prerequisites

- Node.js (>=18)
- pnpm or npm
- podman or docker (if containerisation is desired)

### Installation

```bash
git clone https://github.com/DMNerd/tuning-visualizer.git
cd tuning-visualizer
pnpm install
# Start a local development server with hot module reloading
pnpm dev

# Create an optimized production build, then preview it locally
pnpm build
pnpm preview
```

Then you can serve it with a static webserver like [sWS](https://github.com/static-web-server/static-web-server) (or use vite preview/dev functions)

## Install with Docker/Podman

You can run **Tuning Visualizer** fully containerized without installing Node or pnpm on your machine. Below are two options:

> The app is a static React site after `pnpm build`. We serve the `/dist` folder with a tiny HTTP server [sWS](https://github.com/static-web-server/static-web-server).

### Option A — `docker compose` / `podman compose` (no Dockerfile)

Docker compose is part of the repo. GHCR builds are multiarch (amd64 and arch)

Run with either tool:

```bash
# Docker
docker compose up --build

# Podman
podman compose up --build
```

Open: http://localhost:8080

---

### Option B — Production image with Dockerfile

This approach builds a compact, self-contained image that serves the static bundle with sWS.

Dockerfile is part of the repo

**1) Build the image:**

```bash
# Docker
docker build -t tuning-visualizer:latest .
# Podman
podman build -t tuning-visualizer:latest .
```

**2) Run the container:**

```bash
# Docker
docker run --rm -p 8080:80 tuning-visualizer:latest
# Podman
podman run --rm -p 8080:80 tuning-visualizer:latest
```
