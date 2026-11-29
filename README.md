# Artifacts

A small static website that lists every artifact in this repository and opens it in place. HTML pages run inside the viewer, Markdown is rendered, JSON is pretty-printed, and every file can also be opened raw in a new tab or on GitHub.

Once GitHub Pages is on (see [Deploy](#deploy)), the site is at `https://offchase.github.io/artifacts/`.

## How it works

Each top-level folder is one artifact, e.g. [`gaming-wheel-under-desk/`](gaming-wheel-under-desk/). `scripts/build-manifest.mjs` scans the folders and writes `artifacts.json`, and the page (`index.html` + `site/`) reads that file to draw the gallery.

For each folder:

| What | Where it comes from |
| --- | --- |
| Title | First `# heading` in the folder's `README.md`, else the page's `<title>`, else the folder name |
| Description | First paragraph after that heading |
| What opens | `index.html`, else the first other `.html` file, else the README |
| Card image | `preview.png`, `.jpg`, `.webp`, `.avif`, `.gif` or `.svg` in the folder (16:10 looks best) |
| Files listed | Every file at the top of the folder, except the preview and dotfiles |
| Updated date | Last commit that touched the folder |

Folders starting with `.` or `_`, plus `site/`, `scripts/` and `node_modules/`, are not artifacts.

Links in the viewer are shareable: `#/gaming-wheel-under-desk` opens the artifact, `#/gaming-wheel-under-desk/BUILD.md` opens one of its files. Artifacts that style themselves from `:root[data-theme]` follow the site's light/dark switch.

## Adding an artifact

1. Create a folder at the top of the repository with an `index.html` (or any page) and a `README.md`.
2. Optionally add a preview image. `npm run previews` screenshots the page into `preview.jpg` for every folder that has none.
3. Run `npm run build` to refresh `artifacts.json` and commit. The deploy rebuilds it anyway, so a stale copy only affects local previews.

## Run locally

Requires Node 18 or newer. The site has no runtime dependencies.

```sh
npm start            # builds artifacts.json and serves the repo at http://localhost:8000
```

Opening `index.html` straight from disk won't work, because browsers block pages loaded from `file://` from reading neighbouring files.

Preview screenshots need Playwright: `npm install`, then `npx playwright install chromium` once, then `npm run previews` (add `-- --force` to retake existing `preview.jpg` files, or pass folder names to limit it).

## Deploy

`.github/workflows/pages.yml` builds `artifacts.json` and publishes the repository to GitHub Pages on every push to `main`. Turn it on once under **Settings → Pages → Build and deployment → Source: GitHub Actions**.

Any other static host works too: run `node scripts/build-manifest.mjs` as the build step and serve the repository root.
