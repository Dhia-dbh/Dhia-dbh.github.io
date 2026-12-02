/**
 * Renders the site content as plain semantic HTML. vite.config.ts injects the result into
 * index.html at build and dev time, so crawlers and screen readers get every island's text
 * without running JavaScript or WebGL. Kept free of DOM APIs on purpose. Links get
 * tabindex=-1 because the same links are reachable in the visible UI.
 */
import { islands, profile, selectedWork, type ContentBlock } from './site.ts';

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function block(b: ContentBlock): string {
  const head = b.heading ? `<h4>${esc(b.heading)}${b.meta ? `, ${esc(b.meta)}` : ''}</h4>` : '';
  const items = [...(b.items ?? []), ...(b.tags ? [b.tags.join(', ')] : [])];
  return `${head}<ul>${items.map((i) => `<li>${esc(i)}</li>`).join('')}</ul>`;
}

export function renderSeoContent(): string {
  const articles = islands
    .map(
      (i) => `<article id="content-${i.id}" aria-labelledby="content-${i.id}-title">
<h3 id="content-${i.id}-title">${esc(i.title)}</h3>
<p>${[i.org, i.location, i.period]
        .filter(Boolean)
        .map((s) => esc(s as string))
        .join(', ')}</p>
<p>${esc(i.summary)}</p>
${i.blocks.map(block).join('\n')}
</article>`,
    )
    .join('\n');

  const work = selectedWork
    .map((w) => `<li>${esc(w.title)}, ${esc(w.context)}, ${esc(w.year)}. ${esc(w.note)}</li>`)
    .join('');

  return `<div id="seo-content" class="sr-only">
<h1>${esc(profile.name)}</h1>
<p>${esc(profile.role)}, ${esc(profile.focus)}.</p>
<p>${esc(profile.summary)}</p>
<section aria-label="Portfolio">
<h2>Portfolio</h2>
${articles}
</section>
<section aria-label="Selected work"><h2>Selected work</h2><ul>${work}</ul></section>
<section aria-label="Contact"><h2>Contact</h2><ul>
<li><a tabindex="-1" href="mailto:${esc(profile.email)}">${esc(profile.email)}</a></li>
<li><a tabindex="-1" href="${esc(profile.links.linkedin)}">LinkedIn</a></li>
<li><a tabindex="-1" href="${esc(profile.links.github)}">GitHub</a></li>
<li><a tabindex="-1" href="${esc(profile.links.cv)}">CV (PDF)</a></li>
</ul></section>
</div>`;
}
