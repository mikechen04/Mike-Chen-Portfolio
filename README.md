# Mike Chen's portfolio

https://portfolio.aheriez.cafe

There are two versions, linked to each other:

- `/drive/`: a 3D night drive built with three.js, from a café at sunset, past billboards for three projects, to sunrise on the coast
- `/`: a regular one-page portfolio with the same theme, built with React, [beUI](https://beui.dev) components, and three.js

The git tag `night-drive-v1` marks the drive as it was first finished.

`music/` holds the background song and the small player both versions share. To change the song, replace `campfire.mp3` and update the length and credit at the top of `player.js`, plus the credit in each footer. The current song is [A Small Fire Will Do](https://opengameart.org/content/a-small-fire-will-do-calming-loop) by Cal McEachern (CC0).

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

- `src/content.ts`: projects, skills, and contact details. Projects with a `stat` (a user count) are also shown in the Featured section
- `src/App.tsx`: the page
- `src/scene.ts`: the 3D mountain lake
- `src/beui/`: component source copied from beUI (MIT licence, included)

The homepage lists every project. The drive only has the main three, and opens the homepage when you scroll past the end. Each version has its own copy of the words, so update both when a shared project changes. Both link to `Mike_Chen_Resume.pdf` in the repo root; replace that file to update the resume.
