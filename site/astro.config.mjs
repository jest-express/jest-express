import { glob, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import starlight from '@astrojs/starlight';
import { defineConfig } from 'astro/config';
import starlightLinksValidator from 'starlight-links-validator';

// The Pages workflow sets BASE_PATH to /jest-express until jest-express.js.org is the custom domain.
const base = process.env.BASE_PATH || '/';
const atRoot = base === '/';
const site = atRoot ? 'https://jest-express.js.org' : 'https://jest-express.github.io';

// Astro adds the base to its own assets, but not to links written in pages and Markdown.
const baseLinks = {
  name: 'base-links',
  hooks: {
    'astro:build:done': async ({ dir }) => {
      if (atRoot) return;
      const unprefixed = new RegExp(`( (?:href|src)=")/(?!/|${base.slice(1)}/)`, 'g');
      for await (const file of glob('**/*.html', { cwd: fileURLToPath(dir) })) {
        const url = new URL(file, dir);
        const html = await readFile(url, 'utf8');
        await writeFile(url, html.replace(unprefixed, `$1${base}/`));
      }
    },
  },
};

export default defineConfig({
  site,
  base,
  trailingSlash: 'always',
  integrations: [
    baseLinks,
    starlight({
      title: 'jest-express',
      favicon: '/rabbit.svg',
      head: [
        {
          tag: 'meta',
          attrs: {
            property: 'og:image',
            content: `${site}${atRoot ? '' : base}/social.png`,
          },
        },
        { tag: 'meta', attrs: { name: 'twitter:card', content: 'summary_large_image' } },
      ],
      description: 'Mock Express 5 apps, routers, requests and responses for unit tests.',
      social: [
        {
          icon: 'github',
          label: 'GitHub',
          href: 'https://github.com/jest-express/jest-express',
        },
      ],
      editLink: {
        baseUrl: 'https://github.com/jest-express/jest-express/edit/master/site/',
      },
      customCss: ['./src/styles/docs.css'],
      // The validator rejects links without the base, so it only checks root builds (CI and local).
      plugins: atRoot ? [starlightLinksValidator()] : [],
      sidebar: [
        { label: 'Getting started', items: [{ autogenerate: { directory: 'getting-started' } }] },
        { label: 'Guides', items: [{ autogenerate: { directory: 'guides' } }] },
        { label: 'Reference', items: [{ autogenerate: { directory: 'reference' } }] },
        { label: 'Migrating to 2.0', slug: 'migrating-to-2' },
      ],
    }),
  ],
});
