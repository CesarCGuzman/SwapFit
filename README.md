# ModHaven

A car modding guide that shows the source for every fitment claim. The name lives in `content/site.json`.

## Run it on Windows

You need [Node.js](https://nodejs.org) 22 or newer. Open PowerShell in this folder.

1. First time only: `npm install`
2. Start it: `npm run dev`
3. Open http://localhost:3000
4. Press Ctrl+C to stop.

## Commands

| Command | What it does |
|---|---|
| `npm run validate` | Checks every content file |
| `npm test` | Runs the tests |
| `npm run build` | Checks content, then builds the finished site into `out/` |
| `npm run preview` | Serves the built site locally |
| `npm run sources:check` | Reports parts that no longer match their source page |
| `npm run draft` | Drafts a new part from a link, for you to finish. See [docs/gathering-data.md](docs/gathering-data.md) |
| `npm run vehicles:update` | Continues or refreshes the NHTSA car list (slow on purpose) |

## Where things are

- `content/`: all cars and parts. See [docs/adding-a-car.md](docs/adding-a-car.md).
- `src/lib/schema.ts`, `rules.ts`: what a content file must contain, and the honesty rules.
- `src/lib/fitment.ts`: decides what fits.
- `src/lib/tire-math.ts`: the tire size calculator. Arithmetic only.
- `src/lib/my-build.ts`: checks the parts a visitor picked. The list stays in their browser.
- `src/lib/data.ts`: the only file pages use to read content. Replace it to move to a database.
- `content/builds/`: real cars and what is on them, shown with the owner's permission.
- `public/data/vehicles/`: cached NHTSA year, make and model list.

Set `NEXT_PUBLIC_SITE_URL` to the real address when building for release; the sitemap uses it.

## Preview on GitHub Pages

`.github/workflows/pages.yml` publishes `main` as a preview after each merge. It is skipped until Pages is turned on: in the repository, open Settings, then Pages, and set Source to "GitHub Actions". To publish without a merge, open Actions, choose "Preview site", then "Run workflow".

The preview is public to anyone with the link, even if the repository is private. It asks search engines not to list it. Pages needs a public repository or a paid GitHub plan.
