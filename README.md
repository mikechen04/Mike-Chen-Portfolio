# Mike Chen's portfolio

https://portfolio.aheriez.cafe

A 3D night drive built with three.js. Scrolling drives from the café at sunset, past a billboard for each project, to sunrise on the coast.

There is no build step. The page uses JavaScript modules, so run a local server instead of opening the file directly:

    python -m http.server 8000

- `index.html`: all the words and links
- `js/posters.js`: billboard artwork. To add a project, add an `<article data-stop="name">` in `index.html` and a drawing called `name` at the same position here
- `js/world.js`: the 3D scene and the camera position for each stop
- `js/game.js`: the constellation rhythm game
- `vendor/`: three.js 0.170.0
