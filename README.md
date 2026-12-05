# Psychology notes

Personal psychology notes, built with Zensical and deployed as a Cloudflare Worker. How that site is built is in `AGENTS.md`. The notes build (`npm run build`, `wrangler.jsonc`, `src/worker.mjs`) is separate from InstaPsych.

## InstaPsych

InstaPsych is a static feed of recent psychology papers. The tagline is “The latest papers from psychology journals”. It is deployed on its own Worker at [https://instapsych.yetanotherchris.dev](https://instapsych.yetanotherchris.dev). Source, data, and `BOT_INSTRUCTIONS.md` live in `instapsych/`. The site base URL is `instapsych/config/site.json`.

```bash
npm install
npm run dev:instapsych
npm run build:instapsych
npm run instapsych:validate
npm run test:instapsych
npm run deploy:instapsych
```

`deploy:instapsych` is `wrangler deploy -c wrangler.instapsych.jsonc`. The build output is `instapsych/dist` and is not committed.
