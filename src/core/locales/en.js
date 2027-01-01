// English: the source language.
//
// Only the runtime messages live here. The UI text stays in the HTML and in the
// JS that writes to the DOM, because English is what those strings already are:
// the other locale files key their translations off them.
//
// An entry is a string with {placeholders}, or {one, other} when the wording
// depends on a count.

export default {
  code: "en",
  label: "English",
  short: "EN",
  htmlLang: "en",
  speechLang: "en-US",
  numberLocale: "en-US",

  // Texto da interface. Em inglês a chave e o valor sao o mesmo: o ingles ja
  // vive no HTML, e esta seccao existe para uma coisa so - os nomes que o JS
  // escreve no DOM (os aria-label das setas, que mudam com a camera). Sem ela
  // o text() nao encontraria a chave e o nome ficaria sem traduzir nos outros
  // idiomas.
  text: {
    "Theme": "Theme",
    "Press Training on the controls, or in More.": "Press Training on the controls, or in More.",
    "Press Reading on the controls, or in More.": "Press Reading on the controls, or in More.",
    "The arrow pad and the middle button no longer navigate panels: use touch, Tab and Enter, and the X or Escape to go back.": "The arrow pad and the middle button no longer navigate panels: use touch, Tab and Enter, and the X or Escape to go back.",
    "Touching a button opens its full-screen panel and puts the focus inside it. The X or Escape closes it and returns the focus to the opener; in Settings and Help, the X on a section returns to the list.": "Touching a button opens its full-screen panel and puts the focus inside it. The X or Escape closes it and returns the focus to the opener; in Settings and Help, the X on a section returns to the list.",
    "Open and close panels.": "Open and close panels.",
    "More lists only the functions that did not fit, plus the language and theme when they do not fit. Each button there does the same as its button on the controls; on a wide screen everything fits and More disappears.": "More lists only the functions that did not fit, plus the language and theme when they do not fit. Each button there does the same as its button on the controls; on a wide screen everything fits and More disappears.",
    "Open More for the missing functions.": "Open More for the missing functions.",
    "The arrows move blocks in Quadrants mode and stay off outside it; the middle button turns Quadrants on and off. With the camera open, the left arrow starts and stops live processing.": "The arrows move blocks in Quadrants mode and stay off outside it; the middle button turns Quadrants on and off. With the camera open, the left arrow starts and stops live processing.",
    "Use the arrow pad.": "Use the arrow pad.",
    "All controls live in one place: the arrow pad and a grid of buttons. Functions that do not fit move to More. Voice, Segmentation, Quantization and External AI live in Settings, each with its own switch.": "All controls live in one place: the arrow pad and a grid of buttons. Functions that do not fit move to More. Voice, Segmentation, Quantization and External AI live in Settings, each with its own switch.",
    "The controls and More": "The controls and More",
    "The Help button opens a quick guide with a list of all the functions.": "The Help button opens a quick guide with a list of all the functions.",
    "Press Camera: the live camera opens and processes what it sees. Press Camera again to close it and keep the picture. The camera is optional — with no camera or permission, HandSight tells you and the photo options keep working.": "Press Camera: the live camera opens and processes what it sees. Press Camera again to close it and keep the picture. The camera is optional — with no camera or permission, HandSight tells you and the photo options keep working.",
    "The simulated sensor output: the reference image reduced to the chosen brightness levels and smoothed by the median filter, updated whenever the settings or the image change. With Quantization off, this panel shows the untouched photograph instead. With Colourise on, every level carries the real colour of that part of the photograph; with Colourise off, the panel is gray levels only. Press and hold on the image to hear the brightness level under the pointer as a musical note: level 1, the darkest, plays C (do), then D (re), E (mi) and so on up the scale. Drag to glide between notes; release to stop. With this panel focused, the arrow keys move between blocks while Quadrants is on. With Spatial audio on, the note also moves to the side that matches the position of the probe on this panel. The Automatic reading switch plays the same notes by itself, on the selected block or on the whole picture: in line mode the probe sweeps the area row by row, one kernel high per line with a short pause between lines, at the speed set in the settings; in column mode a centred strip is split into equally spaced columns and all the probes descend together.": "The simulated sensor output: the reference image reduced to the chosen brightness levels and smoothed by the median filter, updated whenever the settings or the image change. With Quantization off, this panel shows the untouched photograph instead. With Colourise on, every level carries the real colour of that part of the photograph; with Colourise off, the panel is gray levels only. Press and hold on the image to hear the brightness level under the pointer as a musical note: level 1, the darkest, plays C (do), then D (re), E (mi) and so on up the scale. Drag to glide between notes; release to stop. With this panel focused, the arrow keys move between blocks while Quadrants is on. With Spatial audio on, the note also moves to the side that matches the position of the probe on this panel. The Automatic reading switch plays the same notes by itself, on the selected block or on the whole picture: in line mode the probe sweeps the area row by row, one kernel high per line with a short pause between lines, at the speed set in the settings; in column mode a centred strip is split into equally spaced columns and all the probes descend together.",
    "Choose a subject by touch. The X on a subject returns to this list; the X on this list, or Escape, closes Help.": "Choose a subject by touch. The X on a subject returns to this list; the X on this list, or Escape, closes Help.",
    "Choose a section by touch. The X on a section returns to this list; the X on this list, or Escape, closes Settings.": "Choose a section by touch. The X on a section returns to this list; the X on this list, or Escape, closes Settings.",
    "Choose a language by touch: the choice is applied at once and this panel closes. The X or Escape closes it without changing anything.": "Choose a language by touch: the choice is applied at once and this panel closes. The X or Escape closes it without changing anything.",
    "Functions that did not fit on the controls. The X or Escape closes this panel.": "Functions that did not fit on the controls. The X or Escape closes this panel.",
    "More controls": "More controls",
    "More": "More",
    "Move selection left": "Move selection left",
    "Start live processing": "Start live processing",
    "Stop live processing": "Stop live processing",
    // The name of an arrow follows the job it has right now: out of the
    // quadrant mode the arrow moves the probe, and that is what the name has
    // to say.
    "Move probe up": "Move probe up",
    "Move probe down": "Move probe down",
    "Move probe left": "Move probe left",
    "Move probe right": "Move probe right",
    // And the arrows that have no job: the name says why.
    "Not available with the camera on": "Not available with the camera on",
    // The camera button changes the name of its next action, so the screen
    // reader says what the tap will do.
    "Open camera": "Open camera",
    "Capture image": "Capture image",
    // The welcome Back button writes its own name, so the source language needs
    // the key here too — otherwise English reports it as missing.
    "Back": "Back",
    // The actions of the buttons: what the tap DOES (the screen reader says
    // the button's name, the app says what the tap does).
    "Add image": "Add image",
    "Up": "Up",
    "Down": "Down",
    "Left": "Left",
    "Right": "Right",
    // The welcome writes the names of its main button as the pages change.
    "Start": "Start",
    "Continue": "Continue",
    "Enter HandSight": "Enter HandSight",
    "Close": "Close",
    // The labels of the reading estimate are written by the JS, so they need
    // an entry here for the walk over the DOM to leave them alone.
    "Per block": "Per block",
    // The training mode: the dock button, the panel and the names the arrows
    // carry while it is on.
    "Training": "Training",
    "Training mode": "Training mode",
    // The names of the Settings sections: they are interface text written by
    // the JS (the list of sections is built at run time), so they need an
    // entry here too - otherwise English reports them as missing.
    "Display": "Display",
    "Help: display": "Help: display",
    "Display.": "Display.",
    "Screen fill makes the picture and the live camera cover the whole canvas, cropping the excess at the edges instead of leaving bands around them. It is on by default. The grid, the probe and the automatic reading keep working on exactly the same parts of the picture. Off shows the whole picture fitted inside the canvas. The choice is saved for the next visit.": "Screen fill makes the picture and the live camera cover the whole canvas, cropping the excess at the edges instead of leaving bands around them. It is on by default. The grid, the probe and the automatic reading keep working on exactly the same parts of the picture. Off shows the whole picture fitted inside the canvas. The choice is saved for the next visit.",
    "Screen fill": "Screen fill",
    "When on, the picture and the live camera cover the whole canvas: they are enlarged until both sides fill the stage, and the excess is cropped at the edges. When off, the whole picture is fitted inside the canvas with bands around it. It is on by default, applies to the still image and to the camera, and the choice is saved for the next visit.": "When on, the picture and the live camera cover the whole canvas: they are enlarged until both sides fill the stage, and the excess is cropped at the edges. When off, the whole picture is fitted inside the canvas with bands around it. It is on by default, applies to the still image and to the camera, and the choice is saved for the next visit.",
    "On by default. Applies to the picture and to the live camera. The choice stays saved for the next visit.": "On by default. Applies to the picture and to the live camera. The choice stays saved for the next visit.",
    "Quantization": "Quantization",
    "Segmentation": "Segmentation",
    "Reading": "Reading",
    "Voice": "Voice",
    "External AI": "External AI",
    "Level": "Level",
    "Picture": "Picture",
    "Levels": "Levels",
    "Beginner": "Beginner",
    "Intermediate": "Intermediate",
    "Advanced": "Advanced",
    "Previous training picture": "Previous training picture",
    "Next training picture": "Next training picture",
    "Harder training level": "Harder training level",
    "Easier training level": "Easier training level",
    "Left and right change the picture. Up and down change the difficulty.":
      "Left and right change the picture. Up and down change the difficulty.",
    // The names of the regions: they are the aria-labels of the groups, and
    // they come from the HTML and from the JS. English needs the key here so
    // that the walk over the DOM leaves them alone.
    "Image controls": "Image controls",
    "Directional controls": "Directional controls",
    "Functions": "Functions",
    "Settings sections": "Settings sections",
    "Help subjects": "Help subjects",
    "Help: training": "Help: training",
    "Segmentation legend": "Segmentation legend",
    // The empty stage instruction.
    "No picture yet": "No picture yet",
    "Press Image in the menu or Camera to add a picture. Open Help for details.": "Press Image in the menu or Camera to add a picture. Open Help for details.",
  },

  msg: {
    "doc.title": "HandSight",

    // The torch: the button's name, the three states and the two messages
    // that say why the light changed.
    "torch.label": "Torch: {state}",
    "torch.stateAuto": "automatic",
    "torch.stateOn": "always on",
    "torch.stateOff": "off",
    "torch.unsupported": "Torch: this device has no torch",
    "torch.dark": "Dark scene: torch on",
    "torch.light": "Enough light: torch off",

    // Status line
    "status.processing": "Processing...",
    "status.corsImage": "That image cannot be read (CORS)",
    "status.notImage": "That file is not an image",
    "status.imageReadFailed": "Could not read that image",
    "status.fileReadFailed": "Could not read that file",
    "status.invalidUrl": "Please enter a valid URL!",
    "status.httpUrlOnly": "Please enter an http(s) image URL",
    "status.urlLoaded": "Image loaded from URL",
    "status.urlCors": "Error: external image does not allow CORS!",
    "status.fileLoaded": "Image loaded",
    "status.filePasted": "Image pasted",
    "status.audioUnavailable": "Audio is not available in this browser",
    "status.audioWaking": "The sound is waking up…",

    // Source
    "source.loading": "Loading…",

    // Camera
    "camera.on":
      "Live camera on. The processing runs on every frame; close it to keep the picture.",
    "camera.opening": "Opening the camera…",
    "camera.captured": "Picture taken. Processing it again, from the start.",
    "camera.blurryRetry": "Blurry image. Taking another photo.",
    "camera.capturedBlurry":
      "Picture taken, but it may be blurry. I used the sharpest of the 5.",
    "camera.closed": "Camera closed. No picture was saved.",
    "camera.error": "The camera could not be started.",
    "camera.notice.none":
      "No camera was found on this device. You can still use a photo: tap Image, drag a file into the window or paste with Ctrl+V.",
    "camera.notice.denied":
      "Camera permission denied. Open this site's camera permission in the browser settings, allow it and tap Camera again.",
    "camera.notice.unsupported":
      "This browser or connection cannot use the camera. The camera needs HTTPS or localhost and a compatible browser.",
    "camera.notice.busy":
      "The camera could not be started. Another app may be using it; close it and tap Camera again.",
    "camera.sim":
      "No camera on this device. A simulated camera is running instead: the picture is a drawing, not the room. Close it to keep the picture.",
    "camera.simLabel": "SIM",
    "camera.liveLabel": "LIVE",
    "camera.liveFx.on":
      "Live filter and segmentation on — {fps} frames per second, at {w}×{h}.",
    "camera.liveFx.off": "Live processing off.",
    "camera.liveFx.label": "LIVE · {fps} f/s",

    // AI review (user-configured OpenAI-compatible endpoint)
    "ai.keySaved": "Key kept in this browser",
    "ai.keyCleared": "Key cleared from this browser",
    "ai.endpointMissing": "Fill in the endpoint address of the AI service.",
    "ai.modelMissing": "Fill in the model name.",
    "ai.extraInvalid": "The advanced JSON must be a valid object.",
    "ai.authFailed": "The service refused the key. Check the key, or leave it empty for a local server.",
    "ai.notFound": "The endpoint or model was not found. Check the address and the model name.",
    "ai.cors": "The network refused the request. The endpoint may not allow calls from the browser (CORS) — use another endpoint or a proxy of your own.",
    "ai.working": "Analysing the image with AI… this can take a while",
    "ai.rateLimit": "The AI is busy, try again in a few seconds",
    "ai.failed": "The analysis failed",
    "ai.parseFailed": "The AI answered in a format that could not be read",
    "ai.empty": "The AI found no regions to draw",
    "ai.retrying": "The AI thought too long and left no answer — trying again with more room…",
    "ai.unstable": "The AI is unstable, trying again",
    "ai.timeout": "The AI did not answer in two minutes - the request was cancelled. Try again, or use a faster endpoint.",
    "ai.done": "Analysis ready",
    "ai.noImage": "No image to analyse",
    "ai.noDescription": "The AI gave no description",
    "ai.region": "Region",

    // Segmentation engine (SegNeXt) and the AI review
    "segnext.loading": "Loading the segmentation model…",
    "segnext.modelLoading": "Loading the segmentation model…",
    "segnext.downloading": "Downloading the segmentation model:",
    "segnext.done": "Segmentation mask ready",
    "segnext.modelLoaded": "Segmentation model loaded.",
    "segnext.failed": "The segmentation model failed",
    "segnext.gpuLost":
      "This device's GPU failed. The analysis continues on the CPU, with the lighter model; the next visit tries the GPU again.",
    "segnext.modelMissing":
      "The model is not available. Connect to the network and reload the page; once loaded it stays cached.",
    "segnext.backbone.note":
      "{name}: {mb} MB, about {miou} mIoU on ADE20K. Every backbone loads as soon as the app opens and then stays cached; changing it analyses the photograph again.",
    // The language card: the row picked and the confirmation.
    "lang.set": "The language is now {name}.",
"segnext.backbone.help": "The segmentation model backbone (now: {name}). Changing it reloads the model and analyses the photograph again.",

    // The training mode: the pictures made of shapes, and the levels.
    "train.on": "Training mode on.",
    "train.off": "Training mode off.",
    "train.live.changed":
      "Training: {level}, picture {image} of {total}.",
    "train.arrow.state":
      "Training picture {image} of {total}, {level} level.",
    "ai.modelSaved": "Model switched",

    // Theme and language buttons
    "theme.toLight": "Switch to light theme",
    "theme.toDark": "Switch to dark theme",

    // Spoken guidance
    "speech.quadrant": "Quadrant {n}",
    "speech.quadrantDeselected": "Quadrant deselected",
    "speech.level": "Level {n}",
    "speech.rate.valuetext": "{value} times normal speed",
    // The tone volume
    "tone.volume.valuetext": "{value}% of the tone volume",
    // The voice volume
    "voice.volume.valuetext": "{value}% of the voice volume",
    // The splash waits for the segmentation model
    "splash.loading": "LOADING",

    // What the app says that the screen reader cannot know
    "control.on": "on",
    "control.off": "off",
    "control.on.f": "on",
    "control.off.f": "off",
    "control.panel": "{name} panel.",
    "control.main": "Main screen.",
    "control.extra.live": "live",

    // Grid
    "grid.valuetext.single": "1 block, no division",
    "grid.valuetext.many": "{n} blocks, {cols} columns by {rows} rows",
    "grid.cell.selected":
      "Block {i} of {total}: column {col}, row {row}. Selected.",
    "grid.cell.idle":
      "Block {i} of {total}: column {col}, row {row}. Activate to enlarge this block.",
    "grid.canvasB": "HandSight perception simulation",
    "grid.canvasBCrop":
      "HandSight perception simulation, enlarged block {i} of {total}, column {col}, row {row}",
    // Automatic reading
    "scan.badge": "AUTO · {speed} px/s",
    "scan.hint.stop": "Esc to stop",
    "scan.live.readingBlock":
      "Reading block {n} of {total} at {speed} pixels per second.",
    "scan.live.readingBlockColumns":
      "Reading block {n} of {total} in columns, at {speed} pixels per second.",
    "scan.live.readingImage":
      "Reading the whole image at {speed} pixels per second.",
    "scan.live.readingImageColumns":
      "Reading the whole image in {n} columns at once, at {speed} pixels per second.",
    "scan.live.imageFinished": "Image finished.",
    "scan.live.columns": "{n} columns sounding at once.",
    "scan.live.nextBlock": "Block finished. Next block.",
    "scan.live.looping": "Reading again.",
    "scan.live.allRead": "All blocks read.",
    "scan.live.blockFinished":
      "Block finished. Select a block to start listening again.",
    "scan.live.onNoImage":
      "Reading on. Load an image to hear it.",
    "scan.live.onSpeed": "Reading on, {speed} pixels per second.",
    "scan.live.on": "Reading on.",
    "scan.live.readingLive":
      "Reading the live frame: {n} columns descending together, at {speed} pixels per second.",
    "scan.live.liveNeedsColumns":
      "With the live camera, the automatic reading needs Column mode.",
    "scan.live.off": "Reading off.",
    "scan.est.all": {
      one: "All {n} block",
      other: "All {n} blocks",
    },
    "scan.est.block": "Per block",
    "scan.est.image": "Whole image",
    "scan.probes.valuetext": "{n} probes",
    "scan.width.valuetext": {
      one: "{n} quadrant wide, of {total}",
      other: "{n} quadrants wide, of {total}",
    },
    "scan.notelength.valuetext": "{value} milliseconds",
    "scan.speed.valuetext": "{speed} pixels per second",
    "scan.step.valuetext": "{value}%",
    "scan.time.seconds": "≈ {n} s",
    "scan.time.minutes": "≈ {n} min",
    "scan.time.minutesSeconds": "≈ {n} min {m} s",
    "scan.time.hours": "≈ {n} h",
    "scan.time.hoursMinutes": "≈ {n} h {m} min",
    "scan.time.none": "—",

    // Segmentation
    "seg.classFallback": "class {n}",
    "status.segFailed":
      "Segmentation failed. Check your connection and try again.",
    "seg.minArea.valuetext": "{value} of the image",
    "seg.confidence.valuetext": "{value} percent prediction confidence",
    "seg.legend.empty": "No segmentation yet.",
    "seg.legend.title": "Legend · {dataset}",
    "seg.legend.class": "Class",
    "seg.legend.area": "Area",
    "seg.legend.confidence": "Confidence",
    "seg.legend.cellArea": "Area: {value}",
    "seg.legend.cellConfidence": "Average confidence: {value}",
    "seg.legend.confidenceNone": "Confidence unavailable",
    "seg.legend.noteHidden": {
      one: "{n} small class hidden below {threshold}.",
      other: "{n} small classes hidden below {threshold}.",
    },
    "seg.legend.noteAll": "All detected classes meet the minimum area.",
    "seg.legend.noteConfidenceMeaning":
      "Class confidence is the average predicted probability.",
    "seg.legend.noteConfidence": {
      one: "{n} class hidden below {threshold}% confidence.",
      other: "{n} classes hidden below {threshold}% confidence.",
    },
    "seg.legend.rowHiddenArea": "Hidden: the class covers less than the minimum area.",
    "seg.legend.rowHiddenConfidence":
      "Hidden: the model is not confident enough about this class.",
    "seg.legend.rowHiddenBoth":
      "Hidden: the class covers less than the minimum area and the model is not confident enough about it.",
    "seg.describe.image": {
      one: "In the image there is {list}.",
      other: "In the image there are {list}.",
    },
    "seg.probe.suffix": "percent confidence",

    // The models, saved for offline use
    "seg.offline.ready": "The models are saved. The app segments without a connection.",
    "seg.offline.partial": "Saved: {saved}. Still missing: {missing}.",
    "seg.offline.half": "The download of {name} stopped halfway.",
    "seg.offline.none": "No model saved yet.",
    "seg.offline.unsupported":
      "The models come with the installation. Open the installed app to segment without a connection.",
    "seg.offline.saving": "Saving {name} — {done} of {total} MB.",
    "seg.offline.error": "Could not save the model: {error}",
    "seg.offline.noSpace": "Not enough space on the device: {need} MB are needed.",
    "seg.offline.starting": "Saving the models for offline use…",

    // Local review of the segmentation mask
  },
};
