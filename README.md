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

`npm run characters -- scripts/made-up-characters.json` fills the villa with
made-up people. Loading a file again updates looks and the sign over the hot tub. It
keeps names, lines and accounts, because people change those on the website.

## Check it

| Command | What it does |
|---|---|
| `npm run typecheck`, `npm run lint` | Check types and style |
| `npm test` | Rules, API and hook tests |
| `npm run e2e` | Browser tests. Run `npx playwright install chromium webkit` once before |

## Put it online

`npm run release` builds the app, backs up the online database, updates it and
publishes the Worker. It stops at the first problem. Run `npx wrangler login` once before.

Friends get their links on the Friends page, which only the owner sees. It also makes
new links, corrects names and lines, and removes accounts.

`npm run invite -- --remote` creates a person online and prints their link, for example
the owner at the start. Run it in your own terminal window, because it handles a real
email and a working link.

`npm run characters -- "../clipbox data/characters.json" --remote` loads the real
characters. That file is private, so it stays outside the repo.

`npm run gate` checks a release: it signs a made-up `@example.test` person in 8
times. Remove that person from the online database afterwards.

## Backups

`npm run backup` saves the online database to `../clipbox data/backups`, outside the
repo, because it holds real emails. To check or use a backup, load it into an empty
database first:

```sh
npx wrangler d1 execute clipbox --local --persist-to <empty folder> --file <backup>
```

For a mistake in the last 7 days, `npx wrangler d1 time-travel --help` is quicker.

## Credits

The pixel font is [Jersey 15](https://github.com/scfried/soft-type-jersey) by The
Soft Type Project Authors, under the
[SIL Open Font License 1.1](https://openfontlicense.org).

Suggested passwords use the short word list by the
[Electronic Frontier Foundation](https://www.eff.org/dice), licensed under
[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
