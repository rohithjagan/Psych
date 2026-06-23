import { useEffect, useRef, useState, useCallback } from 'react';
import { FaceLandmarker, ObjectDetector, FilesetResolver } from '@mediapipe/tasks-vision';

const R_IRIS_C = 468, L_IRIS_C = 473;
const R_INNER = 133, R_OUTER = 33, R_TOP = 159, R_BOT = 145;
const L_INNER = 362, L_OUTER = 263, L_TOP = 386, L_BOT = 374;

// ── Gaze spatial thresholds (tighter = more sensitive) ───────────────────────
// Iris must stay within [X_LO, X_HI] × [Y_LO, Y_HI] of the eye bounding box.
// Values closer to 0.5 shrink the safe zone → flags smaller off-screen glances.
const GAZE_X_LO = 0.35, GAZE_X_HI = 0.65, GAZE_Y_LO = 0.28, GAZE_Y_HI = 0.75;
const CONTRABAND = new Set(['cell phone', 'laptop', 'book', 'tv', 'remote']);

const GAZE_DEBOUNCE_MS = 2500;  // min ms between repeated gaze-away fires
const GAZE_SUSTAINED_MS = 350;   // ms off-screen before flagging (was 1000)
const FACE_DEBOUNCE_MS = 3000;
const FACE_SUSTAINED_MS = 500;
const DEVICE_DEBOUNCE_MS = 4000;
const INFER_INTERVAL_MS = 66;

const MEDIAPIPE_CDN = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm';

function eyeGazeRatio(lm, irisCIdx, innerIdx, outerIdx, topIdx, botIdx) {
  const iris = lm[irisCIdx], inner = lm[innerIdx], outer = lm[outerIdx];
  const top = lm[topIdx], bot = lm[botIdx];

  const xMin = Math.min(inner.x, outer.x), xMax = Math.max(inner.x, outer.x);
  const yMin = Math.min(top.y, bot.y), yMax = Math.max(top.y, bot.y);
  const eyeW = xMax - xMin, eyeH = yMax - yMin;

  if (eyeW < 0.005) return null;
  return { x: (iris.x - xMin) / eyeW, y: eyeH > 0.002 ? (iris.y - yMin) / eyeH : 0.5 };
}

