// src/workers/visionWorker.js
// Runs entirely off the main thread.
// Receives ImageBitmap frames, alternates FaceLandmarker / ObjectDetector
// each frame to halve per-frame cost, then posts results back.

import { FaceLandmarker, ObjectDetector, FilesetResolver } from '@mediapipe/tasks-vision';

const MEDIAPIPE_CDN  = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm';
const CONTRABAND     = new Set(['cell phone', 'laptop', 'book', 'tv', 'remote']);
const GAZE_THRESH_X  = 0.28;
const GAZE_THRESH_Y  = 0.26;

// Iris / eye landmark indices
const L_IRIS      = [474, 475, 476, 477];
const R_IRIS      = [469, 470, 471, 472];
const L_EYE_OUTER = 362;
const L_EYE_INNER = 263;
const R_EYE_OUTER = 133;
const R_EYE_INNER = 33;

function irisDeviation(landmarks, irisIdx, outerIdx, innerIdx) {
  const iris  = irisIdx.map(i => landmarks[i]);
  const cx    = iris.reduce((s, p) => s + p.x, 0) / iris.length;
  const cy    = iris.reduce((s, p) => s + p.y, 0) / iris.length;
  const outer = landmarks[outerIdx];
  const inner = landmarks[innerIdx];
  const ew    = Math.abs(outer.x - inner.x);
  if (ew < 0.001) return { dx: 0, dy: 0 };
  return {
    dx: Math.abs(cx - (outer.x + inner.x) / 2) / ew,
    dy: Math.abs(cy - (outer.y + inner.y) / 2) / ew,
  };
}

// ── State ─────────────────────────────────────────────────────────────────────
let faceLandmarker   = null;
let objectDetector   = null;
let ready            = false;
let frameCounter     = 0;
let lastFaceResult   = { gazeAway: false, faceCount: 0 };
let lastDeviceResult = [];

// ── Init ──────────────────────────────────────────────────────────────────────
(async () => {
  try {
    const vision = await FilesetResolver.forVisionTasks(MEDIAPIPE_CDN);

    [faceLandmarker, objectDetector] = await Promise.all([
      FaceLandmarker.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath:
            'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task',
          delegate: 'GPU',
        },
        runningMode: 'IMAGE',   // IMAGE mode is faster for worker (no video timestamp management)
        numFaces: 4,
        outputFaceBlendshapes: false,
        outputFacialTransformationMatrixes: false,
      }),
      ObjectDetector.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath:
            'https://storage.googleapis.com/mediapipe-models/object_detector/efficientdet_lite0/float16/1/efficientdet_lite0.tflite',
          delegate: 'GPU',
        },
        runningMode: 'IMAGE',
        scoreThreshold: 0.40,
        maxResults: 8,
      }),
    ]);

    ready = true;
    self.postMessage({ type: 'ready' });
    console.log('[VisionWorker] Models loaded ✓');
  } catch (err) {
    self.postMessage({ type: 'error', message: err.message });
  }
})();

// ── Frame handler ─────────────────────────────────────────────────────────────
self.onmessage = (e) => {
  const { bitmap } = e.data;
  if (!ready || !bitmap) return;

  frameCounter++;
  const isEvenFrame = frameCounter % 2 === 0;

  // ── Even frames: Face detection + Gaze ──────────────────────────────────
  if (isEvenFrame) {
    try {
      const result = faceLandmarker.detect(bitmap);
      const faces  = result?.faceLandmarks || [];
      let gazeAway = false;

      if (faces.length > 0) {
        const lm   = faces[0];
        const lDev = irisDeviation(lm, L_IRIS, L_EYE_OUTER, L_EYE_INNER);
        const rDev = irisDeviation(lm, R_IRIS, R_EYE_OUTER, R_EYE_INNER);
        gazeAway   = lDev.dx > GAZE_THRESH_X || rDev.dx > GAZE_THRESH_X ||
                     lDev.dy > GAZE_THRESH_Y || rDev.dy > GAZE_THRESH_Y;
      }

      lastFaceResult = { gazeAway, faceCount: faces.length };
    } catch (_) { /* ok */ }
  }

  // ── Odd frames: Object detection ─────────────────────────────────────────
  if (!isEvenFrame) {
    try {
      const result = objectDetector.detect(bitmap);
      lastDeviceResult = (result?.detections || [])
        .flatMap(d => d.categories)
        .filter(c => CONTRABAND.has(c.categoryName) && c.score >= 0.40)
        .map(c => c.categoryName);
    } catch (_) { /* ok */ }
  }

  // Always post merged results from the latest known state of both models
  self.postMessage({
    type:       'result',
    gazeAway:   lastFaceResult.gazeAway,
    faceCount:  lastFaceResult.faceCount,
    devices:    [...new Set(lastDeviceResult)],
    frame:      frameCounter,
  });

  // Release the bitmap when done
  bitmap.close();
};
