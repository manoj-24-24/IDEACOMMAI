# SignalFlow

An AI-powered thought-to-communication assistant. You speak naturally, SignalFlow transcribes the
recording, extracts keywords and key points, structures the idea, and writes the communication you
need — with the purpose, audience, tone and format you choose.

This repository is at **Milestone 9: quality assurance**. The dashboard, voice capture, session list
and five-step workflow are built and responsive. A recording is transcribed, reviewed and edited,
understood into structured fields the user can correct, shaped by purpose, audience, tone, format and
custom instructions, generated into a communication, and checked by Meaning Protection. Every step
shares one in-memory idea, so selections and edits survive moving between stages, and duplicate AI
requests are blocked. The API routes now enforce request-size limits, per-client rate limits and
no-store responses, and the settings dialog, workflow rail and focus handling were audited for
keyboard access.

## Stack

| Layer      | Choice                                                   |
| ---------- | -------------------------------------------------------- |
| Framework  | Next.js (App Router) + React + TypeScript                |
| Styling    | Tailwind CSS                                             |
| AI         | OpenAI API (chat completions + speech-to-text)           |
| Audio      | Browser `MediaRecorder` API                              |
| Transport  | Next.js route handlers (`/api/*`), server-side only      |
| State      | React `useState` — nothing persisted                     |
| UI         | White/light surfaces, blue→indigo→violet gradients       |

## Constraints (by design)

- No database.
- No Supabase or Firebase.
- No authentication or user accounts.
- Audio recordings are **never saved** — they live in memory as a `Blob` for the current tab only.
- `OPENAI_API_KEY` is read only by server code and never reaches the browser.
- All AI requests go through server-side route handlers.

## Getting started

Requirements: Node.js 20+ (Node 20 LTS or newer) and npm 10+.

```bash
# 1. Install dependencies
npm install

# 2. Create your local environment file
cp .env.example .env.local          # macOS / Linux / Git Bash
copy .env.example .env.local        # Windows (cmd)
Copy-Item .env.example .env.local   # Windows (PowerShell)

# 3. Add your OpenAI API key to .env.local
#    OPENAI_API_KEY=sk-...

# 4. Start the dev server
npm run dev
```

Open http://localhost:3000. The app starts and the UI works without a key, but every AI action
returns a clear `503 NOT_CONFIGURED` until `OPENAI_API_KEY` is set. Restart the server after editing
`.env.local`.

Before opening a pull request, run the full local check:

```bash
npm run lint       # ESLint (Next.js core-web-vitals + TypeScript rules)
npm run typecheck  # tsc --noEmit
npm run build      # production build, also type-checks
```

### Environment variables

Defined in `.env.example`, all server-only:

| Variable                  | Required | Default           | Purpose                                        |
| ------------------------- | -------- | ----------------- | ---------------------------------------------- |
| `OPENAI_API_KEY`          | yes      | —                 | OpenAI key used by the server route handlers   |
| `OPENAI_TEXT_MODEL`       | no       | `gpt-4o-mini`     | Model for understanding, generation and meaning checks |
| `OPENAI_TRANSCRIBE_MODEL` | no       | `gpt-transcribe`  | Model for speech-to-text                       |
| `MAX_AUDIO_BYTES`         | no       | `26214400`        | Max upload size (25 MB)                        |
| `OPENAI_BASE_URL`         | no       | official API      | Optional OpenAI-compatible proxy or local stub |

Anything without a `NEXT_PUBLIC_` prefix stays on the server. Do not add one to the API key.
`src/lib/env.ts`, `src/lib/ai/*` and `src/lib/api/rate-limit.ts` are marked `server-only`, so an
accidental client import becomes a build error instead of a leaked secret.

### Testing voice recording

Recording uses the browser `MediaRecorder` API and works for real. Audio is only uploaded to
`/api/transcribe` when you click **Continue** after recording or **Transcribe recording**, and it is
never written to disk or saved by the app.

