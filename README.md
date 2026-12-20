# EVLab Software & Plugins

Open-source engineering tools that run in the browser, plus the EVLab Plugin Hub, in one website.

Live address (after you publish): https://engineeringvisuallab.github.io/engineering-visual-softwares

## Pages
- `/` : home, lists the software tools, the workspace and the plugins.
- Software tools built into this app (React): `/wtp`, `/stp`, `/bim`, `/waterflow`, `/boq`, `/planner`.
- Software tools that are separate static pages (plain HTML/JS, no build step), each in its own folder under `public/`: `/cad` (EVLab CAD), `/gis` (EVLab GIS), `/infra` (EVLab Infra), `/potato` (EVLab Potato office suite), `/3dhub` (EVLab 3D Hub). They are copied to the site unchanged.
- Plugins: `/plugins` (list) and `/plugins/<id>` (one plugin: `evarchit`, `evfurniture`, `evmech`, `evmep`).
- EV Software Workspace: `/workspace` (tabs such as `/workspace/audit`) and its intro page `/about`. Projects, datasets and transfers are stored in this site's browser storage, so the tools and the workspace share data.

## Run on your computer
```
npm install
npm run dev
```

## Publish on GitHub Pages
1. On GitHub, create a repository named exactly `engineering-visual-softwares` under the `engineeringvisuallab` account.
2. Push this folder to its `main` branch.
3. In the repository go to Settings > Pages > Build and deployment > Source and choose **GitHub Actions**.
4. The workflow in `.github/workflows/deploy-pages.yml` builds and publishes the site on every push to `main`.

The site base path is taken from the repository name automatically, so the repository name must match the address above.

## Notes
- Link to the main EVLab site is in `src/config.ts`.
- `public/404.html` and the small script in `index.html` make direct links and page refreshes work on GitHub Pages.
- Plugin download files (.rbz) are in `public/downloads/`; each plugin's manual is in `public/plugins/<id>/`.

## Adding another static tool
1. Copy the tool's files (the folder that contains its `index.html`) to `public/<route>/`. Use relative paths inside it.
2. Add an entry to `src/data/evlab-tools.json` with `"kind": "static"` and `"route": "<route>"`.
3. Use one of the icon names already mapped in `src/pages/HomePage.tsx` (or add one there).

SurveyCAD is not published yet: the zip that was supplied is missing files (for example `src/core/geometry.js`, `src/state/project-store.js`, `src/survey/traverse.js`), so it cannot run. Once a complete copy is available, follow the steps above with route `surveycad`.

## Notes on the static tools
- EVLab GIS and EVLab 3D Hub load some libraries from a CDN (unpkg, jsDelivr), so they need an internet connection.
- EVLab Potato is also an Electron desktop app in its own repository; only its browser version is included here.

## Adding a plugin
1. Put the plugin's `.rbz` in `public/downloads/`.
2. Copy its manual (`manual.html` and the files it loads, keeping the same relative folders) to `public/plugins/<id>/<ExtensionName>/manual/`.
3. Add an entry to `src/data/registries/plugins.json` (copy an existing one: id, name, tagline, description, version, file name and size, `manualUrl`, tools, notes). The same file is also kept in the main EVLab site, so copy it there too.
No code change is needed: the plugin list, the home page cards and `/plugins/<id>` pages are built from that file.
