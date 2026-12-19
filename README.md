# EVLab Software & Plugins

Open-source engineering tools that run in the browser, plus the EVLab Plugin Hub, in one website.

Live address (after you publish): https://engineeringvisuallab.github.io/engineering-visual-softwares

## Pages
- `/` : home, lists the software tools, the workspace and the plugins.
- Software tools: `/wtp`, `/stp`, `/minicad`, `/bim`, `/gis`, `/boq`, `/waterflow`, `/sheet`, `/planner`.
- Plugins: `/plugins` (Plugin Hub) and `/plugins/packs` (plugin packs).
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
- Plugin download files are in `public/downloads/`.
