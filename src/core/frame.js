// Geometry of the picture inside the canvas.
//
// The picture is never rotated. A photo keeps its own shape, and so does the
// grid of blocks drawn over it. What adapts is the canvas: it takes the shape
// of the space the screen gives it — portrait on a phone held upright, a wide
// panorama on a desktop — and the picture is fitted inside it, whole, without
// distortion, without cropping and without being forced into a fixed size.
//
// Two sizes are in play:
//
//   the frame  the processing resolution: the photo's own pixels, capped so
//              the filters stay quick. Every measurement in the app (the
//              probe, the grid, the sweep, the mask) is in frame pixels.
//   the rect   where the frame sits inside the canvas, in CSS pixels. It is
//              the biggest box with the shape of the photo that fits in the
//              canvas, centred.

export const REFERENCE_WIDTH = 320;
export const REFERENCE_HEIGHT = 240;

// The processing resolution follows the photo, capped so a 12 megapixel
// camera does not turn every slider into a pause. The caps are deliberately
// strict, and stricter than Full HD: a big camera photo is already small when
// it arrives, so the filters have far fewer pixels to chew and the picture
// shows up quickly. What is lost in resolution is regained when the picture is
// drawn: the frame is scaled up to fill the canvas, and it is a posterised,
// smoothed image anyway.
export const MAX_FRAME_SIDE = 1600;
export const MAX_FRAME_PIXELS = 1000000;

// The live state of the frame. Everything that measures the picture reads it.
export const frame = {
  width: REFERENCE_WIDTH,
  height: REFERENCE_HEIGHT,
  // Linear scale against the historical 320 x 240 sensor. The feel parameters
  // (the median kernel, the sweep speed) were written for that size, so they
  // are multiplied by it to keep the same look and the same timing.
  scale: 1,
};

// The size the picture takes on the screen: the frame's own size. The picture
// is never turned; the canvas fits it as it is.
export function displaySize() {
  return { width: frame.width, height: frame.height };
}

// A point of the frame becomes a point of the picture as it is shown.
//
// The region is the part of the frame on the screen: the whole picture, or
// the enlarged block. u runs along the width of the screen and v along its
// height, both from 0 to 1.
export function framePointToDisplay(x, y, region) {
  return {
    u: (x - region.sx) / region.sw,
    v: (y - region.sy) / region.sh,
  };
}

// The other way round: a point of the screen becomes a point of the frame.
export function displayPointToFrame(u, v, region) {
  return {
    x: region.sx + u * region.sw,
    y: region.sy + v * region.sh,
  };
}

// The size the photo is processed at: its own proportions, capped.
export function computeFrameSize(sourceWidth, sourceHeight) {
  const width = Math.max(1, Math.round(sourceWidth));
  const height = Math.max(1, Math.round(sourceHeight));
  const side = Math.max(width, height);
  const pixels = width * height;

  let factor = 1;
  if (side > MAX_FRAME_SIDE) factor = MAX_FRAME_SIDE / side;
  if (pixels * factor * factor > MAX_FRAME_PIXELS) {
    factor = Math.sqrt(MAX_FRAME_PIXELS / pixels);
  }

  return {
    width: Math.max(1, Math.round(width * factor)),
    height: Math.max(1, Math.round(height * factor)),
  };
}

export function setFrameSize(width, height) {
  frame.width = Math.max(1, width);
  frame.height = Math.max(1, height);
  frame.scale = frame.width / REFERENCE_WIDTH;
}

export function frameAspect() {
  return frame.width / frame.height;
}

// The kernel written for the 320 x 240 sensor, scaled to the frame so the
// smoothing keeps the same size relative to the picture.
export function effectiveKernel(kernel) {
  return Math.max(1, Math.round(kernel * frame.scale));
}

// The biggest box with the given aspect that fits in the box, centred.
export function fitBox(boxWidth, boxHeight, aspect) {
  if (!boxWidth || !boxHeight || !Number.isFinite(aspect) || aspect <= 0) {
    return { x: 0, y: 0, width: 0, height: 0 };
  }

  let width = boxWidth;
  let height = width / aspect;
  if (height > boxHeight) {
    height = boxHeight;
    width = height * aspect;
  }

  return {
    x: (boxWidth - width) / 2,
    y: (boxHeight - height) / 2,
    width,
    height,
  };
}
