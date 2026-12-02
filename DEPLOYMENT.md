# Deployment Guide

This project is prepared to deploy as a single Node.js web service:

- The backend runs the API.
- The frontend is built with Vite.
- The backend serves the built frontend from `health-insight-predictor/dist`.

## Requirements

- Node.js 18 or newer
- npm

## Local production check

From the repository root:

```bash
npm install
npm run build
npm start
```

Then open `http://localhost:3000`.

## Environment variables

Set these on your hosting platform:

```env
NODE_ENV=production
PORT=3000
SCALER_PATH=./ml/scaler.json
ALLOWED_ORIGINS=https://your-domain.com
```

Notes:

- `PORT` is usually injected automatically by the host.
- `ALLOWED_ORIGINS` is optional. Leave it unset to allow requests from any origin.
- The current backend uses the mock prediction service and reads `server/ml/scaler.json`.

## Render

This repo includes [`render.yaml`](./render.yaml). On Render you can:

1. Create a new Web Service from this repository.
2. Let Render detect `render.yaml`.
3. Deploy.

If you prefer manual settings:

- Build command: `npm install && npm run build`
- Start command: `npm start`

## Other Node hosts

The same setup works on platforms like Railway, Northflank, and similar Node hosts:

- Root directory: repository root
- Build command: `npm install && npm run build`
- Start command: `npm start`

## Important paths

- Frontend source: `health-insight-predictor/`
- Backend source: `server/`
- Built frontend served by backend: `health-insight-predictor/dist`
