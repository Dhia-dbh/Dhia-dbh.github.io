import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { renderSeoContent } from './src/content/seo.ts';
import { profile, seo } from './src/content/site.ts';

/** Prerenders title, meta tags and the crawlable content copy into index.html. */
function seoPlugin(): Plugin {
  return {
    name: 'portfolio-seo',
    transformIndexHtml(html) {
      const url = profile.siteUrl.startsWith('http') ? profile.siteUrl : '';
      return html
        .replaceAll('%SEO_TITLE%', seo.title)
        .replaceAll('%SEO_DESCRIPTION%', seo.description)
        .replaceAll('%SEO_OG_IMAGE%', url ? new URL(seo.ogImage, url).href : seo.ogImage)
        .replaceAll('%SEO_URL%', url)
        .replace('<!--SEO_CONTENT-->', renderSeoContent());
    },
  };
}

export default defineConfig({
  // Set BASE_PATH=/repo-name/ when deploying to a GitHub Pages project site.
  base: process.env.BASE_PATH ?? '/',
  plugins: [react(), seoPlugin()],
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 1200,
  },
});
