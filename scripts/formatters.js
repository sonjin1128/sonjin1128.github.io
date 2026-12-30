/**
 * The site as plain text for AI readers: the machine-readable view and /llms.txt
 * (written by tools/llms.mjs), and all BibTeX entries. Everything comes from
 * data/profile.js and the captions in scripts/figures-info.js, in the order of the page.
 */
const list = (items) => items.map((x) => `- ${x}`);

/** One study: when and where, what was done, and what its figures say */
function study(pr, ask, figures) {
  const captions = figures.map((f) => {
    const from = f.refs.map(([name, url]) => `${name} ${url}`).join('; ');
    return `Figure: ${f.caption} (${from})`;
  });
  return [
    `#### ${pr.title}`,
    ...list([
      `${pr.institution}, ${pr.period.replace('PRESENT', 'present')}`,
      ...(ask ? [`Part of the loop: ${ask.part}. ${ask.ask}`] : []),
      `Summary: ${pr.summary}`,
      ...(pr.contributions ? [`My role: ${pr.contributions}`] : []),
      ...Object.entries(pr.specs || {}).map(([k, v]) => `${k}: ${v}`),
      ...captions,
    ]),
    '',
  ];
}

function publication(pub) {
  const kind = [pub.year, pub.type, pub.authorshipBadge].filter(Boolean).join(', ');
  return [
    `- **${pub.title}** (${kind})`,
    ...[
      pub.line && `In plain words: ${pub.line}`,
      `Authors: ${pub.authors}`,
      `Venue: ${pub.venue}${pub.details ? ` (${pub.details})` : ''}`,
      pub.doi && `DOI: https://doi.org/${pub.doi}`,
      pub.pmid && `PubMed: https://pubmed.ncbi.nlm.nih.gov/${pub.pmid}/`,
      pub.pmcid && `PMC: https://pmc.ncbi.nlm.nih.gov/articles/${pub.pmcid}/`,
      pub.patentNo && `Patent: ${pub.patentNo}${pub.assignee ? ` (${pub.assignee})` : ''}`,
    ]
      .filter(Boolean)
      .map((x) => `  - ${x}`),
  ];
}

function funding(title, grants) {
  if (!grants.length) return [];
  return [
    `### ${title}`,
    ...grants.flatMap((g) => [
      `- **${g.title}** (${g.role}), ${g.period}`,
      `  - ${g.agency}. PI: ${g.pi}${g.grantId ? `. Grant ID: ${g.grantId}` : ''}`,
      `  - ${g.summary}`,
    ]),
    '',
  ];
}

export function buildLlmsMarkdown(p, figures = {}) {
  const { line1, line2Prefix, line2Accent, line2Suffix } = p.heroHeadline;
  const studies = new Map([...p.researchPillars, ...p.recoverProjects].map((x) => [x.id, x]));
  const asks = new Map(p.loopMap.flatMap((g) => g.items).map((x) => [x.id, x]));
  const { titles, chain, breaks, last } = p.story;

  return [
    `# ${p.fullTitle}`,
    `> ${line1} ${line2Prefix}${line2Accent}${line2Suffix}`,
    `> ${p.role}, ${p.department}, ${p.affiliation} (${p.location})`,
    `> ${p.domain} · Last updated: ${p.lastUpdated}`,
    '',
    p.heroSubtitle,
    '',
    ...p.bioParagraphs.flatMap((x) => [x, '']),
    '## Contact',
    ...list([
      `Email: ${p.email}`,
      `CV (PDF): ${p.domain}/${p.cvPdfPath}`,
      `Google Scholar: ${p.scholarUrl}`,
      `ORCID: ${p.orcidUrl}`,
      `LinkedIn: ${p.linkedinUrl}`,
      `GitHub: ${p.githubUrl}`,
    ]),
    '',
    '## The starting point',
    `${titles.join(' ')} ${last.name}`,
    ...list([`The chain: ${chain.map((n) => `${n.name} ${n.text}`).join(' ')}`, ...breaks.map((n) => `${n.name} ${n.text}`)]),
    '',
    '## Philosophy',
    ...list(p.philosophy.map((x) => x.title)),
    ...list(p.identity.map((x) => `${x.label}: ${x.text}`)),
    '',
    '## Gaps',
    p.gapsLead,
    ...list(p.gaps.map((g) => `${g.from} and ${g.to.toLowerCase()}: ${g.text}`)),
    '',
    '## Research',
    p.loopLine,
    ...list(p.loopKey.map((k) => `${k.name} ${k.text}`)),
    '',
    ...p.programs.flatMap((pg) => [
      `### ${pg.name}: ${pg.verb.toLowerCase()}`,
      pg.line,
      `Topics: ${pg.topics.join('; ')}`,
      '',
      ...pg.projects.flatMap((id) => study(studies.get(id), asks.get(id), figures[id] || [])),
    ]),
    '## Journey',
    ...list(
      p.journey.map(
        (j) => `${j.years}: ${[j.place, j.where].join(', ')}. ${[j.role, j.extra, j.honor].filter(Boolean).join('. ')}. What it added: ${j.added}.`
      )
    ),
    '',
    '## Vision',
    p.vision.statement,
    ...list(p.vision.items.map((v) => `${v.title}: ${v.text}`)),
    '',
    '## Publications and patents',
    ...p.publications.flatMap(publication),
    '',
    '## Projects and funding',
    ...funding('Ongoing', p.grants.filter((g) => g.status === 'Ongoing')),
    ...funding('Completed', p.grants.filter((g) => g.status === 'Completed')),
    '## Appointments',
    ...list(p.appointments.map((a) => `${a.period}: ${a.role}, ${a.institution} (${a.department}, ${a.location})`)),
    '',
    '## Education',
    ...list(p.education.map((e) => `${e.year}: ${e.degree}, ${e.institution}, ${e.location}`)),
    '',
    '## Honors',
    ...list(p.honors.map((h) => `${h.period}: ${h.title}, ${h.organization}${h.note ? ` (${h.note})` : ''}`)),
    '',
    '## Methods',
    ...list(p.methods.map((m) => `${m.category}: ${m.items.join('; ')}`)),
  ].join('\n');
}

export function buildAllBibtex(profile) {
  return profile.publications.map((p) => p.bibtex).filter(Boolean).join('\n\n');
}
