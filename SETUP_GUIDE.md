# HarStream setup and deployment

## Run locally

Use Node.js 22 and FFmpeg with `ffprobe` and the `libx264` encoder. The [README](README.md) describes the standalone browser demo and local development commands. Redis is optional in development, where HarStream can keep authentication state in memory. Signup in development uses SMTP if configured or an Ethereal preview when available.

### Test signup and password reset locally

Start a local Mailpit inbox and set the matching values in `backend/.env`. HarStream sends verification and reset messages to the inbox on your machine. This setup applies to development.

```bash
docker run -d --name harstream-local-mail \
  -p 127.0.0.1:1026:1025 -p 127.0.0.1:8026:8025 axllent/mailpit:latest
```

```dotenv
SMTP_HOST=127.0.0.1
SMTP_PORT=1026
SMTP_SECURE=false
SMTP_PREVIEW_URL=http://localhost:8026
EMAIL_FROM=harstream@example.test
```

Restart the API. Use **Open development inbox** on the verification page or open `http://localhost:8026` to find your code. If the container already exists, start it with `docker start harstream-local-mail`.

### HarAI on your Mac

With Ollama running locally, download the Qwen model and set the backend environment values below. Set `TMDB_API_KEY` in `backend/.env` to your TMDB application key or read token to enable server-side discovery. Restart the backend, sign in to HarStream, and open **Har AI**.

```bash
ollama pull qwen3:4b-instruct
```

```dotenv
AI_BASE_URL=http://127.0.0.1:11434/v1
AI_MODEL=qwen3:4b-instruct
AI_TIMEOUT_MS=30000
```