export const useVisionSurveillance = ({ onGazeAway, onMultipleFaces, onDeviceDetected, enabled = true }) => {
  const [gazeStatus, setGazeStatus] = useState('loading');
  const [faceCount, setFaceCount] = useState(0);
  const [detectedObjects, setDetectedObjects] = useState([]);
  const [permissionDenied, setPermissionDenied] = useState(false);
  const [modelsReady, setModelsReady] = useState(false);

  const gazeAwayStartRef = useRef(null);
  const faceMultipleStartRef = useRef(null);
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const faceLandmarkerRef = useRef(null);
  const objectDetectorRef = useRef(null);
  const rafRef = useRef(null);
  const frameCounterRef = useRef(0);
  const lastInferRef = useRef(0);
  const inferringRef = useRef(false);
  const lastFaceResult = useRef({ gazeAway: false, faceCount: 0 });
  const lastDeviceResult = useRef([]);
  const lastGazeDebounce = useRef(0);
  const lastFaceDebounce = useRef(0);
  const lastDeviceDebounce = useRef({});

  const onGazeRef = useRef(onGazeAway);
  const onFaceRef = useRef(onMultipleFaces);
  const onDeviceRef = useRef(onDeviceDetected);
  useEffect(() => { onGazeRef.current = onGazeAway; }, [onGazeAway]);
  useEffect(() => { onFaceRef.current = onMultipleFaces; }, [onMultipleFaces]);
  useEffect(() => { onDeviceRef.current = onDeviceDetected; }, [onDeviceDetected]);

  const cleanup = useCallback(() => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    if (faceLandmarkerRef.current) { faceLandmarkerRef.current.close(); faceLandmarkerRef.current = null; }
    if (objectDetectorRef.current) { objectDetectorRef.current.close(); objectDetectorRef.current = null; }
    if (streamRef.current) streamRef.current.getTracks().forEach(t => t.stop());
    streamRef.current = null;
  }, []);

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;

    (async () => {
      try {
        const vision = await FilesetResolver.forVisionTasks(MEDIAPIPE_CDN);
        const [faceLandmarker, objectDetector] = await Promise.all([
          FaceLandmarker.createFromOptions(vision, {
            baseOptions: { modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task', delegate: 'CPU' },
            runningMode: 'IMAGE', numFaces: 4, outputFaceBlendshapes: false, outputFacialTransformationMatrixes: false,
          }),
          ObjectDetector.createFromOptions(vision, {
            baseOptions: { modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/object_detector/efficientdet_lite0/float16/1/efficientdet_lite0.tflite', delegate: 'CPU' },
            runningMode: 'IMAGE', scoreThreshold: 0.42, maxResults: 6,
          }),
        ]);

        if (cancelled) return;
        faceLandmarkerRef.current = faceLandmarker;
        objectDetectorRef.current = objectDetector;

        const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } }, audio: false });
        if (cancelled) { stream.getTracks().forEach(t => t.stop()); return; }
        streamRef.current = stream;

        const video = videoRef.current;
        if (video) { video.srcObject = stream; await video.play(); }
        setModelsReady(true);

        const loop = async () => {
          if (cancelled) return;
          if (!faceLandmarkerRef.current || !objectDetectorRef.current) { inferringRef.current = false; return; }
          rafRef.current = requestAnimationFrame(loop);

          const vid = videoRef.current;
          if (!vid || vid.readyState < 2) return;
          if (inferringRef.current) return;
          if (Date.now() - lastInferRef.current < INFER_INTERVAL_MS) return;

          lastInferRef.current = Date.now();
          inferringRef.current = true;
          frameCounterRef.current++;
          const isEven = frameCounterRef.current % 2 === 0;

          try {
            if (isEven) {
              const bitmap = await createImageBitmap(vid);
              const result = faceLandmarkerRef.current.detect(bitmap);
              bitmap.close();
              const faces = result?.faceLandmarks || [];
              let gazeAway = false;

              if (faces.length > 0) {
                const lm = faces[0];
                const rGaze = eyeGazeRatio(lm, R_IRIS_C, R_INNER, R_OUTER, R_TOP, R_BOT);
                const lGaze = eyeGazeRatio(lm, L_IRIS_C, L_INNER, L_OUTER, L_TOP, L_BOT);
                const rAway = rGaze && (rGaze.x < GAZE_X_LO || rGaze.x > GAZE_X_HI || rGaze.y < GAZE_Y_LO || rGaze.y > GAZE_Y_HI);
                const lAway = lGaze && (lGaze.x < GAZE_X_LO || lGaze.x > GAZE_X_HI || lGaze.y < GAZE_Y_LO || lGaze.y > GAZE_Y_HI);
                gazeAway = !!(rAway && lAway);
              }
              lastFaceResult.current = { gazeAway, faceCount: faces.length };
            } else {
              const bitmap = await createImageBitmap(vid);
              const result = objectDetectorRef.current.detect(bitmap);
              bitmap.close();
              lastDeviceResult.current = (result?.detections || [])
                .flatMap(d => d.categories)
                .filter(c => CONTRABAND.has(c.categoryName))
                .map(c => c.categoryName);
            }

            const { gazeAway, faceCount: fc } = lastFaceResult.current;
            const devices = [...new Set(lastDeviceResult.current)];

            setFaceCount(fc);
            setDetectedObjects(devices);

            const now = Date.now();
            if (fc === 0) {
              setGazeStatus('no_face');
              gazeAwayStartRef.current = null;
            } else if (gazeAway) {
              setGazeStatus('away');
              if (gazeAwayStartRef.current === null) gazeAwayStartRef.current = now;
              if (now - gazeAwayStartRef.current >= GAZE_SUSTAINED_MS && now - lastGazeDebounce.current > GAZE_DEBOUNCE_MS) {
                lastGazeDebounce.current = now;
                onGazeRef.current?.();
              }
            } else {
              setGazeStatus('focused');
              gazeAwayStartRef.current = null;
            }

            if (fc > 1) {
              if (faceMultipleStartRef.current === null) faceMultipleStartRef.current = now;
              if (now - faceMultipleStartRef.current >= FACE_SUSTAINED_MS && now - lastFaceDebounce.current > FACE_DEBOUNCE_MS) {
                lastFaceDebounce.current = now;

                // 🚨 FIX: Safely draw canvas
                let frameDataUrl = null;
                try {
                  const canvas = document.createElement('canvas');
                  canvas.width = vid.videoWidth || 640;
                  canvas.height = vid.videoHeight || 480;
                  const ctx = canvas.getContext('2d');
                  ctx.drawImage(vid, 0, 0, canvas.width, canvas.height);
                  frameDataUrl = canvas.toDataURL('image/jpeg', 0.5);
                } catch (err) { console.error("Snapshot error:", err); }

                onFaceRef.current?.(frameDataUrl);
              }
            } else {
              faceMultipleStartRef.current = null;
            }

            if (devices.length > 0) {
              devices.forEach(label => {
                if (now - (lastDeviceDebounce.current[label] || 0) > DEVICE_DEBOUNCE_MS) {
                  lastDeviceDebounce.current[label] = now;

                  // 🚨 FIX: Safely draw canvas
                  let frameDataUrl = null;
                  try {
                    const canvas = document.createElement('canvas');
                    canvas.width = vid.videoWidth || 640;
                    canvas.height = vid.videoHeight || 480;
                    const ctx = canvas.getContext('2d');
                    ctx.drawImage(vid, 0, 0, canvas.width, canvas.height);
                    frameDataUrl = canvas.toDataURL('image/jpeg', 0.5);
                  } catch (err) { console.error("Snapshot error:", err); }

                  onDeviceRef.current?.(label, frameDataUrl);
                }
              });
            }
          } catch (inferErr) { console.debug('Vision inference skipped:', inferErr.message); }
          inferringRef.current = false;
        };

        rafRef.current = requestAnimationFrame(loop);
      } catch (err) {
        if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') setPermissionDenied(true);
      }
    })();
    return () => { cancelled = true; cleanup(); };
  }, [enabled, cleanup]);

  return { gazeStatus, faceCount, detectedObjects, permissionDenied, modelsReady, videoRef };
};