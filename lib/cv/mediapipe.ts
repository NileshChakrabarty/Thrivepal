'use client';
// Lazy MediaPipe loaders — only on camera screens (keeps them off every other page). Models from Google's CDN.
import type { FaceLandmarker, ImageSegmenter } from '@mediapipe/tasks-vision';

const WASM = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.2.3/wasm';
const FACE_MODEL = 'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task';
const SEG_MODEL = 'https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_multiclass_256x256/float32/latest/selfie_multiclass_256x256.tflite';

let face: Promise<FaceLandmarker | null> | null = null;
let faceImage: Promise<FaceLandmarker | null> | null = null;
let seg: Promise<ImageSegmenter | null> | null = null;

async function fileset() {
  const { FilesetResolver } = await import('@mediapipe/tasks-vision');
  return FilesetResolver.forVisionTasks(WASM);
}

export function getFaceLandmarker(): Promise<FaceLandmarker | null> {
  if (!face) {
    face = (async () => {
      try {
        const { FaceLandmarker } = await import('@mediapipe/tasks-vision');
        const fs = await fileset();
        return await FaceLandmarker.createFromOptions(fs, { baseOptions: { modelAssetPath: FACE_MODEL, delegate: 'GPU' }, runningMode: 'VIDEO', numFaces: 1 });
      } catch {
        return null;
      }
    })();
  }
  return face;
}

/** The same face model for a still picture (an uploaded photo). */
export function getFaceLandmarkerForImages(): Promise<FaceLandmarker | null> {
  if (!faceImage) {
    faceImage = (async () => {
      try {
        const { FaceLandmarker } = await import('@mediapipe/tasks-vision');
        const fs = await fileset();
        return await FaceLandmarker.createFromOptions(fs, { baseOptions: { modelAssetPath: FACE_MODEL }, runningMode: 'IMAGE', numFaces: 1 });
      } catch {
        return null;
      }
    })();
  }
  return faceImage;
}

export function getSegmenter(): Promise<ImageSegmenter | null> {
  if (!seg) {
    seg = (async () => {
      try {
        const { ImageSegmenter } = await import('@mediapipe/tasks-vision');
        const fs = await fileset();
        return await ImageSegmenter.createFromOptions(fs, { baseOptions: { modelAssetPath: SEG_MODEL }, runningMode: 'IMAGE', outputCategoryMask: true, outputConfidenceMasks: false });
      } catch {
        return null;
      }
    })();
  }
  return seg;
}

/** Landmark indices used for pose + alignment: forehead, chin, cheeks, nose tip, outer eyes. */
export const KEY_POINTS = [10, 152, 234, 454, 1, 33, 263];

export interface Pose { yaw: number; pitch: number; faceHeight: number; points: number[] }

export function poseFromLandmarks(lm: { x: number; y: number }[]): Pose {
  const [fh, chin, cl, cr, nose] = [lm[10], lm[152], lm[234], lm[454], lm[1]];
  const width = Math.max(1e-3, cr.x - cl.x);
  const yaw = ((nose.x - (cl.x + cr.x) / 2) / width) * 120; // ≈ degrees
  const height = Math.max(1e-3, chin.y - fh.y);
  const pitch = ((nose.y - (fh.y + chin.y) / 2) / height) * 120 - 10;
  const points = KEY_POINTS.flatMap((i) => [lm[i].x, lm[i].y]);
  return { yaw, pitch, faceHeight: height, points };
}
