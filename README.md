# HandSight

**HandSight** is an open-source assistive web app that turns an image into sound for **blind and visually impaired users**. The brightness of each point becomes a musical note, the picture can read itself aloud line by line, and the app speaks colours and recognised objects in English, Portuguese or Spanish. Everything runs in the browser: no account, no backend, and nothing is uploaded unless you use the optional AI Review.

**Try it in your browser (no install):** [rafaelbr.github.io/handsight](https://rafaelbr.github.io/handsight/)

It is also a PWA: install it on a phone or computer and it opens offline, with on-device image segmentation (SegNeXt, 150 ADE20K classes).

---

## Purpose

HandSight helps blind and low-vision users explore images by ear. The light and dark of a photograph become pitch; colours, brightness levels and object classes are spoken aloud; and a semantic mask shows what the model recognises.

---

## From Vision to Sound

Every point of the image carries a brightness level, and that level is played as a musical note: brighter points sound higher, darker points lower. Drag a finger over the image (or move the pointer) to hear each point; the note stops when the finger leaves the image.

Visual information reaches the user through three channels:

- **Tone**: the brightness under the probe, as a musical note.
- **Voice**: the colour name, brightness level and class under the probe, spoken aloud.
- **Mask**: the semantic segmentation over the photo, with a legend of classes, area and confidence.

With headphones, spatial audio moves the note left or right to match the probe's position on the image.

---

## Concept

HandSight follows a **sensory substitution** approach:

- Vision → image processing
- Touch → active exploration
- Sound and speech → perception

The user explores a scene by touching or scanning the image, while the system conveys the underlying visual information through musical notes, voice and spatial audio.

---

## How HandSight Works

1. The image comes from the built-in photograph, a file or URL, the live camera or the training shapes.
2. The frame is reduced to a few brightness levels (default: 6 levels) and smoothed with a median filter (kernel 10); white balance removes colour casts, and colour can be kept or turned to grayscale.
3. Touching a point samples its brightness and plays it as a musical note.
4. **Automatic reading** sweeps the image row by row or column by column (7 probes, 200 px/s by default), with optional auto-advance through grid blocks.
5. **Segmentation** runs SegNeXt (MSCAN) in a Web Worker with ONNX Runtime Web: it loads on the CPU (WASM) first, answers the first analysis on the CPU, and only then tries WebGPU in the background — only in quiet windows, never over an analysis or while the user is interacting (pointer, keys, automatic reading or the voice reading the description), because creating the WebGPU session and compiling the shaders stalls the browser's GPU process for everyone — keeping the CPU as fallback, and returns 150 ADE20K classes, confidence per class and a mask.
6. **Voice guidance** speaks colours, levels, classes and control states through the browser's Web Speech API; no external speech service is called.

The live camera adds a torch with auto/on/off modes, and turns the current frame into a photo when the camera closes.

---

## Applications

- Assistive technology for blind and low-vision users
- Sensory substitution research
- Accessibility training: the **Training** mode offers three levels of geometric shapes to practise the tones
- On-device segmentation experiments in the browser

---

## What it does

| Feature | Description |
|---|---|
| Point tone | Plays the brightness under a finger or pointer as a musical note |
| Automatic reading | Sweeps the image by columns or rows, with auto-advance per block |
| Live camera | Analyses the camera frame live, controls the torch (auto/on/off) and keeps the frame as a photo |
| Voice guidance | Speaks colours, levels, classes, confidence and control states; spatial audio for position |
| Segmentation | SegNeXt with 150 ADE20K classes, mask, legend, confidence controls and an optional spoken description of the image |
| Training | Three levels of geometric shapes to practise reading tones and classes |
| AI Review (optional) | Sends a reduced copy to the vision endpoint you configure and reads the description back |

---

## Run locally

| Requirement | Needed for | How to check |
|---|---|---|
| Node.js 20.19+ (tested with Node 24) | dev server and build | `node --version` |
| npm 10+ | installing dependencies | `npm --version` |
| Modern browser (WebGPU optional) | running the app; loads on WASM/CPU first and upgrades to WebGPU when available | — |

```bash
git clone https://github.com/rafaelbr/handsight.git
cd handsight
npm ci
npm run dev        # http://localhost:5173
```

```bash
npm run build      # builds dist/
npm run preview    # serves dist/ at http://localhost:4173
npm run pwa        # build + preview
```

`npm run dev:net` exposes the dev server on the local network, for testing on a phone connected to the same Wi-Fi.

---

## Segmentation models

The app has one segmentation engine: **SegNeXt** (MSCAN + LightHamHead) with the 150 classes of ADE20K, running entirely in the browser.

The ONNX weights are not stored in the repository (they total 363 MB, and GitHub rejects files over 100 MB). Download them from the release [**models-v1**](https://github.com/rafaelbr/handsight/releases/tag/models-v1) and place each `model.onnx` at the path below.

| Backbone | Size | mIoU (ADE20K) | Role | Place at |
|---|---|---|---|---|
| MSCAN-T | 17 MB | 41.1 | fastest; CPU startup model and fallback without GPU | `public/models/segnext-mscan-t-ade20k/onnx/model.onnx` |
| MSCAN-S | 53 MB | 44.3 | default with a GPU (loaded after the CPU startup model) | `public/models/segnext-mscan-s-ade20k/onnx/model.onnx` |
| MSCAN-B | 106 MB | 48.5 | most precise of the light models | `public/models/segnext-mscan-b-ade20k/onnx/model.onnx` |
| MSCAN-L | 187 MB | 51.0 | most precise | `public/models/segnext-mscan-l-ade20k/onnx/model.onnx` |

Without the weights, the rest of the app works; only segmentation is unavailable. The live demo already includes **MSCAN-T** and **MSCAN-S**. As soon as the app opens, it downloads the weights (if they are not already cached) and loads the model into memory **on the CPU first**, before any picture is added; the stage and the voice announce when loading starts and when the model is ready. Only after the CPU model is ready and the first analysis has been answered on it does the app try WebGPU in the background: if the GPU accepts the model, later runs use it; otherwise the CPU model keeps working. Each heavy GPU step (session creation, shader warm-up) waits for a quiet window — no analysis running, no user interaction (pointer, keys, automatic reading, speech), and the page focused and visible for a moment (the native file picker blurs the page, so the upgrade pauses while a picture is being chosen) — so the upgrade never freezes the first picture or the app in the middle of use; if a request arrives during the warm-up, the status says the graphics acceleration is being prepared, it waits for the warm-up and is answered on the GPU.

---

## Install as an app (PWA)

Open the [demo](https://rafaelbr.github.io/handsight/) over HTTPS in Chrome and choose **Install app** (or **Add to Home screen**). Once installed, the app opens without the browser and works offline: the service worker caches the app shell and automatically stores the MSCAN-S and MSCAN-T weights. The photo you open stays in the page and is never cached.

A service worker only runs in a secure context (`https://` or `localhost`).

---

## Privacy

By default, nothing leaves your computer. There is no backend, no account and no telemetry.

- The image, the tone synthesis, the speech and the segmentation all run in the browser.
- The photo you open is never cached; it stays in the browser's memory.
- Model weights are served by the app itself.
- The only exception is the optional **AI Review**: a reduced copy of the image (longest side 768 px) is sent to the endpoint you configure, and only when you press **Analyse image**. An API key, if you set one, stays in `sessionStorage` and dies with the tab.

---

## Accessibility

The interface is built for screen readers and keyboard use, with sound and voice as the primary output. It has 44 px touch targets, visible focus, and controls that announce their state.

The app has no top header: the image takes the screen and the controls live on one compact remote, with the arrow pad on the left and a two-row grid of labelled buttons on the right. Functions that do not fit move to the **More** panel; on wide screens everything fits and More disappears. Voice, Segmentation, Quantization and External AI live only in Settings, each with a general switch at the top of its section. Each button keeps its accessible name and tooltip (`aria-label` and `title`).

Panels are full-screen modal dialogs: focus enters on open, Tab stays inside, the rest of the app becomes inert, and X or Escape closes the panel and returns focus to the opener. In Settings and Help, X or Escape on a section returns to its list, and on the list closes the panel. Language choices apply and close on touch. The arrow pad and the centre button no longer navigate panels: they stay with the image, the probe and Quadrants.

The accessibility review is documented in [`docs/acessibilidade.md`](docs/acessibilidade.md).

---

## Disclaimer

HandSight is an experimental assistive technology prototype. It is **not** a mobility aid and **not** a medical device. It does not replace a cane, a guide dog or any other mobility tool, and the live camera is not an obstacle detector. Never use HandSight to cross streets, navigate or detect obstacles.

---

## License

HandSight is released under the **Apache License 2.0**. See [`LICENSE`](LICENSE).

- **Code:** Apache-2.0.
- **SegNeXt models:** Apache-2.0 (Guo et al., *SegNeXt: Rethinking Convolutional Attention Design for Semantic Segmentation*, NeurIPS 2022).
- **Fonts:** self-hosted in `src/fonts/`; the brand font Squarish Sans CT SC is under the SIL Open Font License 1.1 (see [`src/fonts/OFL.txt`](src/fonts/OFL.txt)).
- **Test photograph** (`src/assets/canadian-rockies-river.jpg`, used by the development test pages, not bundled into the app): *Clouds over Mountains and River* by John De Leon, Pexels License (see [`IMAGE-CREDITS.md`](IMAGE-CREDITS.md)).

---

## Structure

```text
handsight/
├── index.html · vite.config.js · package.json
├── public/
│   ├── manifest.webmanifest   # installable PWA
│   ├── sw.js                  # service worker: app shell + model weights
│   ├── icons/                 # PWA and tab icons
│   └── models/                # place the .onnx files here (see above)
├── src/
│   ├── core/                  # audio, speech, geometry, languages, colour names
│   ├── features/              # camera, mask, reading, panels
│   ├── fonts/                 # self-hosted fonts
│   └── assets/                # initial photograph
└── docs/acessibilidade.md
```
