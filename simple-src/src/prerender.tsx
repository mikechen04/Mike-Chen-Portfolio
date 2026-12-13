// Runs after the build: writes the page's words into index.html so it reads without JavaScript.
import { readFileSync, writeFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { App } from './App';

const file = new URL('../../simple/index.html', import.meta.url);
const empty = '<div id="root"></div>', html = readFileSync(file, 'utf8');
if (!html.includes(empty)) throw new Error('Nowhere to put the prerendered page');
writeFileSync(file, html.replace(empty, () => `<div id="root">${renderToStaticMarkup(<App />)}</div>`));
