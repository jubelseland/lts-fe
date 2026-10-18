export type FaceBox = {
  x: number;
  y: number;
  width: number;
  height: number;
  score: number;
};

export type FaceDetectorHandle = {
  detect: (video: HTMLVideoElement, timestampMs: number) => Promise<FaceBox[]>;
  close: () => void;
};

type CoverLayout = {
  rect: DOMRect;
  vw: number;
  vh: number;
  contentW: number;
  contentH: number;
  offsetX: number;
  offsetY: number;
};

const MEDIAPIPE_VERSION = "1.0.1";
const MEDIAPIPE_WASM = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${MEDIAPIPE_VERSION}/wasm`;
const FACE_MODEL =
  "https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite";

let sharedDetector: Promise<FaceDetectorHandle | null> | null = null;

export function getSharedFaceDetector(): Promise<FaceDetectorHandle | null> {
  if (!sharedDetector) {
    sharedDetector = createFaceOnlyDetector();
  }
  return sharedDetector;
}

async function createFaceOnlyDetector(): Promise<FaceDetectorHandle | null> {
  if (typeof window === "undefined") return null;

  const mediapipe = await loadMediaPipeDetector();
  if (mediapipe) return mediapipe;

  return loadNativeFaceDetector();
}

type MediaPipeModule = {
  FaceDetector: {
    createFromOptions: (
      wasmFileset: unknown,
      options: Record<string, unknown>,
    ) => Promise<{
      detectForVideo: (
        video: HTMLVideoElement,
        timestamp: number,
      ) => {
        detections: Array<{
          boundingBox?: {
            originX: number;
            originY: number;
            width: number;
            height: number;
          };
          categories?: Array<{ score: number }>;
        }>;
      };
      close: () => void;
    }>;
  };
  FilesetResolver: {
    forVisionTasks: (basePath: string) => Promise<unknown>;
  };
};

async function loadMediaPipeDetector(): Promise<FaceDetectorHandle | null> {
  try {
    // Runtime CDN import — keep this out of the Next/Turbopack graph.
    const dynamicImport = new Function(
      "url",
      "return import(url)",
    ) as (url: string) => Promise<MediaPipeModule>;
    const vision = await dynamicImport(
      `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${MEDIAPIPE_VERSION}/vision_bundle.mjs`,
    );
    const fileset = await vision.FilesetResolver.forVisionTasks(MEDIAPIPE_WASM);

    const create = async (delegate: "GPU" | "CPU") =>
      vision.FaceDetector.createFromOptions(fileset, {
        baseOptions: {
          modelAssetPath: FACE_MODEL,
          delegate,
        },
        runningMode: "VIDEO",
        minDetectionConfidence: 0.62,
        minSuppressionThreshold: 0.3,
      });

    const detector = await create("GPU").catch(() => create("CPU"));
    let lastTimestamp = 0;

    return {
      detect: async (video, timestampMs) => {
        const ts = Math.max(timestampMs, lastTimestamp + 1);
        lastTimestamp = ts;
        const result = detector.detectForVideo(video, ts);
        return (result.detections ?? [])
          .map((detection) =>
            toFaceBox(
              detection.boundingBox,
              detection.categories?.[0]?.score ?? 0,
              video,
            ),
          )
          .filter((box): box is FaceBox => Boolean(box));
      },
      close: () => {
        detector.close();
      },
    };
  } catch (error) {
    console.warn("[face-detect] MediaPipe unavailable:", error);
    return null;
  }
}

function loadNativeFaceDetector(): FaceDetectorHandle | null {
  const Detector = (
    window as Window & {
      FaceDetector?: new (options: {
        fastMode: boolean;
        maxDetectedFaces: number;
      }) => {
        detect: (
          image: HTMLVideoElement,
        ) => Promise<{ boundingBox: DOMRectReadOnly }[]>;
      };
    }
  ).FaceDetector;

  if (!Detector) return null;

  try {
    const detector = new Detector({ fastMode: true, maxDetectedFaces: 1 });
    return {
      detect: async (video) => {
        const faces = await detector.detect(video);
        return faces
          .map((face) =>
            toFaceBox(
              {
                originX: face.boundingBox.x,
                originY: face.boundingBox.y,
                width: face.boundingBox.width,
                height: face.boundingBox.height,
              },
              1,
              video,
            ),
          )
          .filter((box): box is FaceBox => Boolean(box));
      },
      close: () => undefined,
    };
  } catch {
    return null;
  }
}

function toFaceBox(
  box:
    | {
        originX?: number;
        originY?: number;
        x?: number;
        y?: number;
        width: number;
        height: number;
      }
    | undefined,
  score: number,
  video: HTMLVideoElement,
): FaceBox | null {
  if (!box) return null;
  let x = box.originX ?? box.x ?? 0;
  let y = box.originY ?? box.y ?? 0;
  let width = box.width;
  let height = box.height;

  if (width <= 1.2 && height <= 1.2) {
    x *= video.videoWidth;
    y *= video.videoHeight;
    width *= video.videoWidth;
    height *= video.videoHeight;
  }

  if (width < 8 || height < 8) return null;

  return { x, y, width, height, score };
}

export function isGoodFaceInGuide(
  box: FaceBox,
  video: HTMLVideoElement,
  guide: HTMLElement,
  mirrored = true,
): boolean {
  if (box.score < 0.5) return false;

  const screenBox = videoBoxToScreenRect(video, box, mirrored);
  const guideRect = guide.getBoundingClientRect();
  if (!screenBox || guideRect.width < 8 || guideRect.height < 8) return false;

  const overlap = intersectionArea(screenBox, guideRect);
  const faceArea = screenBox.width * screenBox.height;
  const guideArea = guideRect.width * guideRect.height;
  if (faceArea <= 0 || guideArea <= 0) return false;

  const faceInside = overlap / faceArea;
  const fill = faceArea / guideArea;
  const centerX = screenBox.left + screenBox.width / 2;
  const centerY = screenBox.top + screenBox.height / 2;
  const padX = guideRect.width * 0.12;
  const padY = guideRect.height * 0.1;

  return (
    faceInside >= 0.58 &&
    fill >= 0.2 &&
    fill <= 1.45 &&
    centerX >= guideRect.left + padX &&
    centerX <= guideRect.right - padX &&
    centerY >= guideRect.top + padY &&
    centerY <= guideRect.bottom - padY
  );
}

export function hasGoodFace(
  boxes: FaceBox[],
  video: HTMLVideoElement,
  guide: HTMLElement | null,
  mirrored = true,
): boolean {
  if (!guide || boxes.length === 0) return false;
  return boxes.some((box) => isGoodFaceInGuide(box, video, guide, mirrored));
}

export function detectStructuredFaceInGuide(
  video: HTMLVideoElement,
  guide: HTMLElement | DOMRect,
  mirrored = true,
): boolean {
  const rect =
    guide instanceof HTMLElement ? guide.getBoundingClientRect() : guide;
  const source = screenRectToVideoBox(video, rect, mirrored);
  if (!source || source.width < 24 || source.height < 24) return false;

  const canvas = getStructureCanvas();
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return false;

  const width = canvas.width;
  const height = canvas.height;
  ctx.drawImage(
    video,
    source.x,
    source.y,
    source.width,
    source.height,
    0,
    0,
    width,
    height,
  );

  const { data } = ctx.getImageData(0, 0, width, height);
  const full = regionStats(data, width, 0, 0, width, height);
  if (full.count === 0) return false;

  const skinRatio = full.skin / full.count;
  if (skinRatio < 0.24 || skinRatio > 0.78) return false;
  if (full.lumStd < 16) return false;

  const leftEye = regionStats(data, width, 0.16 * width, 0.2 * height, 0.42 * width, 0.42 * height);
  const rightEye = regionStats(data, width, 0.58 * width, 0.2 * height, 0.84 * width, 0.42 * height);
  const cheeks = regionStats(data, width, 0.22 * width, 0.48 * height, 0.78 * width, 0.7 * height);

  if (leftEye.count < 20 || rightEye.count < 20 || cheeks.count < 30) return false;
  if (cheeks.skin / cheeks.count < 0.28) return false;

  const eyeGap = Math.min(cheeks.lumMean - leftEye.lumMean, cheeks.lumMean - rightEye.lumMean);
  if (eyeGap < 14) return false;

  const eyeBalance = leftEye.lumMean / Math.max(rightEye.lumMean, 1);
  if (eyeBalance < 0.55 || eyeBalance > 1.8) return false;

  return true;
}

let structureCanvas: HTMLCanvasElement | null = null;

function getStructureCanvas() {
  if (!structureCanvas) {
    structureCanvas = document.createElement("canvas");
    structureCanvas.width = 90;
    structureCanvas.height = 120;
  }
  return structureCanvas;
}

function regionStats(
  data: Uint8ClampedArray,
  stride: number,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
) {
  const left = Math.max(0, Math.floor(x0));
  const top = Math.max(0, Math.floor(y0));
  const right = Math.floor(x1);
  const bottom = Math.floor(y1);
  let count = 0;
  let skin = 0;
  let lumSum = 0;
  let lumSq = 0;

  for (let y = top; y < bottom; y += 1) {
    for (let x = left; x < right; x += 1) {
      const i = (y * stride + x) * 4;
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      count += 1;
      lumSum += lum;
      lumSq += lum * lum;
      if (isSkinTone(r, g, b)) skin += 1;
    }
  }

  const lumMean = count ? lumSum / count : 0;
  const lumVar = count ? lumSq / count - lumMean * lumMean : 0;

  return {
    count,
    skin,
    lumMean,
    lumStd: Math.sqrt(Math.max(lumVar, 0)),
  };
}

function isSkinTone(r: number, g: number, b: number) {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  return (
    r > 80 &&
    g > 30 &&
    b > 15 &&
    r >= g &&
    r >= b &&
    r - g >= 10 &&
    max - min > 12
  );
}

function screenRectToVideoBox(
  video: HTMLVideoElement,
  screen: DOMRect,
  mirrored: boolean,
) {
  const layout = getObjectCoverLayout(video);
  if (!layout) return null;

  const x =
    ((screen.left - layout.rect.left - layout.offsetX) / layout.contentW) *
    layout.vw;
  const y =
    ((screen.top - layout.rect.top - layout.offsetY) / layout.contentH) *
    layout.vh;
  const width = (screen.width / layout.contentW) * layout.vw;
  const height = (screen.height / layout.contentH) * layout.vh;
  const mirroredX = mirrored ? layout.vw - x - width : x;

  return {
    x: clamp(mirroredX, 0, layout.vw),
    y: clamp(y, 0, layout.vh),
    width: Math.min(Math.max(width, 1), layout.vw),
    height: Math.min(Math.max(height, 1), layout.vh),
  };
}

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

export type ScreenOval = {
  cx: number;
  cy: number;
  rx: number;
  ry: number;
};

export function pickBestFaceBox(boxes: FaceBox[]): FaceBox | null {
  if (boxes.length === 0) return null;
  return boxes.reduce((best, box) =>
    box.width * box.height * (box.score || 1) >
    best.width * best.height * (best.score || 1)
      ? box
      : best,
  );
}

export function faceBoxToScreenOval(
  video: HTMLVideoElement,
  box: FaceBox,
  overlay: HTMLElement,
  mirrored = true,
): ScreenOval | null {
  const rect = videoBoxToScreenRect(video, box, mirrored);
  if (!rect) return null;
  const parent = overlay.getBoundingClientRect();
  return {
    cx: rect.left + rect.width / 2 - parent.left,
    cy: rect.top + rect.height / 2 - parent.top - rect.height * 0.04,
    rx: Math.max(rect.width * 0.68, 64),
    ry: Math.max(rect.height * 0.86, 86),
  };
}

export type FaceGuide = {
  x: number;
  y: number;
  width: number;
  height: number;
};

export function centerFaceGuide(overlay: HTMLElement): FaceGuide {
  const width = overlay.clientWidth || overlay.getBoundingClientRect().width;
  const height = overlay.clientHeight || overlay.getBoundingClientRect().height;
  const header = Math.max(height * 0.12, 72);
  const dock = height * 0.26;
  const avail = Math.max(height - header - dock, 180);
  const guideW = Math.min(width * 0.76, 340);
  const guideH = Math.min(guideW * 1.16, avail);
  return {
    x: (width - guideW) / 2,
    y: header + (avail - guideH) / 2,
    width: guideW,
    height: guideH,
  };
}

export function faceBoxToOverlayRect(
  video: HTMLVideoElement,
  box: FaceBox,
  overlay: HTMLElement,
  mirrored = true,
): FaceGuide | null {
  const rect = videoBoxToScreenRect(video, box, mirrored);
  if (!rect) return null;
  const parent = overlay.getBoundingClientRect();
  return {
    x: rect.left - parent.left,
    y: rect.top - parent.top,
    width: rect.width,
    height: rect.height,
  };
}

export function scoreFaceInGuide(face: FaceGuide, guide: FaceGuide): number {
  const faceCx = face.x + face.width / 2;
  const faceCy = face.y + face.height * 0.42;
  const size = face.width / guide.width;
  const insideX =
    faceCx >= guide.x + guide.width * 0.08 &&
    faceCx <= guide.x + guide.width * 0.92;
  const insideY =
    faceCy >= guide.y + guide.height * 0.04 &&
    faceCy <= guide.y + guide.height * 0.94;

  if (!insideX || !insideY) return 0;
  if (size < 0.26 || size > 2.35) return 0;

  const guideCx = guide.x + guide.width / 2;
  const guideCy = guide.y + guide.height / 2;
  const dx = Math.abs(faceCx - guideCx) / (guide.width * 0.5);
  const dy = Math.abs(faceCy - guideCy) / (guide.height * 0.5);
  const center = 1 - Math.min(1, Math.max(dx, dy) * 0.35);
  return Math.max(0.78, Math.min(1, center));
}

export function guideToOval(guide: FaceGuide): ScreenOval {
  return {
    cx: guide.x + guide.width / 2,
    cy: guide.y + guide.height / 2,
    rx: guide.width / 2,
    ry: guide.height / 2,
  };
}

export function idleFaceOval(overlay: HTMLElement): ScreenOval {
  const guide = centerFaceGuide(overlay);
  return guideToOval(guide);
}

export function lerpOval(from: ScreenOval, to: ScreenOval, amount: number): ScreenOval {
  const t = Math.min(Math.max(amount, 0), 1);
  return {
    cx: from.cx + (to.cx - from.cx) * t,
    cy: from.cy + (to.cy - from.cy) * t,
    rx: from.rx + (to.rx - from.rx) * t,
    ry: from.ry + (to.ry - from.ry) * t,
  };
}

export async function cropFaceSelfie(
  video: HTMLVideoElement,
  overlay: HTMLElement,
  oval: ScreenOval,
): Promise<Blob> {
  const layout = getObjectCoverLayout(video);
  if (!layout) throw new Error("Kamera belum siap");

  const overlayRect = overlay.getBoundingClientRect();
  const toCanvas = (overlayX: number, overlayY: number) => {
    const clientX = overlayRect.left + overlayX;
    const clientY = overlayRect.top + overlayY;
    const xOnDisplay = clientX - layout.rect.left - layout.offsetX;
    const yOnDisplay = clientY - layout.rect.top - layout.offsetY;
    return {
      x: (xOnDisplay / layout.contentW) * layout.vw,
      y: (yOnDisplay / layout.contentH) * layout.vh,
    };
  };

  const center = toCanvas(oval.cx, oval.cy);
  const edgeX = toCanvas(oval.cx + oval.rx, oval.cy);
  const edgeY = toCanvas(oval.cx, oval.cy + oval.ry);
  const canvasRx = Math.abs(edgeX.x - center.x);
  const canvasRy = Math.abs(edgeY.y - center.y);
  const cropW = Math.max(canvasRx * 2.2, 240);
  const cropH = Math.max(canvasRy * 2.25, 300);
  const sx = clamp(center.x - cropW / 2, 0, layout.vw);
  const sy = clamp(center.y - cropH / 2, 0, layout.vh);
  const sw = Math.min(cropW, layout.vw - sx);
  const sh = Math.min(cropH, layout.vh - sy);

  const source = document.createElement("canvas");
  source.width = layout.vw;
  source.height = layout.vh;
  const sourceCtx = source.getContext("2d");
  if (!sourceCtx) throw new Error("Canvas tidak tersedia");
  sourceCtx.translate(layout.vw, 0);
  sourceCtx.scale(-1, 1);
  sourceCtx.drawImage(video, 0, 0, layout.vw, layout.vh);

  const outW = 720;
  const outH = Math.round((sh / sw) * outW);
  const output = document.createElement("canvas");
  output.width = outW;
  output.height = outH;
  const outCtx = output.getContext("2d");
  if (!outCtx) throw new Error("Canvas tidak tersedia");
  outCtx.drawImage(source, sx, sy, sw, sh, 0, 0, outW, outH);

  const blob = await new Promise<Blob | null>((resolve) => {
    output.toBlob((next) => resolve(next), "image/jpeg", 0.88);
  });
  if (!blob) throw new Error("Gagal mengambil foto wajah");
  return blob;
}

function videoBoxToScreenRect(
  video: HTMLVideoElement,
  box: FaceBox,
  mirrored: boolean,
) {
  const layout = getObjectCoverLayout(video);
  if (!layout) return null;

  let x = box.x;
  if (mirrored) {
    x = layout.vw - box.x - box.width;
  }

  return {
    left: layout.rect.left + layout.offsetX + (x / layout.vw) * layout.contentW,
    top: layout.rect.top + layout.offsetY + (box.y / layout.vh) * layout.contentH,
    width: (box.width / layout.vw) * layout.contentW,
    height: (box.height / layout.vh) * layout.contentH,
  };
}

function intersectionArea(
  box: { left: number; top: number; width: number; height: number },
  guide: DOMRect,
): number {
  const left = Math.max(box.left, guide.left);
  const top = Math.max(box.top, guide.top);
  const right = Math.min(box.left + box.width, guide.right);
  const bottom = Math.min(box.top + box.height, guide.bottom);
  return Math.max(0, right - left) * Math.max(0, bottom - top);
}

function getObjectCoverLayout(video: HTMLVideoElement): CoverLayout | null {
  const rect = video.getBoundingClientRect();
  const vw = video.videoWidth;
  const vh = video.videoHeight;
  if (!vw || !vh || rect.width < 2 || rect.height < 2) return null;

  const videoRatio = vw / vh;
  const elemRatio = rect.width / rect.height;
  let contentW: number;
  let contentH: number;
  let offsetX: number;
  let offsetY: number;

  if (elemRatio > videoRatio) {
    contentW = rect.width;
    contentH = rect.width / videoRatio;
    offsetX = 0;
    offsetY = (rect.height - contentH) / 2;
  } else {
    contentH = rect.height;
    contentW = rect.height * videoRatio;
    offsetX = (rect.width - contentW) / 2;
    offsetY = 0;
  }

  return { rect, vw, vh, contentW, contentH, offsetX, offsetY };
}
