# PostureAI — Deploy to Netlify

## Deploy in 60 seconds

1. Go to [netlify.com](https://netlify.com) → "Add new site" → "Deploy manually"
2. Drag and drop this entire folder onto the Netlify dashboard
3. Your site is live instantly — no build step required

## Or via Netlify CLI

```bash
npm install -g netlify-cli
netlify deploy --dir . --prod
```

## What's included

- `index.html` — Complete single-file app (164KB, no build needed)
- `_redirects` — Netlify SPA routing
- `netlify.toml` — Headers, CSP, camera permissions

## Features

- Real-time AI posture detection via MediaPipe Pose (runs in-browser, no server needed)
- Automatic fallback to demo simulation if camera is unavailable
- All video processing is 100% on-device — no data leaves the browser
- 11 pages: Home, Monitor, Dashboard, Exercises, Goals, AI Coach, History, Settings, Breaks, Ergonomics, Report
- PWA-ready with service worker
- localStorage session persistence
- Chart.js analytics
- Fully responsive (mobile + desktop)

## Camera permissions

The app requests webcam access when you click "Start Monitoring".
All processing is done locally via MediaPipe WASM — no video is ever uploaded.

## Browser support

Chrome 90+, Edge 90+, Firefox 88+, Safari 15+
