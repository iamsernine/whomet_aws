# Whomet

Who did I meet? A private, conversation-first relationship memory assistant.

Whomet remembers who you met, what you discussed, and who might help with a later goal. There is one persistent conversation per user. Contacts can be captured from typed notes, browser voice dictation, business-card OCR, or a pasted LinkedIn profile URL.

## Architecture

- Next.js App Router, TypeScript, Tailwind CSS
- AWS Amplify Gen 2: Cognito email/password auth, Amplify Data with owner authorization
- Authenticated `POST /api/chat` for routing, persistence, and replies
- OpenAI Responses API with structured outputs, server-side only
- Two-tier models: a small router, then a stronger model that independently checks scope and evidence
- Browser Speech Recognition for voice
- Tesseract.js for client-side business-card OCR
- LinkedIn URLs are stored only; profile text must be pasted by the user

OpenAI is the only paid product dependency. Voice, OCR, and LinkedIn handling do not use paid speech, vision, or data-broker APIs.

## Local setup

1. Install Node.js 22+ and npm.
2. Copy `.env.example` to `.env.local` and set `OPENAI_API_KEY`. Keep the real key out of `.env.example`.
3. Configure AWS credentials for Amplify Gen 2 with `npx ampx configure profile`.
4. Install packages:

```bash
npm install
```

5. Deploy a personal sandbox and generate outputs:

```bash
npx ampx sandbox --once
```

6. Start the app:

```bash
npm run dev
```

`amplify_outputs.json` is generated and must not be committed.

## Environment variables

| Name | Where | Purpose |
| --- | --- | --- |
| `OPENAI_API_KEY` | server / Amplify Hosting environment variable | OpenAI access. Never expose in the browser. |
| `OPENAI_ROUTER_MODEL` | server | Default `gpt-6-luna` |
| `OPENAI_MAIN_MODEL` | server | Default `gpt-6.1-terra` |

## Data and privacy

Every Contact, Memory, ChatMessage, PendingState, and UsageLog record is owner-authorized. The server never trusts a client-supplied user id.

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

- The project brief requires Amplify Gen 2, Cognito, and Amplify Data.
- Classic Amplify Hosting still lists a 12-month free tier: 1,000 build minutes, 5 GB stored, 15 GB served, 500,000 SSR requests. After that, hosting is pay-as-you-go.
- Cognito Lite/Essentials includes 10,000 monthly active users.
- AppSync GraphQL free tier is 250,000 operations for 12 months, then $4 per million.
- DynamoDB always-free allowance is 25 GB storage plus provisioned capacity as published by AWS.
- New AWS accounts after 15 July 2025 may receive credits instead of the older 12-month free-tier bundle. Confirm the current account offer before deploying.
- Amplify Gen 3 Basic is a separate $0 plan. This repo follows the project brief and uses Gen 2.

Hosting, sandbox resources, and any usage beyond free allowances can create AWS charges. Nothing in this README is a promise that AWS usage is permanently free.

## Hackathon notes

Official source checked 31 December 2026: [Amplify Your Ideas](https://builder.aws.com/build/hackathons/f6996585-e410-3e91-911c-cffaf779e7ae). The public page lists a 15 January 2027 deadline, Amplify deployment, a live URL, a GitHub repo with README, a demo video, a Builder Center article, a category tag, and proof that the Amplify skill was installed and used. Eligibility and the full Rules tab still need to be confirmed by the participant. This repository is not a submission.

The official AWS Amplify skill was installed locally with:

```bash
npx skills add aws/agent-toolkit-for-aws/skills --skill aws-amplify
```

OpenUI MCP at `https://openui.lol/api/mcp` returned 401 without OAuth, and full-library search required sign-in. The UI therefore uses conservative ChatGPT-style chat conventions: centered conversation, compact header, contacts drawer, and a bottom composer.

## Tests

```bash
npm test
```

These tests cover LinkedIn URL validation, identity keys, ranking humility, rate limiting, and prompt-injection wrapping. They do not claim live AWS or OpenAI results.

## Deploy

After the app is in a GitHub repository:

1. Open the Amplify console in the AWS Region you want to use.
2. Choose **Create new app** / **Start with an existing app**, then **GitHub**.
3. Authorize GitHub, select `iamsernine/whomet_aws`, and use branch `main`.
4. Keep the included `amplify.yml`. It deploys the Gen 2 backend, then builds Next.js 15 SSR.
5. Create or attach a service role that can deploy the Amplify Gen 2 backend. If the first backend build fails with AccessDenied, attach `AmplifyBackendDeployFullAccess` to that role.
6. Add Hosting environment variables `OPENAI_API_KEY`, `OPENAI_ROUTER_MODEL`, and `OPENAI_MAIN_MODEL`. Do not prefix them with `NEXT_PUBLIC_`.
7. Redeploy after the variables are saved, then confirm the public URL yourself.

This README does not claim a successful deployment.

## Known limitations

- Amplify sandbox and Hosting were not deployed from this workspace because AWS CLI credentials were not available.
- OpenUI design references were not retrieved.
- Browser speech support varies.
- OCR quality depends on the photo.
- LinkedIn enrichment requires pasted profile text.
- Recommendations are estimated fit from your notes, not a promise that someone will help.
