
const { readFileSync, writeFileSync } = require('node:fs');
const { resolve } = require('node:path');

const root = resolve(__dirname, '..');
const site = 'https://vetatlas.dpdns.org';
const catalog = JSON.parse(readFileSync(resolve(root, 'data.json'), 'utf8'));
const species = [
  { id: 'dog', label: 'Dogs', title: 'Dog Disease Guide', description: 'Explore the VetAtlas dog disease guide, from skin and digestive conditions to immune-mediated and metabolic disorders.' },
  { id: 'cat', label: 'Cats', title: 'Cat Disease Guide', description: 'Explore the VetAtlas cat disease guide for feline urinary, dental, endocrine, and other conditions.' },
  { id: 'cattle', label: 'Cattle', title: 'Cattle Disease Guide', description: 'Explore the VetAtlas cattle disease guide for digestive, respiratory, udder, and other conditions in cattle.' },
  { id: 'sheep', label: 'Sheep', title: 'Sheep Disease Guide', description: 'Explore the VetAtlas sheep disease guide, with entries on parasitic, bacterial, viral, and other conditions in sheep.' },
  { id: 'poultry', label: 'Poultry', title: 'Poultry Disease Guide', description: 'Browse the VetAtlas veterinary disease library for chickens and other domestic birds.' }
];
const escape = value => String(value).replace(/[&<>"']/g, symbol =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[symbol]);
const directoryPath = 'diseases.html';
const guidePath = id => `${id}-diseases.html`;
const list = new Map(species.map(({ id }) => [id, []]));
const systemNames = new Map(catalog.systems.map(({ id, en }) => [id, en]));

for (const { id, animal, name, type, systems } of catalog.diseases) {
  if (typeof id !== 'string' || !list.has(animal)) continue;
  const label = typeof name === 'string' ? name : name?.en;
  if (label) list.get(animal).push({ id, label, type, systems });
}

for (const entries of list.values()) {
  entries.sort((a, b) => a.label.localeCompare(b.label, 'en'));
}

function diseaseLink(animal, { id, label }) {
  return `<a href="./#/disease/${animal}/${encodeURIComponent(id)}">${escape(label)}</a>`;
}

function section(id, heading, links, intro) {
  return [
    `      <section class="detail-card" id="${escape(id)}" aria-labelledby="${escape(id)}-title">`,
    `        <h2 id="${escape(id)}-title">${escape(heading)}</h2>`,
    ...(intro ? [`        <p>${intro}</p>`] : []),
    '        <ul>',
    ...links.map(link => `          <li>${link}</li>`),
    '        </ul>',
    '      </section>'
  ].join('\n');
}

function page(path, title, description, content) {
  return [
    '<!doctype html>', '<html lang="en">', '<head>', '  <meta charset="utf-8">',
    '  <meta name="viewport" content="width=device-width, initial-scale=1">',
    `  <title>${escape(title)} | VetAtlas</title>`,
    `  <meta name="description" content="${escape(description)}">`,
    `  <link rel="canonical" href="${site}/${path}">`,
    '  <link rel="icon" href="favicon.png" type="image/png">',
    '  <link rel="stylesheet" href="style.css?v=20261224-poultry">',
    '</head>', '<body>', '  <main class="container inner-page">',
    ...content, '  </main>', '</body>', '</html>', ''
  ].join('\n');
}

const directory = page(
  directoryPath,
  'Veterinary Disease Directory for Dogs, Cats, Cattle, Sheep & Poultry',
  'Browse the free VetAtlas veterinary disease directory for dogs, cats, cattle, sheep, and poultry.',
  [
    '    <header class="page-head">',
    '      <p><a href="./">VetAtlas home</a></p>',
    '      <h1>Veterinary Disease Directory</h1>',
    '      <p>Browse the VetAtlas reference for dogs, cats, cattle, sheep, and poultry. For education only. Consult a licensed veterinarian.</p>',
    '      <nav class="directory-animals" aria-label="Animal disease guides">',
    ...species.map(({ id, label }) => `        <a class="btn btn--secondary btn--small" href="${guidePath(id)}">${label}</a>`),
    '      </nav>',
    '    </header>',
    '    <div class="directory-grid">',
    ...species.map(({ id, label, title }) => {
      const links = list.get(id).map(entry => diseaseLink(id, entry));
      return section(id, label, links, `<a href="${guidePath(id)}">${title}</a>`);
    }),
    '    </div>'
  ]
);

function guide({ id, label, title, description }) {
  const groups = new Map(catalog.types.map(({ id, en }) => [id, { label: en, entries: [] }]));
  const other = { label: 'Other conditions', entries: [] };
  groups.set('other', other);
  for (const entry of list.get(id)) {
    (groups.get(entry.type) ?? other).entries.push(entry);
  }

  const sections = [];
  for (const [type, { label, entries }] of groups) {
    if (!entries.length) continue;
    sections.push(section(type, label, entries.map(entry => {
      const systems = Array.isArray(entry.systems) ? entry.systems.map(system => systemNames.get(system)).filter(Boolean) : [];
      const systemsText = systems.length ? ` <small class="muted">(${escape(systems.join(', '))})</small>` : '';
      return diseaseLink(id, entry) + systemsText;
    })));
  }

  return page(guidePath(id), title, description, [
    '    <header class="page-head">',
    '      <nav class="breadcrumbs" aria-label="Breadcrumb">',
    '        <a href="./">VetAtlas</a>',
    '        <span aria-hidden="true">›</span>',
    `        <a href="${directoryPath}">Disease directory</a>`,
    '        <span aria-hidden="true">›</span>',
    `        <span aria-current="page">${label}</span>`,
    '      </nav>',
    `      <h1>${title}</h1>`,
    `      <p>${description}</p>`,
    '      <p>Browse by condition type. The labels beside each entry identify the body systems covered in the full reference.</p>',
    '      <p>For education only. Consult a licensed veterinarian.</p>',
    '      <div class="page-head__meta">',
    `        <a class="btn btn--primary btn--small" href="./#/${id}">Open interactive library</a>`,
    '      </div>',
    '    </header>',
    '    <div class="directory-grid">',
    ...(sections.length ? sections : ['      <p class="muted">No bundled disease entries yet. Open the interactive library for the latest published articles.</p>']),
    '    </div>'
  ]);
}

const pages = new Map([
  [directoryPath, directory],
  ...species.map(animal => [guidePath(animal.id), guide(animal)])
]);
const sitemap = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  ...['', ...pages.keys()].map(path => `  <url><loc>${site}/${path}</loc></url>`),
  '</urlset>',
  ''
].join('\n');
pages.set('sitemap.xml', sitemap);

let checkFailed = false;
const check = process.argv.includes('--check');
for (const [name, content] of pages) {
  const path = resolve(root, name);
  if (check) {
    if (readFileSync(path, 'utf8').replace(/\r\n/g, '\n') !== content) {
      console.error(`Regenerate ${name} with node scripts/generate-disease-directory.cjs.`);
      checkFailed = true;
    }
  } else {
    writeFileSync(path, content);
  }
}
if (checkFailed) process.exitCode = 1;
