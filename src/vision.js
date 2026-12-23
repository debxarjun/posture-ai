const VERSION = '0.5.1675469404';
const CDN_ROOTS = [
  `https://cdn.jsdelivr.net/npm/@mediapipe/pose@${VERSION}`,
  `https://unpkg.com/@mediapipe/pose@${VERSION}`,
];

const FALLBACK_CONNECTIONS = [
  [0, 1], [1, 2], [2, 3], [3, 7], [0, 4], [4, 5], [5, 6], [6, 8],
  [9, 10], [11, 12], [11, 13], [13, 15], [15, 17], [15, 19], [15, 21],
  [17, 19], [12, 14], [14, 16], [16, 18], [16, 20], [16, 22], [18, 20],
  [11, 23], [12, 24], [23, 24], [23, 25], [25, 27], [27, 29], [29, 31],
  [27, 31], [24, 26], [26, 28], [28, 30], [30, 32], [28, 32],
];

let scriptPromise = null;

function loadScript(root) {
  if (window.Pose) return Promise.resolve();
  if (scriptPromise) return scriptPromise;

  scriptPromise = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    const timeout = window.setTimeout(() => {
      script.remove();
      reject(new Error('The pose model script timed out while loading.'));
    }, 15000);

    script.src = `${root}/pose.js`;
    script.crossOrigin = 'anonymous';
    script.onload = () => {
      window.clearTimeout(timeout);
      if (window.Pose) resolve();
      else reject(new Error('The pose model loaded without its browser API.'));
    };
    script.onerror = () => {
      window.clearTimeout(timeout);
      script.remove();
      reject(new Error('The pose model script could not load.'));
    };
    document.head.append(script);
  }).catch((error) => {
    scriptPromise = null;
    throw error;
  });

  return scriptPromise;
}

function withTimeout(promise, milliseconds) {
  let timer;
  return Promise.race([
    promise,
    new Promise((_, reject) => {
      timer = window.setTimeout(() => reject(new Error('Pose model initialization timed out.')), milliseconds);
    }),
  ]).finally(() => window.clearTimeout(timer));
}

export async function createPose(onResults, onProgress = () => {}, firstImage) {
  onProgress('Loading the pose model…');
  let lastError;

  for (const root of CDN_ROOTS) {
    let pose;
    try {
      await loadScript(root);
      pose = new window.Pose({ locateFile: (file) => `${root}/${file}` });
      pose.setOptions({
        modelComplexity: 0,
        smoothLandmarks: true,
        enableSegmentation: false,
        minDetectionConfidence: 0.45,
        minTrackingConfidence: 0.45,
      });
      pose.onResults(onResults);

      if (firstImage) {
        onProgress('Checking camera pose tracking…');
        await withTimeout(pose.send({ image: firstImage }), 25000);
      }

      return pose;
    } catch (error) {
      lastError = error;
      try { pose?.close(); } catch { /* Continue to the alternate CDN. */ }
    }
  }

  throw new Error(`Pose tracking could not initialize: ${lastError?.message || 'model assets unavailable'}`);
}

export function drawPose(canvas, video, landmarks) {
  if (!canvas || !video || video.readyState < 2) return;

  const width = canvas.width = video.videoWidth || 640;
  const height = canvas.height = video.videoHeight || 480;
  const context = canvas.getContext('2d');
  if (!context) return;

  context.clearRect(0, 0, width, height);
  if (!landmarks) return;

  const connectionSource = window.POSE_CONNECTIONS;
  const links = connectionSource
    ? Array.from(connectionSource)
    : FALLBACK_CONNECTIONS;

  context.lineWidth = Math.max(2.5, width / 240);
  context.lineCap = 'round';
  context.lineJoin = 'round';
  context.strokeStyle = '#a8dcbb';
  context.shadowColor = '#9ed5af';
  context.shadowBlur = 5;

  links.forEach(([from, to]) => {
    const start = landmarks[from];
    const end = landmarks[to];
    if (!start || !end || (start.visibility ?? 1) < 0.4 || (end.visibility ?? 1) < 0.4) return;
    context.beginPath();
    context.moveTo(start.x * width, start.y * height);
    context.lineTo(end.x * width, end.y * height);
    context.stroke();
  });

  context.shadowBlur = 0;
  landmarks.forEach((point, index) => {
    if (!point || (point.visibility ?? 1) < 0.4) return;
    context.beginPath();
    context.fillStyle = index < 11 ? '#f4fff5' : '#c7f3cc';
    context.arc(point.x * width, point.y * height, Math.max(3, width / 190), 0, Math.PI * 2);
    context.fill();
  });
}

