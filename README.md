# PostureAI

PostureAI is a private workstation companion with optional browser-based pose tracking, local session trends, gentle movement prompts, and break reminders.

## Run locally

```sh
npm install
npm run dev
```

## Build

```sh
npm run build
npm run preview
```

## Camera and data

Camera access starts only when you choose to connect it. MediaPipe Pose and its model assets are loaded from a pinned public CDN; video frames are processed in the browser and are not uploaded. PostureAI stores an optional numeric alignment reference, session aggregates, settings, and exercise completions in this browser's local storage. It does not store video or pose frames. You can export or clear this data in Settings.

The score is a rough geometric comparison with your own comfortable reference, not a medical assessment. A front-facing camera cannot reliably assess forward/backward posture, diagnose a condition, or replace professional advice. Pose estimates vary with framing, lighting, and movement. Gentle movement prompts are optional; stop if anything causes pain.
