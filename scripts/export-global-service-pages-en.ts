/**
 * Export English copy for the 10 global /buy-* service pages (SEO specialist handoff).
 * Usage: npx tsx scripts/export-global-service-pages-en.ts
 */

import { writeFileSync } from 'node:fs';
import path from 'node:path';

import { getServiceContentBySlug } from '@/data/content/services';
import { SERVICE_V2_CONTENT } from '@/data/content/service-v2';
import type { ServiceV2Content, TitleParts } from '@/data/content/service-v2/types';
import { getFaqItemsByIds } from '@/data/content/faq';
import { getMetadataByRoute } from '@/lib/seo/metadata/getters';

const OUT = path.join(
  process.cwd(),
  'docs',
  'seo-global-service-pages-content-export.md',
);

const LEGACY_SOURCE: Record<string, string> = {
  'buy-instagram-followers': 'data/content/instagram.ts',
  'buy-instagram-likes': 'data/content/instagram.ts',
  'buy-instagram-views': 'data/content/instagram.ts',
  'buy-instagram-comments': 'data/content/instagram.ts',
  'buy-tiktok-followers': 'data/content/tiktok.ts',
  'buy-tiktok-likes': 'data/content/tiktok.ts',
  'buy-tiktok-views': 'data/content/tiktok.ts',
  'buy-facebook-followers': 'data/content/facebook.ts',
  'buy-facebook-page-likes': 'data/content/facebook.ts',
  'buy-facebook-post-likes': 'data/content/facebook.ts',
};

function titleParts(t: TitleParts): string {
  return [t.lead, t.highlight, t.tail].filter(Boolean).join(' ');
}

function mdEscape(s: string): string {
  return s.replace(/\r\n/g, '\n');
}

function bullet(lines: string[]): string {
  return lines.map((line) => `- ${line}`).join('\n');
}

function sectionBody(title: string, body: string): string {
  return `### ${title}\n\n${mdEscape(body)}\n`;
}

