# Test log

Date: 31 December 2026

These are actual results from this workspace. AWS credentials were not available, so Cognito, Amplify Data, and Hosting were not exercised live. The OpenAI key was checked against the models endpoint only.

## Commands

- `npx tsc --noEmit` — passed
- `npm test` — 5 passed, 0 failed
- `npm run build` — compiled successfully
- `npx ampx --version` — `1.10.1`
- `npx ampx sandbox --once` — failed with `InvalidCredentialError`: could not load AWS credentials
- `GET /api/health` before `.env.local` — `{"ok":true,"amplifyConfigured":false,"openaiConfigured":false}`
- OpenAI models list with the local key — HTTP 200; `gpt-6-luna` and `gpt-6.1-terra` were present
- After moving the key to gitignored `.env.local` — `{"ok":true,"amplifyConfigured":false,"openaiConfigured":true}`
- `npx ampx sandbox --once` — failed: no AWS credentials on this machine
- `npm run build` after pinning Next.js 15.5.31 — compiled successfully
- `POST /api/chat` without Amplify outputs — HTTP 503, Amplify backend is not configured
- `DELETE /api/account` without Amplify outputs — HTTP 503
- Browser load of `http://localhost:3000` — page title Whomet, setup heading rendered

## Not tested live

- Signup, login, password reset
- Owner isolation between two Cognito users
- OpenAI extraction, routing, and recommendations
- Voice, camera, and OCR in a real browser session
- Amplify Hosting deployment
