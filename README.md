# Clinic Follow-up Tracker

**PRACTICE BUILD, NOT A SUBMISSION.**

Hacknexus disqualifies pre-built projects. This zip is a local practice prototype for the healthcare theme only. Do not submit this code, these screens, or this README as a Hacknexus entry.

A clinic desk sees seeded follow-ups, a local priority queue, and can close a visit with a note. Priority scores are simple local rules, not a cloud model. No paid API key is required.

This package does not register, submit, or pay for anything on Unstop.

## Layout

```
18-hacknexus-clinic-follow-up-tracker/
  README.md
  package.json
  server.js
  data/seed.json
  public/index.html
  public/styles.css
  public/app.js
```

## Requirements

- Node.js 18 or newer
- npm

## Run

From the folder that contains this README:

```bash
cd 18-hacknexus-clinic-follow-up-tracker
npm install
npm start
```

There is no separate build step. The server serves the frontend from `public/`.

Open:

- URL: http://127.0.0.1:3018
- Port: **3018**

To use another port:

```bash
PORT=4018 npm start
```

## Demo workflow

1. Open the page. The practice banner stays visible: **PRACTICE BUILD, NOT A SUBMISSION**.
2. Review overdue follow-ups for Meera Shah and Omar Qureshi.
3. Open Meera Shah, add a note, and mark the follow-up complete.
4. Confirm the priority queue no longer lists that visit as open.
5. Add a new follow-up for a seeded patient.
6. Use **Reset demo data** to restore `data/seed.json`.

Due dates are stored as offsets from the demo date `2026-12-29`, so the seeded overdue visits stay overdue.

Progress is saved in `data/runtime.json`, which is created on first start.

## Seeded data

`data/seed.json` holds fictional patients and follow-ups for Demo Lane Clinic. Phone hints are placeholders, not real numbers.

## GitHub Pages demo

The docs/ folder is a static copy of this app for GitHub Pages. It runs entirely in the browser. There is no Node or Python server on Pages.

The original server behavior is included in docs/static-api.js, with the seeded demo data. Requests the app would send to /api are handled in the page. Changes that the original app saved on the server are stored in this browser's localStorage, so they stay after a reload on the same browser and are not shared with anyone else. Asset paths are relative, so the demo works from https://mondaylin999-oss.github.io/clinic-follow-up-tracker/docs/.

To publish it, set GitHub Pages to deploy from the main branch and the /docs folder. To try it locally, serve this repository folder with any static file server and open /docs/. Opening docs/index.html directly from disk may not load the scripts.

The source app at the repository root is unchanged and still runs with its own local server, as described above.

Practice build, not a submission. Hacknexus disqualifies pre-built projects. The same label is kept in the Pages demo.
