import starlight from '@astrojs/starlight';
import { defineConfig } from 'astro/config';
import starlightLinksValidator from 'starlight-links-validator';

export default defineConfig({
  site: 'https://jest-express.js.org',
  trailingSlash: 'always',
  integrations: [
    starlight({
      title: 'jest-express',
      favicon: '/rabbit.svg',
      head: [
        {
          tag: 'meta',
          attrs: { property: 'og:image', content: 'https://jest-express.js.org/social.png' },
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
      plugins: [starlightLinksValidator()],
      sidebar: [
        { label: 'Getting started', items: [{ autogenerate: { directory: 'getting-started' } }] },
        { label: 'Guides', items: [{ autogenerate: { directory: 'guides' } }] },
        { label: 'Reference', items: [{ autogenerate: { directory: 'reference' } }] },
        { label: 'Migrating to 2.0', slug: 'migrating-to-2' },
      ],
    }),
  ],
});
