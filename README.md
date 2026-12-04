# Gods of Roofing

Static site and API Worker deployed with Cloudflare Workers Static Assets.

## Local development

Run `npx wrangler dev` from the repository root, then open the local URL Wrangler prints.

## Deploy

Run `npx wrangler deploy` from the repository root. This deploys the files in `public/` and the
`/api/latest-shorts` endpoint together.