1. Run `npm run dev` and open the app on **http://localhost:3000** (microphone access requires a
   secure context: `localhost` or HTTPS).
2. Click **Start Recording** and allow the permission prompt. The timer runs and the waveform moves
   with your voice.
3. Click **Stop Recording**, then **Continue** to upload the clip, watch the transcription loader
   and edit the transcript that comes back.
4. To check failure handling, block the microphone in the browser's site settings and try again.
   No microphone, a busy device, a disconnected device and an empty capture each show a specific
   message with a retry path.

On a phone, open the app over HTTPS (for example a tunnel to your dev server). iOS Safari needs the
`playsInline` audio element that the player already sets. Recordings are capped at 10 minutes.

### Testing idea understanding

After a transcript exists (recorded or typed), click **Continue to Understand My Idea**. The server
sends the edited transcript to the text model, validates the JSON response with Zod, and returns the
structured result.

1. Confirm the main idea, colored keywords, key points, supporting details, problems, proposed
   solutions, requirements, desired outcome and missing information all render from your words.
2. Click **Edit results** and correct a point. Edits are stored with the session and survive reruns
   only until the next run replaces them.
3. Change the transcript, then note the “transcript changed” hint and **Re-run** to refresh the
   understanding.
4. To check failure handling, use a keyless or invalid `OPENAI_API_KEY`. The existing results stay
   on screen, an error explains the problem, and **Try again** recovers once the key is valid.

### Testing communication requirements

With an understanding on screen, choose one option in each of the four groups: purpose, audience,
tone and format. Add custom instructions, then press **Generate My Communication**.

1. Generation stays disabled until all four groups are chosen. The hint names whichever ones are
   still missing, and it explains when understanding must be run or re-run first.
2. Every option can be changed at any time; selections and instructions live only in React state.
3. The request sends the original transcript, the extracted idea fields, all four selections and the
   custom instructions to `/api/generate`. The result appears in step 5.
4. The result screen shows the generated title, complete message, key takeaways and suggested next
   action. **Edit Message** makes the title, message, takeaways and next action editable; **Copy
   Message** copies the title and message; **Regenerate** replaces the result using the original
   transcript and current requirements; **Start New Idea** opens a fresh session at the recorder.
5. A “Review before sending” state appears when the engine reports that important context may be
   missing.
6. With a keyless or invalid `OPENAI_API_KEY`, generation fails with a clear error while any
   previously generated communication stays visible; press Generate or Regenerate again after fixing
   the key.
7. Resize to a phone width: the option cards collapse, result actions wrap, and the page does not
   scroll sideways.

### Testing Meaning Protection

Every generation and regeneration automatically sends the original transcript, the extracted main
idea, the original key points and the generated message to `/api/validate`. The result appears in
the **Meaning Protection** section of step 5.

1. A successful check shows either **Meaning preserved** or **Review needed**, the overall
   assessment, and any missing points, unsupported additions, potential meaning changes and
   suggested corrections. When the message appears to preserve meaning, the findings are empty.
2. Edit the title or message. The section changes to **Check outdated** and explains that the
   result changed; press **Check again** to review the edited wording.
