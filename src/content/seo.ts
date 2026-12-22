/**
 * Everything crawlers read, generated from site.ts at build time by vite.config.ts:
 * - the site content as plain semantic HTML injected into index.html, so crawlers and screen
 *   readers get every island's text without running JavaScript or WebGL. Links get
 *   tabindex=-1 because the same links are reachable in the visible UI.
 * - head tags: canonical URL, schema.org structured data (JSON-LD), site verification.
 * - robots.txt, sitemap.xml and llms.txt at the site root.
 * Kept free of DOM APIs on purpose. `site` is always the absolute site URL with a trailing
 * slash, for example https://dhia-dbh.github.io/.
 */
import {
  demos,
  islands,
  profile,
  projects,
  seo,
  type ContentBlock,
  type Island,
  type Project,
} from './site.ts';

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const abs = (path: string, site: string) => new URL(path, site).href;

const meta = (i: Island) => [i.org, i.location, i.period].filter(Boolean).join(', ');

function block(b: ContentBlock): string {
  const head = b.heading ? `<h4>${esc(b.heading)}${b.meta ? `, ${esc(b.meta)}` : ''}</h4>` : '';
  const items = [...(b.items ?? []), ...(b.tags ? [b.tags.join(', ')] : [])];
  return `${head}<ul>${items.map((i) => `<li>${esc(i)}</li>`).join('')}</ul>`;
}

const link = (href: string, label: string) =>
  `<a tabindex="-1" href="${esc(href)}">${esc(label)}</a>`;

function islandLinks(i: Island): string {
  const links = [
    ...(i.links ?? []).map(
      (l) => `<li>${link(l.href, l.label)}${l.note ? `. ${esc(l.note)}` : ''}</li>`,
    ),
    ...(i.linkedinPost ? [`<li>${link(i.linkedinPost, 'LinkedIn post')}</li>`] : []),
  ];
  return links.length ? `<ul>${links.join('')}</ul>` : '';
}

/** Photos as links, not <img>, so the 3D page does not download them all on load. */
function islandPhotos(i: Island): string {
  if (!i.gallery?.length) return '';
  const items = i.gallery.map(
    (s) => `<li>${link(s.src, s.caption ?? s.alt)}${s.caption ? `: ${esc(s.alt)}` : ''}</li>`,
  );
  return `<h4>Photos</h4><ul>${items.join('')}</ul>`;
}

/** A description split over two lines, as running text. */
const oneLine = (text: string) => text.replace(/\n/g, '. ');

/** The clip and still as links, for the same reason as the photos. */
function projectDemo(p: Project): string {
  return `<h3>${esc(p.title)}</h3>
<p>${esc(p.meta)}</p>
<p>${esc(oneLine(p.description))}</p>
<ul>
<li>${link(p.live.href, p.live.label)}</li>
<li>${link(p.repo, `${p.title} on GitHub`)}</li>
<li>${link(p.video ?? p.image, 'Demo')}: ${esc(p.alt)}</li>
</ul>`;
}

export function renderSeoContent(): string {
  const articles = islands
    .map(
      (i) => `<article id="content-${i.id}" aria-labelledby="content-${i.id}-title">
<h3 id="content-${i.id}-title">${esc(i.title)}</h3>
<p><strong>${esc(i.hook)}</strong></p>
<p>${esc(meta(i))}</p>
<p>${esc(i.summary)}</p>
${i.blocks.map(block).join('\n')}
${islandLinks(i)}
${islandPhotos(i)}
</article>`,
    )
    .join('\n');

  return `<div id="seo-content" class="sr-only">
<h1>${esc(profile.name)}</h1>
<p>${esc(profile.role)}, ${esc(profile.focus)}.</p>
<p>${esc(profile.summary)}</p>
<p>${esc(profile.status)}</p>
<section aria-label="Portfolio">
<h2>Portfolio</h2>
${articles}
</section>
<section aria-label="${esc(demos.title)}">
<h2>${esc(demos.title)}</h2>
${projects.map(projectDemo).join('\n')}
</section>
<section aria-label="Contact"><h2>Contact</h2><ul>
<li><a tabindex="-1" href="mailto:${esc(profile.email)}">${esc(profile.email)}</a></li>
<li>${link(profile.links.linkedin, 'LinkedIn')}</li>
<li>${link(profile.links.github, 'GitHub')}</li>
<li>${link(profile.links.cv, 'CV (PDF)')}</li>
</ul></section>
</div>`;
}

/**
 * schema.org graph: the site, the profile page and the person it is about. Undefined fields
 * are dropped by JSON.stringify.
 */
