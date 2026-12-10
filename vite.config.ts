import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { renderSeoContent, renderSeoHead, seoFiles } from './src/content/seo.ts';
import { profile, seo } from './src/content/site.ts';

/** Absolute site URL with a trailing slash, for example https://dhia-dbh.github.io/. */
function siteUrl(): string {
  // SITE_URL is set by the GitHub Pages workflow; profile.siteUrl is the fallback
  const site = process.env.SITE_URL || '';
  return new URL(site.startsWith('http') ? site : profile.siteUrl).href.replace(/\/?$/, '/');
}

/**
 * Prerenders title, meta tags, structured data and the crawlable content copy into
 * index.html, and writes robots.txt, sitemap.xml and llms.txt next to it.
 */
function seoPlugin(): Plugin {
  return {
    name: 'portfolio-seo',
    transformIndexHtml(html) {
      const url = siteUrl();
      return html
        .replaceAll('%SEO_TITLE%', seo.title)
        .replaceAll('%SEO_DESCRIPTION%', seo.description)
        .replaceAll('%SEO_OG_IMAGE%', new URL(seo.ogImage, url).href)
        .replaceAll('%SEO_OG_IMAGE_ALT%', seo.ogImageAlt)
        .replaceAll('%SEO_URL%', url)
        .replaceAll('%SEO_NAME%', profile.name)
        .replaceAll('%SEO_GIVEN_NAME%', seo.person.givenName)
        .replaceAll('%SEO_FAMILY_NAME%', seo.person.familyName)
        .replace('<!--SEO_HEAD-->', renderSeoHead(url))
        .replace('<!--SEO_CONTENT-->', renderSeoContent());
    },
    generateBundle() {
      for (const [fileName, source] of Object.entries(seoFiles(siteUrl()))) {
        this.emitFile({ type: 'asset', fileName, source });
      }
    },
  };
}

export default defineConfig({
  // BASE_PATH=/repo-name/ for a GitHub Pages project site (the deploy workflow sets it).
  base: process.env.BASE_PATH ?? '/',
  plugins: [react(), seoPlugin()],
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 1200,
  },
});
