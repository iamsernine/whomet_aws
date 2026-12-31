# Whomet implementation notes

Date: 31 December 2026

## Decisions

- The AWS Amplify Your Ideas hackathon requires a live app on the Amplify free tier. AWS now recommends the new Amplify Basic plan for that path.
- The app uses the new Amplify backend: managed Postgres, email/password sign-in, and a Data API with owner-only row level security.
- Next.js stays on 15.5.31, which the new Amplify Next.js adapter supports.
- Email/password is required by the master prompt.
- OpenUI MCP could not be used: `https://openui.lol/api/mcp` returned 401, and full library search redirected to sign-in.
- `gpt-4.1-nano` is listed as shut down. Defaults are `gpt-6-luna` for routing and `gpt-6.1-terra` for extraction and ranking.

## Evidence

- Amplify skill install: `npx skills add aws/agent-toolkit-for-aws/skills --skill aws-amplify`
- Amplify Gen 3 files: `amplify.jsonc`, `migrations/20261231211923_create_whomet_tables.sql`
