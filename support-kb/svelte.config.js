import adapter from '@sveltejs/adapter-static';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';
import { mdsvex } from 'mdsvex';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const runbook = resolve(dirname(fileURLToPath(import.meta.url)), 'src/lib/layouts/runbook.svelte');

/** @type {import('@sveltejs/kit').Config} */
const config = {
  extensions: ['.svelte', '.svx'],
  preprocess: [
    vitePreprocess(),
    mdsvex({
      extensions: ['.svx'],
      layout: {
        runbook,
        _: runbook
      },
      layoutPropForwarding: 'runes'
    })
  ],
  kit: {
    adapter: adapter({ fallback: 'index.html' }),
    alias: { '#lib': 'src/lib' },
    prerender: { entries: ['*'] }
  }
};

export default config;
