# Test log

Date: 31 December 2026

These are actual results from this workspace. AWS account credentials were not available, so no Amplify app was created or deployed from here. The OpenAI key was checked against the models endpoint only.

## Commands

- `npx tsc --noEmit` — passed after the Amplify backend migration
- `npm test` — 5 passed, 0 failed
- `npm run lint` — 0 errors, 4 existing `<img>` warnings
- `npm run build` — compiled successfully on Next.js 15.5.31
- `aws --version` — `aws-cli/2.44.11`
- `aws amplifygen3 local init --type fullstack --app whomet-aws` — created `amplify.jsonc` and installed the Gen 3 client SDK
- `aws amplifygen3 app list` — failed: AWS credentials not found
- `aws amplifygen3 local run` — did not start. The AWS CLI hung on IPv6 connections from this machine to AWS endpoints. Docker itself could pull from `public.ecr.aws`.

## Earlier Gen 2 results

- `npx ampx sandbox --once` — failed: no AWS credentials on this machine
- Browser load of `http://localhost:3000` before this migration — setup heading rendered

## Not tested live

- Local or deployed signup, login, and password reset
- Owner isolation between two users
- OpenAI extraction, routing, and recommendations
- Voice, camera, and OCR in a real browser session
- Amplify preview or production deployment
