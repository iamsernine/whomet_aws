# Whomet implementation notes

Date: 31 December 2026

## Decisions

- Empty workspace, so the official Amplify skill default would have been Gen 3. The master prompt explicitly requires Amplify Gen 2, Cognito, and Amplify Data, so this app uses Gen 2 (`defineAuth`, `defineData`, `npx ampx`).
- Classic Amplify Hosting docs checked 31 December 2026 still list Next.js SSR support through Next.js 15, so the app is pinned to Next.js 15.5.31.
- Email/password is required by the master prompt.
- OpenUI MCP could not be used: `https://openui.lol/api/mcp` returned 401, and full library search redirected to sign-in.
- `gpt-4.1-nano` is listed as shut down. Defaults are `gpt-6-luna` for routing and `gpt-6.1-terra` for extraction and ranking.

## Evidence

- Amplify skill install: `npx skills add aws/agent-toolkit-for-aws/skills --skill aws-amplify`