3. To see the serious-warning path, generate from a tentative transcript (for example, “maybe a
   trial in the spring, I'm not committing yet”) and inspect a message that turns it into a firm
   commitment. The section explains the problem and offers **Edit message** and **Regenerate** in
   place.
4. Validation is AI-assisted, not a correctness guarantee: the panel always says so and keeps you
   as the final judge. It never edits the message for you.
5. With a keyless or invalid `OPENAI_API_KEY`, generation still returns a result and the meaning
   check shows a recoverable error. Fix the key, then press **Check again**.
6. Resize to a phone width: findings stack in one column and the panel does not scroll sideways.

### Testing the complete journey

Run this on desktop and again at a phone width.

1. Click **Start Recording**, allow the microphone, speak, then **Stop Recording**. Check that
   **Play Recording**, **Delete Recording** and **Continue to transcript** appear; play the clip.
2. Continue to the transcript. While transcription runs the transcript panel shows its loading state,
   and failures offer **Try again**. Review and edit the returned text.
3. Click **Continue to Understand My Idea**. The main idea, colored keywords and every key point
   render. Open **Edit results**, correct a point and finish editing; the edit is kept.
4. Choose a purpose, audience, tone and format and add custom instructions. Jump to another stage
   with the workflow rail and back; every choice and the instructions are still selected.
5. Press **Generate My Communication**. Generation and the automatic Meaning Protection check show
   loading states. The final title, message, takeaways, next action and requirements are displayed.
6. Use **Edit Message**, **Copy Message**, **Regenerate**, **Check again** and **Start New Idea**. An
   edited result marks its meaning check outdated until it is checked again.
7. Double-click a generate or check action: only one request is sent. Error paths explain the
   problem and keep the existing result; retry after the problem is fixed.
8. Open **Settings → Clear session ideas** and confirm every idea, transcript, result and recording
   is gone. Nothing is written to a database or saved across refresh.

### Security and privacy

- **Keys stay server-side.** `OPENAI_API_KEY` is read only in server modules marked `server-only`.
  No secret uses a `NEXT_PUBLIC_` prefix, and nothing is embedded in the browser bundle.
- **Bounded input.** JSON AI routes reject bodies over 256 KB before parsing (`413`), then apply Zod
  schemas: transcript 3–20,000 characters, custom instructions ≤ 800, enums for every selection.
  Transcription caps uploads at `MAX_AUDIO_BYTES`, rejects empty or tiny files, checks the MIME type
  and the container signature, and reads audio into memory only.
- **Rate limiting.** `src/lib/api/rate-limit.ts` keeps an in-memory sliding window per client
  address: transcription 6/minute, understanding 20/minute, generation 15/minute and meaning checks
  20/minute. Blocked requests return `429 RATE_LIMITED` with `Retry-After` and `X-RateLimit-*`
  headers. This is per process, so a multi-instance deployment should also use a platform rate
  limit.
- **No sensitive logging.** No route or AI service logs transcripts, audio, generated text or keys.
  Only Next.js request lines (method, path, status) appear in the server console.
- **Nothing stored.** No database, ORM, local storage, IndexedDB or filesystem writes exist.
  Recordings and transcripts live in memory for the tab; responses are sent with
  `Cache-Control: no-store`.
- **Safe errors.** Provider failures map to fixed messages (`429`, `502`, `503`), malformed model
  output becomes a generic `502`, and no stack trace or upstream detail reaches the browser.

### Scripts

```bash
npm run dev        # dev server on http://localhost:3000
npm run lint       # ESLint (Next.js core-web-vitals + TypeScript)
npm run build      # production build (also type-checks)
npm run start      # serve the production build
npm run typecheck  # TypeScript with no emit
```

## Project structure

```
src/
  app/
    layout.tsx              Root layout + metadata
    page.tsx                Home page (server component)
    globals.css             Tailwind entry + global styling
    api/
      transcribe/route.ts   POST multipart audio -> transcript
      understand/route.ts   POST transcript -> validated idea understanding
      generate/route.ts     POST idea + requirements -> final communication
      validate/route.ts     POST transcript + message -> AI meaning audit
  components/
    layout/                 AppHeader, Hero, SiteFooter
    voice/                  RecorderPanel + useVoiceRecorder hook
    idea/                   Workbench, transcript, analysis, keyword/key-point components
    communication/          Tone/format controls, draft panel, validation summary
    shared/                 Button, Card, Badge, Field, Spinner, EmptyState, ErrorBanner, CopyButton
  lib/
    ai/                     OpenAI client, prompts, JSON parsing, per-capability services
    audio/                  MediaRecorder wrapper and formatting helpers
    meaning.ts              Meaning-check mapping and staleness helpers
    api/                    Server response helpers and the typed browser client
    constants.ts            Purpose/audience/tone/format options shared by UI and API
    env.ts                  Server-only environment access
  types/
    index.ts                Shared domain and API types
```

### Layering rules

- `components/` never imports from `lib/ai` (server-only) — it talks to `/api/*` through
  `lib/api/client.ts`.
- Route handlers do exactly three things: validate input, call a service, map errors to JSON.
- `lib/ai/*` owns prompts, provider calls and normalisation; it is tagged `server-only`.
- `lib/audio/*` owns browser audio concerns; no React inside, so it is testable on its own.
- Types are the shared contract, with no runtime dependencies.

## API contracts

All responses are JSON, sent with `Cache-Control: no-store`. Errors use
`{ "error": { "code": string, "message": string } }` with meaningful status codes (400, 413, 415,
422, 429, 502, 503). JSON routes cap bodies at 256 KB and every AI route is rate limited per client
address (`429` plus `Retry-After`).

**`POST /api/transcribe`** — `multipart/form-data` with `audio` (File).

```json
{ "text": "…", "model": "gpt-transcribe" }
```

Accepts up to 25 MB (`MAX_AUDIO_BYTES`) of WebM, Ogg, MP4/M4A, MP3, WAV or FLAC. The server checks
the size, MIME type and container signature before calling OpenAI, and the audio is never written
to disk. Provider failures map to 422 (unreadable audio), 429 (rate limited), 502 (upstream) or
503 (missing/invalid key).

**`POST /api/understand`** — `{ "transcript": "…" }` (3–20,000 characters)

```json
{
  "main_idea": "…",
  "intent": "…",
  "highlighted_keywords": ["…"],
  "key_points": ["…"],
  "supporting_details": ["…"],
  "problems": ["…"],
  "proposed_solutions": ["…"],
  "requirements": ["…"],
  "desired_outcome": "…",
  "missing_information": ["…"],
  "clarification_questions": ["…"]
}
```

The transcript is validated with Zod, sent to `OPENAI_TEXT_MODEL` with strict “use only the
transcript, never invent” instructions, and the model's JSON is validated again. Missing fields are
treated as empty, malformed output is a 502, and provider failures map to 429/502/503. Empty arrays
mean “nothing identified”, never guessed content.

**`POST /api/generate`** — `{ "transcript": "…", "main_idea": "…", "highlighted_keywords": ["…"], "key_points": ["…"], "supporting_details": ["…"], "purpose": "explain", "audience": "manager", "tone": "professional", "format": "email", "custom_instructions": "…" }`

```json
{
  "title": "…",
  "generated_message": "…",
  "key_takeaways": ["…"],
  "suggested_next_action": "…",
  "clarification_needed": false
}
```

Supported purposes: `explain`, `inform`, `request`, `convince`, `teach`, `propose`,
`solve-a-problem`, `give-feedback`.

Supported audiences: `friend`, `student`, `teacher`, `manager`, `employee`, `customer`,
`business-partner`, `general-audience`, `other`.

Supported tones: `simple`, `professional`, `friendly`, `persuasive`, `technical`, `confident`,
`empathetic`.

Supported formats: `email`, `whatsapp`, `short-message`, `detailed-explanation`, `summary`,
`presentation-outline`, `speech`, `report`.

`custom_instructions` is optional (up to 800 characters). The request is validated with Zod, the
prompt includes the original transcript as the source of truth, the extracted idea fields, every
selection and the custom instructions, and the model's JSON is validated with Zod again. The prompt
requires preserving intention and position, including every important point, removing repetition,
following the audience/tone/format, and never inventing unsupported information. 

A missing title or message, malformed JSON, or a non-JSON provider response becomes a 502;
provider failures map to 429/502/503.

**`POST /api/validate`** — `{ "transcript": "…", "main_idea": "…", "key_points": ["…"], "generated_message": "…" }`

```json
{
  "meaning_preserved": true,
  "missing_points": ["…"],
  "added_information": ["…"],
  "meaning_changes": ["…"],
  "warnings": ["…"],
  "overall_assessment": "…"
}
```

This is the Meaning Protection endpoint. The request is validated with Zod, the model compares the
message with the original transcript, main idea and key points, and the returned JSON is validated
again. It checks preservation of important points, meaning changes, unsupported additions,
suggestions turned into commitments, opinions presented as facts, omitted conditions and whether
the message still serves the user's intent. `warnings` are short suggested corrections. The check is
AI-assisted and does **not** guarantee correctness. Malformed output is a 502; provider failures map
to 429/502/503. It never rewrites the message.

## Quality assurance status

Last review: `npm run lint`, `npm run typecheck` and `npm run build` all pass. The API was exercised
against an OpenAI-compatible stub with a scripted probe (40 checks) covering:

- transcription: valid WebM, empty file, renamed non-audio, unsupported MIME, oversized upload,
  missing field, and a `429` after the allowed burst;
- understanding and generation: valid requests, wrong types, over-long transcripts, oversized JSON
  bodies, invalid enums, over-long custom instructions, and all eight output formats with different
  tones/purposes;
- Meaning Protection: the six-key contract and empty-message rejection;
- error hygiene: malformed model output becomes a generic `502`, a missing key becomes
  `503 NOT_CONFIGURED`, and no stack traces or provider details leak;
- response headers: `Cache-Control: no-store` and `X-RateLimit-*`.

The UI was checked in a browser at 1440 px and 390 px: the complete journey (type a transcript →
understand → choose requirements → generate → automatic meaning check), edit marking the check
outdated, provider-down error with the previous result kept, and recovery after retry. Microphone
permission denial, an empty capture, the settings dialog (focus moves inside, Tab is trapped,
Escape closes and restores focus) and document-level horizontal overflow were also verified.

### Known limitations

- **No live API key in this checkout.** Every AI response was produced by a deterministic stub. The
  request/response contracts, error handling and rate limits are verified; the *quality* of real
  transcription, understanding, generation and meaning checks is not. Accents, mixed-language input
  and mis-heard words need a run with a real `OPENAI_API_KEY`.
- **No physical microphone in the test browser.** Recording used an injected synthetic
  `MediaStream`; denial, empty-capture and device-error paths were simulated. Real device capture
  and a 10-minute recording were not run end to end.
- **No automated test suite.** No test runner is configured; the checks above were a local probe
  plus manual browser verification.
- **Rate limiting is per server process** (in-memory). Use a platform rate limit in front of a
  multi-instance deployment.
- Meaning Protection is AI-assisted and explicitly not a guarantee of correctness.

## Current scope and next steps

In scope now: the full dashboard UI, working MediaRecorder capture with in-memory playback,
speech-to-text through `/api/transcribe`, the understanding engine behind `/api/understand` with
Zod-validated structured output, a rich screen with colored keywords, editable extracted points and
reruns, the four-group communication requirements screen with custom instructions, the message
generation engine through `/api/generate`, an editable result screen with takeaways and next action,
the Meaning Protection audit with in-place findings and recovery actions, duplicate-request guards
for every AI call, retry paths, responsive layouts, request-size and rate limits, keyboard-accessible
dialogs and the modular architecture above.

No mock or sample messages exist in the workflow: the communication panel stays empty until the
user generates it. Requirements, generated results and meaning checks are stored in React state
only and disappear on refresh.

Next milestones: an automated test suite, streaming responses, refinement conversations and a
side-by-side before/after meaning view. Nothing is persisted at any stage.

## Notes

- Browser support: Chrome, Edge and Safari 14.1+ expose `MediaRecorder`. Firefox works with
  `audio/ogg`. If the microphone is unavailable, the transcript textarea can be used directly.
- Recordings are held as object URLs and revoked when discarded or replaced. Closing the tab
  destroys them.
- A 25 MB upload limit is enforced on the server; roughly ten minutes of speech.
