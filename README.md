# Mike Chen's portfolio

https://portfolio.aheriez.cafe

There are two versions, linked to each other:

- `/drive/`: a 3D night drive built with three.js, from a café at sunset, past a billboard for each project, to sunrise on the coast
- `/`: a regular one-page portfolio with the same theme, built with React, [beUI](https://beui.dev) components, and three.js

The git tag `night-drive-v1` marks the drive as it was first finished.

## The drive

There is no build step. The page uses JavaScript modules, so run a local server from the repo root instead of opening the file directly, then go to http://localhost:8000/drive/:

    python -m http.server 8000

Everything is in `drive/`:

- `index.html`: all the words and links
- `previews/`: the project screenshots on the billboards (2:1, 1280 × 640). To add a project, add an `<article data-stop="name">` in `index.html`, `name` at the same position in the `boards` list in `js/world.js`, and `previews/name.webp`
- `js/cafe.js`: the café sign and window
- `js/world.js`: the 3D scene and the camera position for each stop
- `js/game.js`: the constellation rhythm game
- `vendor/`: three.js 0.170.0

## The simple version

This is the homepage. The source is in `simple-src/`, and the built `index.html` and `assets/` in the repo root are committed so GitHub Pages can serve them. Don't edit those by hand.

    cd simple-src
    npm install
    npm run dev      # preview while editing
    npm run build    # write the finished page to the repo root

- `src/content.ts`: projects, skills, and contact details.
- `src/App.tsx`: the page
- `src/scene.ts`: the 3D mountain lake
- `src/beui/`: component source copied from beUI (MIT licence, included)

Projects are listed separately in the two versions, so update both when you add one. Both link to `Mike_Chen_Resume.pdf` in the repo root; replace that file to update the resume.
