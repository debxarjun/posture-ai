const point = (landmarks, index) => landmarks?.[index];
const visible = (landmark) => landmark && (landmark.visibility ?? 1) >= 0.45;
const finite = (value) => Number.isFinite(value);

function measure(landmarks) {
  const nose = point(landmarks, 0);
  const leftEar = point(landmarks, 7);
  const rightEar = point(landmarks, 8);
  const leftShoulder = point(landmarks, 11);
  const rightShoulder = point(landmarks, 12);
  const leftHip = point(landmarks, 23);
  const rightHip = point(landmarks, 24);
  const raw = {};
  const confidencePoints = [];

  if (visible(leftShoulder) && visible(rightShoulder)) {
    const shoulderWidth = Math.abs(rightShoulder.x - leftShoulder.x);
    if (shoulderWidth > 0.04) {
      const shoulderX = (leftShoulder.x + rightShoulder.x) / 2;
      const shoulderY = (leftShoulder.y + rightShoulder.y) / 2;
      raw.shoulderTilt = Math.atan2(rightShoulder.y - leftShoulder.y, rightShoulder.x - leftShoulder.x) * 180 / Math.PI;
      confidencePoints.push(leftShoulder, rightShoulder);

      const head = visible(nose) ? nose : visible(leftEar) && visible(rightEar) ? { x: (leftEar.x + rightEar.x) / 2, visibility: Math.min(leftEar.visibility ?? 1, rightEar.visibility ?? 1) } : null;
      if (head) {
        raw.headOffset = (head.x - shoulderX) / shoulderWidth;
        confidencePoints.push(head);
      }

      if (visible(leftHip) && visible(rightHip)) {
        const hipX = (leftHip.x + rightHip.x) / 2;
        const hipY = (leftHip.y + rightHip.y) / 2;
        raw.torsoTilt = Math.atan2(shoulderX - hipX, Math.max(0.02, hipY - shoulderY)) * 180 / Math.PI;
        confidencePoints.push(leftHip, rightHip);
      }
    }
  }

  const confidence = confidencePoints.length
    ? confidencePoints.reduce((sum, landmark) => sum + (landmark.visibility ?? 1), 0) / confidencePoints.length
    : 0;
  return { raw, confidence };
}

export function readAlignment(landmarks, baseline) {
  const current = measure(landmarks);
  const raw = current.raw;
  const hasHead = finite(raw.headOffset);
  const hasShoulders = finite(raw.shoulderTilt);

  if (!baseline) {
    return {
      postureType: hasShoulders ? 'Set a comfortable reference' : 'Keep both shoulders visible',
      score: null,
      confidence: current.confidence,
      metrics: null,
      raw,
      issues: [],
    };
  }

  const deltas = {
    head: hasHead && finite(baseline.headOffset) ? Math.abs(raw.headOffset - baseline.headOffset) : null,
    shoulders: hasShoulders && finite(baseline.shoulderTilt) ? Math.abs(raw.shoulderTilt - baseline.shoulderTilt) : null,
    torso: finite(raw.torsoTilt) && finite(baseline.torsoTilt) ? Math.abs(raw.torsoTilt - baseline.torsoTilt) : null,
  };
  const comparable = [
    { key: 'head', delta: deltas.head, max: 34, penalty: (delta) => Math.min(34, delta * 155) },
    { key: 'shoulders', delta: deltas.shoulders, max: 35, penalty: (delta) => Math.min(35, delta * 2.1) },
    { key: 'torso', delta: deltas.torso, max: 31, penalty: (delta) => Math.min(31, delta * 2.2) },
  ].filter((metric) => metric.delta !== null);

  if (!comparable.length) {
    return {
      postureType: hasShoulders ? 'Keep the same landmarks in view' : 'Keep both shoulders visible',
      score: null,
      confidence: current.confidence,
      metrics: null,
      raw,
      issues: [],
    };
  }

  const penalty = comparable.reduce((sum, metric) => sum + metric.penalty(metric.delta), 0);
  const maxPenalty = comparable.reduce((sum, metric) => sum + metric.max, 0);
  const score = Math.max(0, Math.min(100, Math.round(100 - penalty / maxPenalty * 100)));
  const issues = [];
  if (deltas.head !== null && deltas.head > 0.15) issues.push('Head shifted');
  if (deltas.shoulders !== null && deltas.shoulders > 11) issues.push('Shoulders tilted');
  if (deltas.torso !== null && deltas.torso > 11) issues.push('Torso leaning');

  return {
    postureType: issues.length ? issues.join(' · ') : 'Near your reference',
    score,
    confidence: current.confidence,
    metrics: deltas,
    raw,
    issues,
  };
}

export function captureBaseline(landmarks) {
  const result = readAlignment(landmarks, null);
  if (!Number.isFinite(result.raw.shoulderTilt)) {
    throw new Error('Sit or stand comfortably with both shoulders visible, then try again.');
  }
  return { ...result.raw, capturedAt: new Date().toISOString() };
}

