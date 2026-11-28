# HarStream — AI-Powered Intelligent Video Streaming Platform

HarStream is a video streaming platform with a restartable FFmpeg processing queue, adaptive HLS playback, synchronized watch parties, and a recommendation engine.

HarStream uses React, Express, FFmpeg, HLS.js, and Socket.IO. Redis stores authentication state when configured. See the [deployment guide](SETUP_GUIDE.md) for the single-instance AWS setup.

## Try the interactive demo

Run `npm install` and `npm run dev` from `frontend`, then open `http://localhost:5173/demo`. The demo runs with the frontend and bundled HLS files. It needs no account, backend, or API key.

![HarStream's interactive demo with the Night Crossing sample and Watch Window resume controls](docs/harstream-demo.jpg)

1. Choose **10 sec** in Watch Window. The sample needs 12 seconds to finish, plus the optional three-second buffer.
2. Choose **Use 15 seconds**, then **Resume at 0:12**. The player starts from the saved position.
3. Open **Streaming quality** and switch among 480p, 720p, and 1080p. The status under the player shows the decoded resolution.

For a public portfolio link, serve the production frontend with an `index.html` fallback for `/demo`. Serve the bundled `/demo/night-crossing/` files directly, using `application/vnd.apple.mpegurl` for playlists and `video/mp2t` for video segments.

**Resume bullets**

- Built a persistent FFmpeg job queue that bounds encoding concurrency, recovers interrupted uploads, retries transient failures, and publishes validated 480p, 720p, and 1080p HLS streams.
- Added an admin console for queue depth, progress, and retries, plus a CI smoke test that encodes synthetic uploads and verifies playlists and all 18 media segments over HTTP.
- Benchmarked three simultaneous 12-second uploads on an Apple M5. The API acknowledged uploads in 13.6 ms at the median and served health probes in 2.9 ms at p95 during encoding. See the [benchmark setup](#media-pipeline-benchmark).
- Built a video question-answering pipeline that transcribes speech with Whisper, retrieves relevant passages with embeddings and keyword ranking, and uses a local Qwen model to answer with verified, seekable transcript citations.
- Added playback-bounded recaps and Q&A. HarStream filters transcript cues before sending them to the model, so later dialogue stays outside the recap context.

### Demo media

The bundled [Night Crossing poster](frontend/public/demo/night-crossing/poster.jpg) was made with the built-in ImageGen tool. FFmpeg turned it into a 24-second silent clip and packaged the [HLS stream](frontend/public/demo/night-crossing/master.m3u8).

> Create one photorealistic cinematic still for an original HarStream demo short called Night Crossing. A small warm-lit ferry crosses a misty coastal inlet at blue hour. Use a wide 16:9 landscape composition with deep indigo cliffs, muted teal water, a few warm amber cabin lights, and gentle reflections. Frame the ferry near the right third with open water around it, from a low distant shoreline viewpoint. Natural editorial film still, subtle atmosphere and refined detail. No text, logos, borders, or watermarks.

---

## 🏗️ Architecture & System Design

### 1. Application deployment

```mermaid
graph LR
    User([Browser]) -->|HTTPS| Caddy[Caddy]
    Caddy --> SPA[React app]
    Caddy -->|API, Socket.IO, HLS| Backend[Express]
    Backend --> Redis[(Redis)]
    Backend --> Data[(Persistent account, catalog, and job state)]
    Backend --> Queue[Bounded transcode queue]
    Queue -->|Spawn an encoder process| FFmpeg[FFmpeg]
    FFmpeg -->|Validated HLS| Media[(Persistent HLS media)]
    Backend -->|Optional discovery intent| AI[AI provider]
    SPA -->|Movie metadata| TMDB[TMDB]
```

The [AWS media template](backend/aws-template.yaml) describes an independent S3, CloudFront, and MediaConvert pipeline.

---

### 2. Authentication & JWT Refresh Token Rotation Flow

```mermaid
sequenceDiagram
    autonumber
    actor User
    participant App as React Frontend
    participant API as Express Auth API
    participant Redis as Redis / Cache Store
    participant DB as Account Store

    User->>App: Enter Credentials (Email & Password)
    App->>API: POST /api/auth/login
    API->>DB: Verify Email & Hashed Password (Bcrypt)
    API->>Redis: Generate & Store Refresh Token (30-day TTL)
    API-->>App: Set HTTP-Only Cookie + Return Access JWT
    Note over App,API: Access Token Expired (401 Unauthorized)
    App->>API: POST /api/auth/refresh (HTTP-Only Cookie)
    API->>Redis: Consume Old Refresh Token
    API->>Redis: Issue & Store New Refresh Token (Rotation)
    API-->>App: Return New Access JWT + New HTTP-Only Refresh Cookie
    User->>App: Click Logout
    App->>API: POST /api/auth/logout
    API->>Redis: Add Access JWT to Revocation Blacklist & Revoke Refresh Cookie
    API-->>App: Clear Refresh Cookie & Reset Auth State
```

---

### 3. Video upload and adaptive HLS

```mermaid
sequenceDiagram
    actor Admin
    participant API as Express API
    participant Queue as Persistent queue
    participant FFmpeg
    participant Player as HLS Player

    Admin->>API: POST /api/movies/upload
    API->>Queue: Save source and queued job
    API-->>Admin: 202 Accepted with status URL
    Queue->>FFmpeg: Claim a slot and encode 480p, 720p, and 1080p
    FFmpeg-->>Queue: Write renditions to private staging
    Queue->>Queue: Check playlists and segments, then publish
    Admin->>API: GET /api/admin/transcoding
    API-->>Admin: Queue counts, attempts, progress, and timings
    Player->>API: Request playlist and segments
    API-->>Player: Serve the adaptive HLS stream
```

The catalog update and media directories persist across restarts. Each job moves from `queued` to `transcoding` to `ready`. Retryable failures go back to the queue with 5- and 10-second delays. Jobs that exhaust three attempts can be retried from **Admin** if the source is available. Media that fails the input probe goes directly to `failed` and needs a replacement upload. A restarted API requeues interrupted work within the same attempt limit and discards incomplete output. [FFmpeg HLS muxer documentation](https://ffmpeg.org/ffmpeg-formats.html#hls-2)

---

### 4. HarAI recommendations

HarAI keeps the conversation for follow-up questions, comparisons, and tighter recommendations. When a model is configured, it plans the search and writes the reply using film details from HarStream and TMDB. The server verifies recommendation cards and distinguishes playable uploads from films found through discovery.

### 5. Ask this video

For a ready upload, an admin can transcribe speech or import WebVTT captions. HarStream chunks the transcript, generates embeddings, and stores a private per-video index. A question combines semantic search and keyword matching to retrieve passages for HarAI. The API checks quoted text against the transcript, derives timestamps from the original cues, and runs a second model pass to assess whether the quotes support the answer. HarAI can abstain when the dialogue lacks evidence. In the player, each citation shows the quote and lets the viewer jump to the moment it was spoken.

```mermaid
flowchart LR
    HLS[Local HLS audio] --> Whisper[Whisper speech recognition]
    Whisper --> Captions[Timestamped transcript]
    VTT[Imported WebVTT] --> Captions
    Captions --> Index[Passages and embeddings]
    Question[Viewer question] --> Retrieval[Semantic and keyword retrieval]
    Index --> Retrieval
    Retrieval --> Qwen[Structured model answer]
    Qwen --> Check[Quote and timestamp verification]
    Check --> Player[Answer with seekable citations]
```

Use the [Video AI setup](SETUP_GUIDE.md#ask-this-video) to run it locally. It indexes spoken dialogue and captions, including on videos whose visuals carry additional information. [Whisper.cpp CLI](https://github.com/ggml-org/whisper.cpp/blob/master/examples/cli/README.md) · [Ollama embedding API](https://docs.ollama.com/api/embed) · [Ollama structured outputs](https://docs.ollama.com/capabilities/structured-outputs)

**Spoiler-safe recap** uses the playhead position when you open **Ask this video**. The API drops cues that finish after that timestamp before sending evidence to the model. Enable **Limit answers** to use the same cutoff for your own questions. Reindex older transcripts when you want the cutoff to include complete cues within a partially watched passage. Older indexes use whole passages as the cutoff.

---

## 🌟 Key Features

1. **Authentication & security**
   - JWT Access Token authentication with transparent 401 response auto-refresh interceptors.
   - Refresh Token rotation and active token revocation blacklisting.
   - Redis-backed OTP storage with resend cooldowns and attempt rate-limiting.
   - Express Zod schema validation middleware across auth and movie routes.
   - Bcrypt password hashing (cost factor 12).

2. **Adaptive HLS Video Streaming**:
   - Custom HLS Player supporting HLS.js and native Safari HLS.
   - Local adaptive renditions at `1080p`, `720p`, and `480p` with a master playlist.
   - Adaptive quality switching, speed control (0.5x to 2x), volume/mute, Picture-in-Picture, keyboard shortcuts, and buffering indicator.
   - FFmpeg transcoding for local and Compose deployments.

3. **Personalized Catalog Recommendations**:
   - Ranks ready uploads the viewer has yet to watch using genre preferences from analytics, popularity, recency, and ratings when available.
   - Human-readable recommendation reasons (`"Because you like Sci-Fi"`).

4. **HarAI Entertainment Assistant**:
   - Dedicated movie & TV discovery assistant.
   - Conversational replies, movie comparisons, and follow-up questions with a configured model. Catalog results are available if the model is unavailable.

5. **Throttled Playback Progress & History**:
   - Progress saved every five seconds during playback, on pause, and on completion.
   - Resume playback from saved position.
   - Continue Watching row with visual progress bar.

6. **Unified Watchlist**:
   - Use **My List** on a movie’s details page to save it. Signed-in viewers can access their list across browser sessions.

7. **Admin Portal**:
   - Upload videos, monitor queue depth and timing, retry failed encodes, and delete streams through admin-only controls.

8. **Watch Window**
   - Choose how much time you have and whether to reserve five minutes. HarStream uses saved progress to show which uploads fit your window.

9. **Watch Party**
   - Signed-in viewers can create a party for a playable upload, share an invite, and chat while following the host’s playback. The next viewer takes over if the host leaves.

---

## 📁 Repository Directory Structure

```
HarStream/
├── frontend/
│   ├── src/
│   │   ├── components/         # Reusable UI components (MovieCard, HarAIButton, Player, etc.)
│   │   ├── pages/              # Route pages (Home, Movies, MovieDetails, Watch, Admin, MyList, Profile)
│   │   ├── services/           # API services (authService, tmdbService, videoService)
│   │   ├── utils/              # Client utilities (watchlist, continueWatching, imageFallback)
│   │   ├── App.jsx             # Main router & routes definition
│   │   └── main.jsx            # Entry point
│   ├── package.json
│   └── vite.config.js
├── backend/
│   ├── __tests__/              # Jest + Supertest integration test suite
│   ├── aws-lambda/             # AWS Lambda MediaConvert trigger function
│   ├── middleware/             # Auth middleware & Zod validation middleware
│   ├── models/                 # Mongoose MongoDB schemas (User, StreamableMovie, etc.)
│   ├── routes/                 # Express API routes (auth, movies, user, chat, recommendations)
│   ├── schemas/                # Zod validation schemas (authSchemas, movieSchemas)
│   ├── utils/                  # Backend utilities (cache, db, otpStore, tokenBlacklist, ai, logger)
│   ├── app.js                  # Express app setup & middleware wiring
│   ├── server.js               # HTTP server & WebSocket entry point
│   ├── transcodeQueue.js        # Persistent scheduling, recovery, retries, and job metrics
│   ├── transcoder.js           # Multi-bitrate FFmpeg HLS transcoder module
│   ├── aws-template.yaml       # AWS SAM template for the independent media pipeline
│   └── package.json
├── .github/
│   └── workflows/
│       └── deploy.yml          # GitHub Actions CI checks
└── README.md
```

---

## ⚡ API Overview

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | None | Register new user & send OTP verification email |
| `POST` | `/api/auth/verify-otp` | None | Verify 6-digit OTP code & activate account |
| `POST` | `/api/auth/login` | None | Login returning access JWT & setting HTTP-only refresh cookie |
| `POST` | `/api/auth/refresh` | Cookie | Rotate refresh token cookie & return new access JWT |
| `POST` | `/api/auth/logout` | Bearer | Revoke refresh cookie & blacklist active access JWT |
| `GET`  | `/api/auth/me` | Bearer | Get active user profile payload |
| `GET`  | `/api/movies` | None | Get all streamable movies |
| `GET`  | `/api/movies/:id` | None | Get movie details by UUID |
| `POST` | `/api/movies/upload` | Admin | Save video and enqueue an HLS job. Returns `202` with a status URL |
| `GET` | `/api/movies/:id/transcode-status` | None | Get the upload status, progress, and error |
| `GET` | `/api/admin/transcoding` | Admin | Get queue counts, capacity, timings, and per-job status |
| `POST` | `/api/movies/:id/retry-transcode` | Admin | Requeue an eligible failed upload |
| `DELETE`| `/api/movies/:id` | Admin | Delete custom streamable movie & remove HLS assets |
| `GET`  | `/api/user/watchlist` | Bearer | Get user watchlist items |
| `POST` | `/api/user/watchlist` | Bearer | Add or remove movie from user watchlist |
| `GET`  | `/api/user/history` | Bearer | Get user playback progress history |
| `POST` | `/api/user/history` | Bearer | Save or update playback progress |
| `GET`  | `/api/recommendations` | Bearer | Get personalized hybrid movie recommendations |
| `POST` | `/api/chat` | Bearer | Chat with HarAI entertainment assistant |
| `GET` | `/api/movies/:id/video-ai` | Bearer | Check whether a ready upload has a searchable transcript |
| `POST` | `/api/movies/:id/video-ai/index` | Admin | Queue speech transcription or index supplied WebVTT |
| `POST` | `/api/movies/:id/video-ai/ask` | Bearer | Answer a question or generate a playback-bounded recap with verified citations |
| `GET`  | `/api/health` | None | System health check (server, DB, Redis, timestamp) |

---

## 💻 Local Quick Start Guide

### Prerequisites
- **Node.js** 22.12+
- **Redis** is optional for local development.
- **MongoDB** is optional for startup migration. The app uses JSON storage for live account and catalog data.
- **FFmpeg** with `ffprobe` and the `libx264` encoder for local video uploads

### 1. Environment Setup

Copy `.env.example` in `backend/`:
```bash
cp backend/.env.example backend/.env
```

Set environment variables in `backend/.env`:
```env
PORT=5001
NODE_ENV=development
JWT_SECRET=replace_with_a_long_random_secret_min_32_chars
REDIS_URL=redis://localhost:6379
REFRESH_COOKIE_NAME=harstream_refresh
```

Follow the [deployment guide](SETUP_GUIDE.md) to host HarStream on EC2 with HTTPS, Redis, and persistent storage.

In `frontend/`:
```env
VITE_API_URL=http://localhost:5001
VITE_TMDB_API_KEY=your_tmdb_api_key
```

### 2. Install & Run

**Backend**:
```bash
cd backend
npm install
npm run dev
```

**Frontend**:
```bash
cd frontend
npm install
npm run dev
```

Visit application at `http://localhost:5173`.

### Try Watch Window with your own video

Sign up and verify your local account. Stop the backend, then run `npm run admin:local -- you@example.com` from `backend`, using the email you signed up with. Restart the backend, sign in again, and upload a video through **Admin**. When the video is ready, open **Watch Window**. To see a resume pick, play part of the video and pause before returning to Watch Window.

---

### Try Watch Party

After uploading a playable video, choose **Watch Party** in the signed-in navigation. Create a room, copy its invite, and open it in another browser profile signed in to a different account. Check that play, pause, and seek follow the host and that both viewers receive chat messages.

---

## 🧪 Running Automated Tests

Run backend Jest + Supertest integration suite:
```bash
cd backend
npm test
```

Run end-to-end authentication test script:
```bash
cd backend
npm run test:e2e
```

Run the real FFmpeg and HTTP integration test:

```bash
npm --prefix backend run test:media
```

Run the live Video AI check on macOS with local Ollama, FFmpeg, and Whisper configured. It generates a synthetic spoken clip and checks an answer, a timestamp, abstention, caption replacement, and HarAI conversation in isolated storage.

```bash
npm --prefix backend run test:ai:live
```

Run frontend checks:
```bash
cd frontend
npm run lint
npm test
npm run build
```

---

## Media pipeline benchmark

Run `npm --prefix backend run test:media` from the project root with FFmpeg installed. It creates three simultaneous uploads of the same synthetic 12-second, 640×360 clip with audio. The Express server, data, and media run in temporary directories on loopback. The script uses one encoder slot, sends a health probe every 25 ms after the previous probe completes, and validates two HLS segments per rendition per upload. It prints the host, tool versions, sample count, and timings as JSON.

| Measurement | One local run |
| --- | ---: |
| Upload acknowledgement, median of three | 13.56 ms |
| Health response, p95 of 385 probes | 2.93 ms |
| Encoding time per clip, median of three | 3.54 s |
| Time until all three streams were ready | 10.73 s |
| HLS segments verified over HTTP | 18 |

Measured on an Apple M5 with Node.js 22.23.1 and FFmpeg 8.1.2. Upload time includes sending the test file and receiving response headers. Encoding time includes probing and verifying the output. These measurements describe this local workload.

## Interview walkthrough

1. **Start with `/demo`.** Set a ten-second window, apply the suggested budget, and resume the sample from 0:12. Change quality and show the resolution the browser actually decodes.
2. **Show how uploads become playable.** Upload two clips through `/admin` and show one encoding while the other waits with the default concurrency of one. Open a ready stream and switch quality. To demonstrate recovery, restart the API while a longer clip is encoding and watch the same job resume with another attempt.
3. **Explain the streaming trade-off.** Shorter segments let the demo show a quality change quickly. The main upload pipeline uses six-second segments, which reduces segment requests for longer videos.
4. **Show how you verified it.** The backend tests cover queue recovery, timeouts, retries, and cancellation. The media integration test sends a real FFmpeg workload through the HTTP upload route and reports both HLS checks and latency during encoding.

---

## Engineering trade-offs

The JSON catalog uses atomic file replacement and requires one API process per data and media directory. FFmpeg runs in subprocesses with a configurable concurrency limit on the same host. Retries start encoding from the beginning. Queue timings cover the current submission and most recent attempt. The queue and media use the deployment volumes, Redis stores authentication state, and Socket.IO rooms live in memory. Multiple API replicas would need transactional job claims, shared media storage, and a Socket.IO adapter. The repository includes a separate AWS media template for testing managed transcoding.
