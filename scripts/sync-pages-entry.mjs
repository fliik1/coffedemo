import { readFile, writeFile } from 'node:fs/promises';

const builtEntry = new URL('../dist/app.html', import.meta.url);
const artifactEntry = new URL('../dist/index.html', import.meta.url);
const branchEntry = new URL('../index.html', import.meta.url);
const html = await readFile(builtEntry, 'utf8');

if (!html.includes('./assets/')) {
  throw new Error('The Vite build has no relative asset URLs to publish.');
}

// Actions publishes dist as its root; branch-based Pages publishes this repo root.
await writeFile(artifactEntry, html);
await writeFile(branchEntry, html.replaceAll('./assets/', './dist/assets/'));