function structuredData(site: string) {
  const p = seo.person;
  const id = (name: string) => `${site}#${name}`;
  const skills = islands.find((i) => i.id === 'skills');
  const certificate = skills?.links?.find((l) => l.href.endsWith('.pdf'));
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        '@id': id('website'),
        url: site,
        name: profile.name,
        description: seo.description,
        inLanguage: 'en',
        publisher: { '@id': id('person') },
      },
      {
        '@type': 'ProfilePage',
        '@id': id('page'),
        url: site,
        name: seo.title,
        description: seo.description,
        inLanguage: 'en',
        isPartOf: { '@id': id('website') },
        about: { '@id': id('person') },
        mainEntity: { '@id': id('person') },
        primaryImageOfPage: abs(seo.ogImage, site),
        dateModified: new Date().toISOString(),
      },
      {
        '@type': 'Person',
        '@id': id('person'),
        name: profile.name,
        givenName: p.givenName,
        familyName: p.familyName,
        jobTitle: p.jobTitle,
        description: `${profile.summary} ${profile.status}`,
        url: site,
        image: abs(seo.photo, site),
        email: `mailto:${profile.email}`,
        sameAs: [profile.links.linkedin, profile.links.github],
        alumniOf: p.alumniOf.map((o) => ({
          '@type': 'CollegeOrUniversity',
          name: o.name,
          alternateName: o.alternateName,
          url: o.url,
          parentOrganization: o.parent && { '@type': 'CollegeOrUniversity', name: o.parent },
        })),
        knowsAbout: p.knowsAbout,
        knowsLanguage: p.languages.map((name) => ({ '@type': 'Language', name })),
        award: p.awards,
        hasCredential: certificate && {
          '@type': 'EducationalOccupationalCredential',
          name: certificate.label,
          credentialCategory: 'certificate',
          url: abs(certificate.href, site),
        },
        subjectOf: { '@id': id('page') },
      },
    ],
  };
}

export function renderSeoHead(site: string): string {
  // Escape "<" so no string in the data can close the script tag
  const json = JSON.stringify(structuredData(site)).replace(/</g, '\\u003c');
  const verification = seo.googleSiteVerification
    ? `\n    <meta name="google-site-verification" content="${esc(seo.googleSiteVerification)}" />`
    : '';
  return `<link rel="canonical" href="${esc(site)}" />${verification}
    <link rel="sitemap" type="application/xml" href="${esc(abs('sitemap.xml', site))}" />
    <script type="application/ld+json">${json}</script>`;
}

/** Every crawler is welcome, AI crawlers included, to read and reuse anything here. */
function robotsTxt(site: string): string {
  return `# Every crawler is welcome: search engines, AI crawlers, archives and anyone else.
# Read, index and reuse anything on this site.
User-agent: *
Allow: /

Sitemap: ${abs('sitemap.xml', site)}
`;
}

function sitemapXml(site: string): string {
  const today = new Date().toISOString().slice(0, 10);
  const images = [
    seo.ogImage,
    seo.photo,
    ...islands.flatMap((i) => i.gallery ?? []).map((s) => s.src),
    ...projects.map((p) => p.image),
  ];
  const documents = [
    profile.links.cv,
    ...islands
      .flatMap((i) => i.links ?? [])
      .map((l) => l.href)
      .filter((h) => h.endsWith('.pdf')),
  ].filter((h) => !/^https?:/.test(h));
  const url = (loc: string, extra = '') =>
    `  <url>\n    <loc>${esc(loc)}</loc>\n    <lastmod>${today}</lastmod>${extra}\n  </url>`;
  const imageTags = images
    .map((src) => `\n    <image:image><image:loc>${esc(abs(src, site))}</image:loc></image:image>`)
    .join('');
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${[url(site, imageTags), ...documents.map((d) => url(abs(d, site)))].join('\n')}
</urlset>
`;
}

/** Markdown summary for AI assistants and LLM crawlers (https://llmstxt.org). */
function llmsTxt(site: string): string {
  const mdLink = (label: string, href: string) => `[${label}](${abs(href, site)})`;
  const sections = islands.map((i) => {
    const bullets = i.blocks.flatMap((b) => {
      const head = b.heading ? [`### ${b.heading}${b.meta ? `, ${b.meta}` : ''}`, ''] : [];
      const items = [...(b.items ?? []), ...(b.tags ? [b.tags.join(', ')] : [])];
      return [...head, ...items.map((it) => `- ${it}`), ''];
    });
    const links = [
      ...(i.links ?? []).map((l) => `- ${mdLink(l.label, l.href)}${l.note ? `: ${l.note}` : ''}`),
      ...(i.linkedinPost ? [`- ${mdLink('LinkedIn post', i.linkedinPost)}`] : []),
    ];
    return [
      `## ${i.title}`,
      '',
      `**${i.hook}**`,
      '',
      meta(i),
      '',
      i.summary,
      '',
      ...bullets,
      ...links,
    ]
      .join('\n')
      .trim();
  });
  const demoSection = projects.map((p) =>
    [
      `### ${p.title}`,
      '',
      `${p.meta}. ${oneLine(p.description)}`,
      '',
      `- ${mdLink(p.live.label, p.live.href)}`,
      `- ${mdLink('GitHub', p.repo)}`,
      `- ${mdLink('Demo', p.video ?? p.image)}: ${p.alt}`,
    ].join('\n'),
  );
  return `# ${profile.name}

> ${profile.role}, ${profile.focus}. ${profile.summary}

${profile.status}

This file is a plain-text copy of ${site}, an interactive 3D portfolio. Everything below is also on the page.

- ${mdLink('CV (PDF)', profile.links.cv)}
- ${mdLink('LinkedIn', profile.links.linkedin)}
- ${mdLink('GitHub', profile.links.github)}
- Email: ${profile.email}

${sections.join('\n\n')}

## ${demos.title}

${demoSection.join('\n\n')}
`;
}

/** Files written to the site root, keyed by file name. */
export function seoFiles(site: string): Record<string, string> {
  return {
    'robots.txt': robotsTxt(site),
    'sitemap.xml': sitemapXml(site),
    'llms.txt': llmsTxt(site),
  };
}