function dumpCopy(slug: string, copy: ServiceV2Content): string {
  const v2Path = `data/content/service-v2/${slug}.ts`;
  const legacyPath = LEGACY_SOURCE[slug] ?? 'data/content/services (via platform bundle)';
  const meta = getMetadataByRoute(`/${slug}`);
  const legacy = getServiceContentBySlug(slug);
  const faqIds = legacy?.faq.faqIds ?? [];
  const catalogueFaqs = getFaqItemsByIds(faqIds);

  const h1 = titleParts(copy.hero.title);
  const h2s = [
    copy.picker.title,
    titleParts(copy.why.title),
    titleParts(copy.steps.title),
    titleParts(copy.compare.title),
    copy.promises.title,
    titleParts(copy.cost.title),
    titleParts(copy.whyBuy.title),
    titleParts(copy.help.title),
    titleParts(copy.who.title),
    titleParts(copy.vs.title),
    titleParts(copy.safe.title),
    titleParts(copy.before.title),
    copy.faq.title,
    copy.more.title,
  ];

  const lines: string[] = [];
  lines.push(`## ${slug}`);
  lines.push('');
  lines.push(`- **Public URL:** https://novalikes.com/${slug}`);
  lines.push(`- **V2 copy source:** \`${v2Path}\``);
  lines.push(`- **Legacy FAQ id source:** \`${legacyPath}\``);
  lines.push(
    `- **Document title / meta description registry:** \`data/seo/metadata-registry.ts\` → \`seo/titles.ts\`, \`seo/descriptions.ts\``,
  );
  lines.push('');
  lines.push('### SEO metadata (English)');
  lines.push('');
  lines.push(`- **Title:** ${meta?.title ?? '(missing)'}`);
  lines.push(`- **Meta description:** ${meta?.description ?? '(missing)'}`);
  if (copy.meta.keywords) {
    lines.push(`- **Keyword plan (not rendered on page):** primary \`${copy.meta.keywords.primary}\``);
  }
  lines.push('');
  lines.push('### Headings');
  lines.push('');
  lines.push(`- **H1:** ${h1}`);
  lines.push('- **H2 sections (on-page order):**');
  for (const h2 of h2s) {
    lines.push(`  - ${h2}`);
  }
  lines.push('');
  lines.push('### Hero');
  lines.push('');
  lines.push(sectionBody('Subtitle', copy.hero.subtitle));
  lines.push('**Trust chips:**');
  lines.push(bullet(copy.hero.trust));
  lines.push('');

  lines.push('### Pricing picker');
  lines.push('');
  lines.push(sectionBody('Intro', `${copy.picker.title}\n\n${copy.picker.intro}`));
  lines.push(
    bullet([
      `CTA: ${copy.picker.cta}`,
      `Summary name: ${copy.picker.summaryName}`,
      ...copy.picker.features.map((f) => `${f.title}: ${f.body}`),
    ]),
  );
  lines.push('');

  lines.push('### Why NovaLikes');
  lines.push('');
  for (const item of copy.why.items) {
    lines.push(`#### H3: ${item.title}`);
    lines.push('');
    lines.push(mdEscape(item.body));
    lines.push('');
  }
  lines.push(`**Promo H3:** ${copy.why.promo.title}`);
  lines.push('');

  lines.push('### How it works');
  lines.push('');
  lines.push(mdEscape(copy.steps.intro));
  lines.push('');
  for (const step of copy.steps.items) {
    lines.push(`#### H3: ${step.title}`);
    lines.push('');
    lines.push(mdEscape(step.body));
    lines.push('');
  }
  lines.push(`#### H3: ${copy.steps.done.title}`);
  lines.push('');
  lines.push(mdEscape(copy.steps.done.body));
  lines.push('');

  lines.push('### Compare');
  lines.push('');
  lines.push(mdEscape(`${copy.compare.intro}\n\n${copy.compare.note}`));
  lines.push('');
  for (const row of copy.compare.rows) {
    lines.push(`- **${row.label}** — NovaLikes: ${row.novalikes}; Risky seller: ${row.riskySeller}`);
  }
  lines.push('');

  lines.push('### Promises');
  lines.push('');
  lines.push(mdEscape(copy.promises.intro));
  lines.push('');
  for (const card of copy.promises.cards) {
    lines.push(`#### H3: ${card.title}`);
    lines.push('');
    lines.push(mdEscape(card.body));
    lines.push('');
  }

  lines.push('### Cost');
  lines.push('');
  lines.push(mdEscape(copy.cost.intro));
  lines.push('');
  lines.push(bullet(copy.cost.points));
  lines.push('');
  lines.push(mdEscape(copy.cost.note));
  lines.push('');

  lines.push('### Why buy');
  lines.push('');
  lines.push(mdEscape(copy.whyBuy.intro));
  lines.push('');
  for (const item of copy.whyBuy.items) {
    lines.push(`#### H3: ${item.title}`);
    lines.push('');
    lines.push(mdEscape(item.body));
    lines.push('');
  }

  lines.push('### Does it help');
  lines.push('');
  lines.push(mdEscape(copy.help.intro));
  lines.push('');
  lines.push(`#### H3: ${copy.help.no.title}`);
  lines.push('');
  lines.push(bullet(copy.help.no.items));
  lines.push('');
  lines.push(`#### H3: ${copy.help.yes.title}`);
  lines.push('');
  lines.push(bullet(copy.help.yes.items));
  lines.push('');

  lines.push('### Who it is for');
  lines.push('');
  for (const card of copy.who.cards) {
    lines.push(`#### H3: ${card.title}`);
    lines.push('');
    lines.push(mdEscape(card.body));
    lines.push('');
  }
  lines.push(mdEscape(copy.who.statement));
  lines.push('');

  lines.push('### Vs other services');
  lines.push('');
  lines.push(mdEscape(copy.vs.intro));
  lines.push('');
  for (const row of copy.vs.rows) {
    lines.push(
      `- **${row.label}**${row.current ? ' (current)' : ''}: ${row.changes} | Needs: ${row.needs}`,
    );
  }
  lines.push('');

  lines.push('### Safe ordering');
  lines.push('');
  lines.push(mdEscape(`${copy.safe.lead}\n\n${copy.safe.body}`));
  lines.push('');
  for (const card of copy.safe.cards) {
    lines.push(`#### H3: ${card.title}`);
    lines.push('');
    lines.push(mdEscape(card.body));
    lines.push('');
  }

  lines.push('### Before you order');
  lines.push('');
  lines.push(mdEscape(copy.before.lead));
  lines.push('');
  for (const item of copy.before.items) {
    lines.push(`#### H3: ${item.title}`);
    lines.push('');
    lines.push(mdEscape(item.body));
    lines.push('');
  }

  lines.push('### FAQ section chrome');
  lines.push('');
  lines.push(
    bullet([
      `Kicker: ${copy.faq.kicker}`,
      `H2 title: ${copy.faq.title}`,
      `Intro: ${copy.faq.intro}`,
    ]),
  );
  lines.push('');

  lines.push('### FAQs (render order on live page)');
  lines.push('');
  lines.push(
    `Catalogue FAQs from \`data/content/faq.ts\` (ids from \`${legacyPath}\`):`,
  );
  lines.push('');
  for (const item of catalogueFaqs) {
    lines.push(`#### ${item.question}`);
    lines.push('');
    lines.push(`- **Id:** \`${item.id}\``);
    lines.push('');
    lines.push(mdEscape(item.answer));
    lines.push('');
  }
  lines.push(`Extra FAQs from \`${v2Path}\` (\`faq.extra\`):`);
  lines.push('');
  for (const item of copy.faq.extra) {
    lines.push(`#### ${item.question}`);
    lines.push('');
    lines.push(`- **Id:** \`${item.id}\``);
    lines.push('');
    lines.push(mdEscape(item.answer));
    lines.push('');
  }
  if (copy.faq.fixExisting && Object.keys(copy.faq.fixExisting).length > 0) {
    lines.push('`faq.fixExisting` overrides (documented in v2 source; verify runtime merge):');
    lines.push('');
    for (const [id, answer] of Object.entries(copy.faq.fixExisting)) {
      lines.push(`- **\`${id}\`:** ${mdEscape(answer)}`);
    }
    lines.push('');
  }

  lines.push('### More services / guides');
  lines.push('');
  lines.push(mdEscape(`${copy.more.title}\n\n${copy.more.intro}`));
  lines.push('');

  lines.push('---');
  lines.push('');
  return lines.join('\n');
}

function main() {
  const slugs = Object.keys(SERVICE_V2_CONTENT).sort();
  const parts: string[] = [
    '# NovaLikes — Global English service pages content export',
    '',
    `Generated: ${new Date().toISOString()}`,
    '',
    'This file is a read-only snapshot of on-page English copy for the 10 default (unprefixed) `/buy-*` service URLs. Titles and meta descriptions come from the metadata registry; body copy from the v2 service content modules.',
    '',
    '**Do not edit this export file in production.** Apply copy changes in the source paths listed per page.',
    '',
    ...slugs.flatMap((slug) => [dumpCopy(slug, SERVICE_V2_CONTENT[slug]!)]),
  ];

  writeFileSync(OUT, parts.join('\n'), 'utf8');
  console.log(`Wrote ${OUT} (${slugs.length} services)`);
}

main();