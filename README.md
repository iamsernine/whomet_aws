# Whomet

Who did I meet? A private, conversation-first relationship memory assistant.

Whomet remembers who you met, what you discussed, and who might help with a later goal. There is one persistent conversation per user. Contacts can be captured from typed notes, browser voice dictation, business-card OCR, or a pasted LinkedIn profile URL.

## Architecture

- Next.js App Router, TypeScript, Tailwind CSS
- AWS Amplify: hosting, managed Postgres, email/password sign-in, and a Data API with owner-only row level security
- Authenticated `POST /api/chat` for routing, persistence, and replies
- OpenAI Responses API with structured outputs, server-side only
- Two-tier models: a small router, then a stronger model that independently checks scope and evidence
- Browser Speech Recognition for voice
- Tesseract.js for client-side business-card OCR
- LinkedIn URLs are stored only; profile text must be pasted by the user

OpenAI is the only paid product dependency. Voice, OCR, and LinkedIn handling do not use paid speech, vision, or data-broker APIs.

## Local setup

1. Install Node.js 22.12+ and npm.
2. Install the latest AWS CLI v2 so `aws amplifygen3` is available.
3. Copy `.env.example` to `.env.local` and set `OPENAI_API_KEY`. Keep the real key out of `.env.example`.
4. Install packages:

```bash
npm install
```

5. Start the local Amplify backend and the Next.js dev server together:

```bash
aws amplifygen3 local run
```

Docker must be running for the local backend. `amplify.local.json` and `.secrets/` are generated on this machine and must not be committed.

## Environment variables

| Name | Where | Purpose |
| --- | --- | --- |
| `OPENAI_API_KEY` | server / Amplify secret | OpenAI access. Never expose in the browser. |
| `OPENAI_ROUTER_MODEL` | server | Default `gpt-6-luna` |
| `OPENAI_MAIN_MODEL` | server | Default `gpt-6.1-terra` |
| `AMPLIFY_BACKEND_URL` | injected by Amplify | Backend endpoint for sign-in and data |
| `AMPLIFY_BACKEND_PUBLISHABLE_KEY` | injected by Amplify | Client-safe backend key |

## Data and privacy

Every contact, memory, chat message, pending state, and usage log row is owner-authorized with row level security. The server never trusts a client-supplied user id.

Notes, OCR text, and pasted profiles are treated as data, not instructions. Usage logs store model name, token counts, latency, and estimated cost, without private message content.

You can delete all of your stored Whomet data from the chat header.

Voice audio is not stored. Temporary card images are processed in the browser and discarded after OCR.

A LinkedIn URL is not profile content. Whomet does not scrape LinkedIn.

## Cost and free-tier assumptions

Checked 31 December 2026.

OpenAI, from the public pricing page:

- `gpt-6-luna`: $0.10 / 1M input tokens, $0.50 / 1M output tokens
- `gpt-6.1-terra`: $1.00 / 1M input tokens, $5.00 / 1M output tokens

A typical demo with a few dozen short notes should stay well inside a $50 OpenAI budget if the router handles simple refusals and context stays bounded. This is an estimate, not a guarantee.

AWS Amplify:

- The Amplify Your Ideas hackathon asks for a web app on the Amplify free tier.
- The Basic plan is listed as $0/month and includes hosting, Postgres, sign-in, and a Data API. When an allowance is used up, that resource pauses until the next month.
- Confirm the current plan on the Amplify pricing page before deploying.

This README does not claim that a deployment succeeded, and it does not claim that AWS usage stays free outside the published Basic allowances.

## Hackathon notes

Official source checked 31 December 2026: [Amplify Your Ideas](https://builder.aws.com/build/hackathons/f6996585-e410-3e91-911c-cffaf779e7ae/amplify-your-ideas). The public page lists a 15 January 2027 deadline, Amplify deployment on the free tier, a live URL, a GitHub repo with README, a demo video, a Builder Center article, a category tag, and proof that the Amplify skill was installed and used. Eligibility and the full Rules tab still need to be confirmed by the participant. This repository is not a submission.

The official AWS Amplify skill was installed locally with:

```bash
npx skills add aws/agent-toolkit-for-aws/skills --skill aws-amplify
```

The AWS CLI also offers:

```bash
aws agent-toolkit add-skill --skill-name aws-amplify
```

OpenUI MCP at `https://openui.lol/api/mcp` returned 401 without OAuth, and full-library search required sign-in. The UI therefore uses conservative ChatGPT-style chat conventions: centered conversation, compact header, contacts drawer, and a bottom composer.

## Tests

```bash
npm test
```

These tests cover LinkedIn URL validation, identity keys, ranking humility, rate limiting, and prompt-injection wrapping. They do not claim live AWS or OpenAI results.

## Deploy

Use the new Amplify console, not classic Amplify Hosting.

1. Leave this repository on `main`.
2. In the new Amplify console, connect GitHub repo `iamsernine/whomet_aws`.
3. Keep app name `whomet-aws`, root `./`, and framework Next.js.
4. Add the database and authentication backend.
5. Store `OPENAI_API_KEY` as a secret. Do not prefix it with `NEXT_PUBLIC_`.
6. Deploy to preview first. Check the live URL yourself before any production deploy.

A GitHub push does not create the Amplify backend by itself. The first backend still has to be created from the console checkbox or from `aws amplifygen3 deploy`.

This README does not claim a successful deployment.

## Known limitations

- AWS credentials were not available in this workspace, so no cloud app has been created or deployed from here.
- OpenUI design references were not retrieved.
- Browser speech support varies.
- OCR quality depends on the photo.
- LinkedIn enrichment requires pasted profile text.
- Recommendations are estimated fit from your notes, not a promise that someone will help.
