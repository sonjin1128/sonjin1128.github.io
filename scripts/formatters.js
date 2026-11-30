/**
 * Generates Machine Mode Markdown (/llms.txt), BibTeX, and Schema.org JSON-LD
 * directly from data/profile.js (Single Source of Truth).
 */

export function buildLlmsMarkdown(profile) {
  const ongoingGrants = profile.grants.filter((g) => g.status === 'Ongoing');
  const completedGrants = profile.grants.filter((g) => g.status === 'Completed');

  const lines = [
    `# ${profile.fullTitle}`,
    `> ${profile.role} · ${profile.affiliation} (${profile.location})`,
    `> Canonical URL: ${profile.domain}`,
    `> Last Updated: ${profile.lastUpdated}`,
    '',
    '## Identity & Contact',
    `- Name: ${profile.fullTitle}`,
    `- Department: ${profile.department}`,
    `- Affiliation: ${profile.affiliation}`,
    `- Location: ${profile.location}`,
    `- Email: ${profile.email}`,
    `- ORCID: ${profile.orcid} (${profile.orcidUrl})`,
    `- Google Scholar: ${profile.scholarUrl}`,
    `- LinkedIn: ${profile.linkedinUrl}`,
    `- GitHub: ${profile.githubUrl}`,
    `- CV (PDF): ${profile.domain}/${profile.cvPdfPath}`,
    '',
    '## Research Profile',
    ...profile.bioParagraphs.map((p) => `${p}\n`),
    '## Contributions to Science',
  ];

  for (const pillar of profile.researchPillars) {
    lines.push(`### [${pillar.code}] ${pillar.title} (${pillar.period} · ${pillar.institution})`);
    lines.push(pillar.summary);
    lines.push(`- Contributions: ${pillar.contributions}`);
    for (const [k, v] of Object.entries(pillar.specs)) {
      lines.push(`- ${k}: ${v}`);
    }
    lines.push('');
  }

  lines.push('## Selected Publications & Patents');
  for (const pub of profile.publications) {
    const tag = pub.type.toUpperCase();
    const badge = pub.authorshipBadge ? ` · ${pub.authorshipBadge}` : '';
    lines.push(`- [${pub.year} | ${tag}${badge}] **${pub.title}**`);
    lines.push(`  - Authors: ${pub.authors}`);
    lines.push(`  - Venue: ${pub.venue}${pub.details ? ` (${pub.details})` : ''}`);
    if (pub.doi) lines.push(`  - DOI: https://doi.org/${pub.doi}`);
    if (pub.pmid) lines.push(`  - PubMed: https://pubmed.ncbi.nlm.nih.gov/${pub.pmid}/`);
    if (pub.pmcid) lines.push(`  - PMC: https://pmc.ncbi.nlm.nih.gov/articles/${pub.pmcid}/`);
    if (pub.patentNo) lines.push(`  - Patent: ${pub.patentNo} (${pub.assignee ?? ''})`);
  }
  lines.push('');

  lines.push('## Research Funding & Grant Support');
  if (ongoingGrants.length > 0) {
    lines.push('### Ongoing Support');
    for (const g of ongoingGrants) {
      lines.push(`- [${g.period}] **${g.title}** (${g.role}) — ${g.agency} | PI: ${g.pi}`);
      if (g.grantId) lines.push(`  - Grant ID: ${g.grantId}`);
      lines.push(`  - Summary: ${g.summary}`);
    }
    lines.push('');
  }

  if (completedGrants.length > 0) {
    lines.push(`### Completed Support (as of ${profile.lastUpdated})`);
    for (const g of completedGrants) {
      lines.push(`- [${g.period}] **${g.title}** (${g.role}) — ${g.agency} | PI: ${g.pi}`);
      if (g.grantId) lines.push(`  - Grant ID: ${g.grantId}`);
      lines.push(`  - Summary: ${g.summary}`);
    }
    lines.push('');
  }

  lines.push('## Appointments');
  for (const a of profile.appointments) {
    lines.push(`- ${a.period}: ${a.role} — ${a.institution} (${a.department}, ${a.location})`);
  }
  lines.push('');

  lines.push('## Education');
  for (const e of profile.education) {
    lines.push(`- ${e.year}: ${e.degree} — ${e.institution}, ${e.location}`);
  }
  lines.push('');

  lines.push('## Honors & Scholarships');
  for (const h of profile.honors) {
    lines.push(`- ${h.period}: ${h.title} — ${h.organization}${h.note ? ` (${h.note})` : ''}`);
  }
  lines.push('');

  lines.push('## Research Methods & Technical Experience');
  for (const m of profile.methods) {
    lines.push(`- ${m.category}: ${m.items.join('; ')}`);
  }

  return lines.join('\n');
}

export function buildAllBibtex(profile) {
  return profile.publications.map((p) => p.bibtex).join('\n\n');
}