Try comparing two films, then ask which is shorter. Catalog-only replies are labeled if the model is unavailable. [Ollama model](https://ollama.com/library/qwen3:4b-instruct)

### Ask this video

For local semantic search, run `ollama pull nomic-embed-text` and add `VIDEO_AI_EMBED_MODEL=nomic-embed-text` to `backend/.env` alongside the chat model settings above. [Ollama embedding model](https://ollama.com/library/nomic-embed-text)

To generate English transcripts from uploads on macOS, install Whisper.cpp and download its model outside the repository.

```bash
brew install whisper.cpp
mkdir -p "$HOME/.local/share/harstream/models"
curl --fail --location https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-base.en.bin \
  --output "$HOME/.local/share/harstream/models/ggml-base.en.bin"
```

Set `WHISPER_MODEL_PATH` in `backend/.env` to the absolute path of the downloaded file. `WHISPER_LANGUAGE` defaults to `en`. For other languages, use a multilingual Whisper model and set the corresponding language. Restart the API after changing these settings. [Whisper.cpp model files](https://github.com/ggml-org/whisper.cpp/blob/master/models/README.md)

In **Admin**, upload a video and wait until it is ready. Expand **Set up Video AI** on its row and choose **Transcribe audio** or upload a `.vtt` file. Open the upload in the player when the row says **Video AI ready**. Choose **Ask this video**, ask a question about the dialogue, and click a timestamp to seek. The background job continues independently of playback. If an API restart interrupts indexing, the queued job resumes. The index supports uploads up to three hours, and imported caption files are limited to 450 KB.

Play or seek into an indexed video, open **Ask this video**, and choose **Recap to** the current time. HarStream sends dialogue through that point to the model and displays citations from that portion of the video.

The default Docker image supports WebVTT import with a configured HTTPS provider that exposes chat completions and an embeddings endpoint. Set `VIDEO_AI_EMBED_MODEL` to the provider’s embedding model in `deploy/.env`. With a hosted provider, transcript passages and viewer questions are sent to that provider. Automatic transcription requires a local `whisper-cli` and model file. After changing the embedding model, reindex affected uploads from **Admin**.

### Connect AWS on your computer

Use a named AWS CLI profile. Complete the browser sign-in and verify the profile before using it for AWS operations.

```bash
aws configure set region ap-south-1 --profile harstream
aws login --profile harstream
aws sts get-caller-identity --profile harstream
```

For an organization using IAM Identity Center, configure its access portal with `aws configure sso --profile harstream`. [AWS CLI browser sign-in](https://docs.aws.amazon.com/cli/latest/userguide/cli-configure-sign-in.html) · [IAM Identity Center setup](https://docs.aws.amazon.com/cli/latest/userguide/cli-configure-sso.html)

## Deploy the full app on one EC2 instance

The Compose stack runs a Caddy web server, the Express and Socket.IO API, and Redis. The frontend, API, WebSockets, and HLS streams share one HTTPS origin. The API runs FFmpeg on the instance. Docker volumes store account and catalog data, uploaded media, Redis data, and TLS certificates.

1. Prepare a Linux EC2 instance with persistent EBS storage, Docker Engine, and the Docker Compose plugin. Assign a stable public address and point your DNS name at it. Allow inbound TCP 80 and 443. If you use SSH, restrict port 22 to your admin network. [EC2 security group rules](https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/security-group-rules-reference.html) · [Install the Compose plugin](https://docs.docker.com/compose/install/linux/)
2. Copy the project to the instance. From its root, create a private deployment environment file.

   ```bash
   cp deploy/.env.example deploy/.env
   chmod 600 deploy/.env
   openssl rand -hex 32
   ```

3. Set `HARSTREAM_URL` to the public HTTPS URL and set `JWT_SECRET` to the generated value. Configure your SMTP host, credentials, and verified sender address to enable signup and password reset. Use port 587 with STARTTLS or port 465 with `SMTP_SECURE=true`, according to the provider’s settings. Set `VITE_TMDB_API_KEY` for the browser’s movie discovery. Compose also supplies that key to the backend unless you set a separate `TMDB_API_KEY`. Set `AI_BASE_URL`, `AI_MODEL`, and `AI_API_KEY` to enable conversational HarAI through your hosted model provider. Store the model API key in the deployment environment file. [Chat Completions API](https://developers.openai.com/api/reference/resources/chat/subresources/completions/methods/create)
4. Build and start the stack. Caddy requests a TLS certificate for the public domain.

   ```bash
   docker compose --env-file deploy/.env up --build --wait -d
   docker compose --env-file deploy/.env ps
   ```

   Check the API and public demo, replacing the example host with yours. The health response should show `status: ok` and `redis: connected`. The `database` field reports `json_storage_active` with the default storage setup.

   ```bash
   curl --fail https://watch.example.com/api/health
   curl --fail --head https://watch.example.com/demo
   curl --fail --head https://watch.example.com/demo/night-crossing/master.m3u8
   ```

5. Register and verify your first admin account in the app. Stop the API before granting the role so the maintenance command has exclusive access to the account data. Sign in again to activate the new role.

   ```bash
   docker compose --env-file deploy/.env stop api
   docker compose --env-file deploy/.env run --rm api npm run admin:local -- you@example.com --allow-production
   docker compose --env-file deploy/.env up --wait -d
   ```

6. Upload a short clip through **Admin** and wait for it to become ready. Start a **Watch Party** for it, open the invite from a second verified account, then check play, pause, seek, and chat. Verify email delivery, TMDB results, and the optional AI provider with the deployment’s credentials.

Keep regular backups of the Docker volumes or their underlying EBS storage. Watch parties run in the active API process and end when it restarts. Set `MONGODB_URI` only if you need the existing startup migration that imports JSON records into empty MongoDB collections. The application’s account and catalog routes use the persistent JSON volume for their live data.

### Operate the media queue

Set `TRANSCODE_CONCURRENCY` in `deploy/.env` to choose between one and four simultaneous encodes. The default is one. `TRANSCODE_TIMEOUT_MS` defaults to one hour per attempt. Run one API container for each set of catalog and media volumes.

The **Transcode queue** in `/admin` shows occupancy, attempt counts, progress, and queue wait and encode times. Use **Retry** after resolving a retryable failure. After an API restart, queued uploads remain in the queue and interrupted encodes are restarted from their retained source, within the attempt limit. Failed jobs with retained sources take up disk space until retried successfully or deleted. Back up the `app-data` and `video-data` volumes together.

Use `docker compose --env-file deploy/.env logs api` to inspect encoding outcomes and failure messages. For a local reproducible check, run `npm --prefix backend run test:media` with FFmpeg installed.

## AWS media infrastructure template

[The SAM template](backend/aws-template.yaml) provisions S3, CloudFront, and an S3-triggered Lambda that submits MediaConvert jobs. The template is useful for independently testing the proposed AWS media pipeline. Full-app deployments above use FFmpeg. The Express upload endpoint, catalog updates, and watch parties run in the Compose stack.

With AWS CLI credentials and SAM CLI configured, use the following commands to validate the template and review a media stack changeset.

```bash
sam validate --lint --template-file backend/aws-template.yaml --region ap-south-1
AWS_PROFILE=harstream bash backend/deploy.sh dev ap-south-1
```
