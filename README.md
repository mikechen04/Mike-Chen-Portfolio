# Mike Chen's portfolio

https://portfolio.aheriez.cafe

There are two versions, linked to each other:

- `/`: a 3D night drive built with three.js, from a café at sunset, past a billboard for each project, to sunrise on the coast
- `/simple/`: a regular one-page portfolio with the same theme, built with React, [beUI](https://beui.dev) components, and three.js

The git tag `night-drive-v1` marks the drive as it was first finished.

## The drive

There is no build step. The page uses JavaScript modules, so run a local server instead of opening the file directly:

    python -m http.server 8000

- `index.html`: all the words and links
- `js/posters.js`: billboard artwork. To add a project, add an `<article data-stop="name">` in `index.html` and a drawing called `name` at the same position here
- `js/world.js`: the 3D scene and the camera position for each stop
- `js/game.js`: the constellation rhythm game
- `vendor/`: three.js 0.170.0

## The simple version

The source is in `simple-src/`, and the built page in `simple/` is committed so GitHub Pages can serve it. Don't edit `simple/` by hand.

    cd simple-src
    npm install
    npm run dev      # preview while editing
    npm run build    # write the finished page to ../simple

- `src/content.ts`: projects, skills, and contact details. A project's picture is `public/posters/<id>.webp`
- `src/App.tsx`: the page
- `src/scene.ts`: the 3D mountain lake
- `src/beui/`: component source copied from beUI (MIT licence, included)

Projects are listed separately in the two versions, so update both when you add one.
