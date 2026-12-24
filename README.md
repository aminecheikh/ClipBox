# ClipBox

A cheerful pixel web app for a group of friends spread over many countries. It
helps them find dates for their next trip together.

It is being built. The design and the plans are in `docs/superpowers/`.

## Run it on your computer

You need Node 24 or newer.

```sh
npm install
npx wrangler d1 migrations apply clipbox --local
npm run dev
```

The app is then at `https://localhost:8787`. The browser warns about the
certificate, because it was made on your computer. `npm run invite` creates a
person and prints their link.

## Check it

| Command | What it does |
|---|---|
| `npm run typecheck`, `npm run lint` | Check types and style |
| `npm test` | Rules, API and hook tests |
| `npm run e2e` | Browser tests. Run `npx playwright install chromium webkit` once before |

## Put it online

`npm run release` builds the app, updates the online database and publishes the
Worker. Run `npx wrangler login` once before.

`npm run invite -- --remote` creates a person online and prints their link. Run it
in your own terminal window, because it handles a real email and a working link.

`npm run gate` checks a release: it signs a made-up `@example.test` person in 8
times. Remove that person from the online database afterwards.

## Credits

Suggested passwords use the short word list by the
[Electronic Frontier Foundation](https://www.eff.org/dice), licensed under
[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
