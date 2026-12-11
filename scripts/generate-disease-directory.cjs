
const { readFileSync, writeFileSync } = require('node:fs');
const { resolve } = require('node:path');

const root = resolve(__dirname, '..');
const site = 'https://vetatlas.dpdns.org';
const catalog = JSON.parse(readFileSync(resolve(root, 'data.json'), 'utf8'));
const species = [['dog', 'Dogs'], ['cat', 'Cats'], ['cattle', 'Cattle'], ['sheep', 'Sheep']];
const escape = value => String(value).replace(/[&<>"']/g, symbol =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[symbol]);
const list = new Map(species.map(([id]) => [id, []]));

for (const { id, animal, name } of catalog.diseases) {
  if (typeof id !== 'string' || !list.has(animal)) continue;
  const label = typeof name === 'string' ? name : name?.en;
  if (label) list.get(animal).push({ id, label });
}

const sections = species.map(([animal, label]) => {
  const entries = list.get(animal).sort((a, b) => a.label.localeCompare(b.label, 'en'));
  const links = entries.map(({ id, label }) =>
    '          <li><a href="./#/disease/' + animal + '/' + encodeURIComponent(id) + '">' + escape(label) + '</a></li>');
  return [
    '      <section class="detail-card" id="' + animal + '" aria-labelledby="' + animal + '-title">',
    '        <h2 id="' + animal + '-title">' + label + '</h2>',
    '        <ul>', ...links, '        </ul>', '      </section>'
  ].join('\n');
});

const html = [
  '<!doctype html>', '<html lang="en">', '<head>', '  <meta charset="utf-8">',
  '  <meta name="viewport" content="width=device-width, initial-scale=1">',
  '  <title>Veterinary Disease Directory for Dogs, Cats, Cattle &amp; Sheep | VetAtlas</title>',
  '  <meta name="description" content="Browse the free VetAtlas veterinary disease directory for dogs, cats, cattle, and sheep.">',
  '  <link rel="canonical" href="' + site + '/diseases.html">',
  '  <link rel="icon" href="favicon.png" type="image/png">',
  '  <link rel="stylesheet" href="style.css">',
  '</head>', '<body>', '  <main class="container inner-page">',
  '    <header class="page-head">',
  '      <p><a href="./">VetAtlas home</a></p>',
  '      <h1>Veterinary Disease Directory</h1>',
  '      <p>Browse the VetAtlas reference for dogs, cats, cattle, and sheep. For education only. Consult a licensed veterinarian.</p>',
  '      <nav class="directory-animals" aria-label="Animals">',
  ...species.map(([id, label]) => '        <a class="btn btn--secondary btn--small" href="#' + id + '">' + label + '</a>'),
  '      </nav>', '    </header>', '    <div class="directory-grid">', ...sections, '    </div>', '  </main>', '</body>', '</html>', ''
].join('\n');

const path = resolve(root, 'diseases.html');
if (process.argv.includes('--check')) {
  if (readFileSync(path, 'utf8').replace(/\r\n/g, '\n') !== html) throw new Error('Regenerate diseases.html from data.json.');
} else {
  writeFileSync(path, html);
}
