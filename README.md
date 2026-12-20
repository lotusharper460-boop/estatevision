<div align="center">

# EstateVision

**Explore and review estate CCTV recordings with an AI-assisted dashboard.**

[Live Demo](https://estatevision-indol.vercel.app) · [Report a Bug](https://github.com/lotusharper460-boop/estatevision/issues) · [Request a Feature](https://github.com/lotusharper460-boop/estatevision/issues)

![Next.js](https://img.shields.io/badge/Frontend-Next.js-black?logo=nextdotjs)
![Firebase](https://img.shields.io/badge/Data-Firebase-FFCA28?logo=firebase&logoColor=black)
![Cloudflare R2](https://img.shields.io/badge/Storage-Cloudflare%20R2-F38020?logo=cloudflare&logoColor=white)
![Gemini](https://img.shields.io/badge/AI-Gemini-8E75B2?logo=googlegemini&logoColor=white)

</div>

---

## Table of Contents

- [Overview](#overview)
- [Architecture](#architecture)
- [How a Video Flows Through](#how-a-video-flows-through)
- [Getting Started](#getting-started)
- [Configuration](#configuration)
- [Mock Mode](#mock-mode)
- [Testing and Verification](#testing-and-verification)
- [Current Limitations](#current-limitations)
- [Project Structure](#project-structure)
- [Contributing](#contributing)
- [License](#license)

---

## Overview

EstateVision is a Next.js application for uploading and reviewing CCTV recordings. It combines video storage, an AI-generated audit summary, and dashboard views for videos and detection events.

**Highlights**

- **Direct uploads:** the browser uploads recordings to Cloudflare R2 using a presigned URL.
- **AI-assisted review:** the server sends uploaded footage to Gemini for a summary and threat flag.
- **Dashboard and reports:** browse video records and any available detection events.
- **Mock mode:** explore the interface using sample data without configuring Firebase or R2.

> AI output can be inaccurate and should be reviewed by a person. The current processing path does **not** generate the detection events displayed by the event timeline; see [Current Limitations](#current-limitations).

## Architecture

| Component | Technology | Responsibility |
| --- | --- | --- |
| `frontend/` | Next.js (port `3100`) | Interface and server actions for uploads, processing, and review |
| Authentication and data | Firebase Auth and Firestore | User sessions, video records, chats, and events |
| File storage | Cloudflare R2 (S3-compatible) | Recording uploads and playback |
| AI analysis | Google Gemini | Video summaries, chat analysis, and live-frame analysis |

There is no `worker/` service in this repository. Processing currently runs in a Next.js server action.

## How a Video Flows Through

```text
Browser → register video in Firestore → request a presigned R2 upload URL
Browser → upload the recording directly to R2
Browser → start processing → server downloads the recording from R2
Server  → upload footage to Gemini → save summary and threat flag in Firestore
Browser → read video details and any available event records
```

The initial browser upload goes directly to R2; the application server subsequently downloads the video for analysis. Video details are polled while a recording is queued or processing.

## Getting Started

### Prerequisites

- Node.js 20.9 or newer and npm
- For real uploads and analysis: a Firebase project with Auth and Firestore, an R2 bucket, and a Gemini API key

For a local UI preview without those services, use [Mock Mode](#mock-mode).

### Start the app

```bash
cd frontend
npm install
npm run dev
```

Open [http://localhost:3100](http://localhost:3100). For a service-free preview, create `frontend/.env.local` with `NEXT_PUBLIC_USE_MOCKS=true` before starting the app.

> **Install note:** `npm ci` currently fails with the checked-in lockfile because some dependency entries are inconsistent. `npm install` can update the lockfile; review any resulting changes before committing.

## Configuration

Create `frontend/.env.local` for local development. Restart the development server after changing environment variables.

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_USE_MOCKS` | Set to `true` for sample data and simulated uploads |
| `NEXT_PUBLIC_FIREBASE_API_KEY`, `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`, `NEXT_PUBLIC_FIREBASE_PROJECT_ID` | Firebase client configuration |
| `NEXT_PUBLIC_FIREBASE_APP_ID`, `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`, `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET` | Additional Firebase web app configuration |
| `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY` | Firebase Admin service-account credentials for server actions |
| `S3_BUCKET`, `AWS_ENDPOINT`, `AWS_REGION` | R2 bucket and S3-compatible endpoint configuration |
| `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY` | R2 credentials used by the AWS SDK's default credential provider |
| `GEMINI_API_KEY` or `GEMINI_API_KEY_1` | Gemini API key for AI analysis |
| `GEMINI_API_KEY_2` | Optional fallback Gemini API key |

Enable Google sign-in in Firebase Auth and add the app's origin to Firebase's authorized domains. Configure the R2 bucket's CORS policy to allow browser uploads from the frontend origin. The repository includes `firestore.rules` and `firestore.indexes.json`; review and deploy them to the intended Firebase project as appropriate. Firebase Admin private-key newlines may be represented as `\n` in the environment value.

> Never commit `.env` files, service-account keys, or other secrets. `NEXT_PUBLIC_` values are exposed to the browser; keep server credentials in non-public variables. Review the security rules before deploying with real data.

## Mock Mode

In `frontend/.env.local`:

```bash
NEXT_PUBLIC_USE_MOCKS=true
```

Dashboard data comes from `frontend/lib/mocks/events.mock.json`. Uploads are simulated and do not store or analyze a recording; newly simulated uploads are not added to the fixture. Live analysis returns a demo message rather than calling Gemini. With no Firebase configuration, the app uses a mock user. Mock mode is for demonstration, not production authentication or data storage.

## Testing and Verification

From `frontend/`:

```bash
npm test             # Vitest suite
npm run typecheck    # TypeScript checks
npm run lint         # ESLint
```

The test suite includes formatting, mock fixture, and server-action authorization tests. These do not replace end-to-end checks against configured Firebase, R2, and Gemini services. The repository currently has lint findings; run the command above to see the current results.

## Current Limitations

- The upload processing action saves an AI summary and threat flag, but does not write detection events. The timeline and reports can show existing event records or mock fixture data; an automated event-generation pipeline is not included.
- The live operations screen uses bundled sample video, not a connected camera.
- Deleting a video record does not currently delete its R2 object or chat history.
- Firestore write rules, upload controls, rate limits, and processing reliability need further hardening before use with sensitive footage or in production.
- Video analysis sends footage to Gemini. Evaluate privacy, consent, retention, and applicable policies before using real recordings.

## Project Structure

```text
estatevision/
├── frontend/
│   ├── app/                  # Next.js pages and server actions
│   ├── components/           # UI components
│   ├── lib/                  # Data access, Firebase, Gemini, stores, tests, fixtures
│   └── public/               # Static assets and sample video
├── firestore.rules           # Firestore security rules
└── firestore.indexes.json    # Firestore composite indexes
```

## Contributing

Contributions are welcome. Open an issue to discuss larger changes, then submit a pull request with a clear description and relevant tests. Before submitting, run the tests, typecheck, and lint commands above, and note any existing failures.

## License

No license has been specified in this repository. Contact the repository owner about permissions before reusing the code.

---

<div align="center">

Built by [lotusharper460-boop](https://github.com/lotusharper460-boop)

</div>
