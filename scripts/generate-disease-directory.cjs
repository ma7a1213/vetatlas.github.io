'use strict';
// Generates crawlable, public-only English previews. Full clinical articles remain in
// the interactive library. Run with --fetch-public for the current live catalog, or
// explicitly use --bundle-only for an offline developer fixture (never silently falls back).
const fs = require('node:fs/promises');
const { resolve, join, sep } = require('node:path');
const root = resolve(__dirname, '..');
const site = 'https://vetatlas.dpdns.org';
// Last significant homepage content change (brand/About release 0346ac0, UTC).
// Update only when the homepage content genuinely changes; never use the build time.
const homepageLastmod = '2026-12-30T22:21:58Z';
const species = [
  { id: 'dog', label: 'Dogs', singular: 'Dog' },
  { id: 'cat', label: 'Cats', singular: 'Cat' },
  { id: 'cattle', label: 'Cattle', singular: 'Cattle' },
  { id: 'sheep', label: 'Sheep', singular: 'Sheep' },
  { id: 'poultry', label: 'Poultry', singular: 'Poultry' }
];
const speciesMap = new Map(species.map(s => [s.id, s]));
const supportedId = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const escape = value => String(value).replace(/[&<>"']/g, x => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[x]);
const asText = value => typeof value === 'string' ? value.trim() : '';
const en = value => asText(typeof value === 'string' ? value : value?.en);
const safeJSON = obj => JSON.stringify(obj).replace(/</g, '\\u003c').replace(/>/g, '\\u003e').replace(/&/g, '\\u0026');
const localURL = (animal, id) => '/disease/' + animal + '/' + id + '/';
const interactiveURL = (animal, id) => '/#/disease/' + animal + '/' + id;
const pageFile = (animal, id) => `disease/${animal}/${id}/index.html`;
const canonical = path => site + path;
const textList = values => Array.isArray(values) ? values.map(asText).filter(Boolean) : [];
const safeURL = raw => {
  let value = asText(raw);
  if (/^(?:doi:\s*)?10\.\d{4,9}\/\S+$/i.test(value)) {
    value = 'https://doi.org/' + value.replace(/^doi:\s*/i, '');
  }
  if (!value || /[\u0000-\u001f\u007f]/.test(value)) return '';
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password ? url.href : '';
  } catch { return ''; }
};
const textParagraph = value => asText(value) ? '<p>' + escape(asText(value)) + '</p>' : '';
const desc = value => {
  const clean = asText(value).replace(/\s+/g, ' ');
  if (clean.length <= 157) return clean;
  let trimmed = clean.slice(0, 157);
  const lastSpace = trimmed.lastIndexOf(' ');
  if (lastSpace > 100) trimmed = trimmed.slice(0, lastSpace);
  return trimmed + '…';
};
const links = (records, list) => {
  if (!Array.isArray(records)) return [];
  for (const r of records) {
    const url = safeURL(typeof r === 'string' ? r : r?.url);
    if (!url || list.some(x => x.url === url)) continue;
    list.push({ title: asText(r?.title) || new URL(url).hostname, url });
  }
  return list;
};

// Select only public presentation fields. Never download image bytes, auth metadata,
// internal revision identifiers, or clinical procedure / medication text for this build.
const fields = [
  'name','summary','aliases','type','systems','severity','symptoms','affected',
  'differentials','prognosis','emergencySigns','references','imageAlt','imageCredit',
  'zoonotic','notifiable','deleted','kind','en','ku','ar'
];
async function fetchPublicRows(configText, fetchImpl = fetch) {
  const originMatch = configText.match(/url:\s*['"](https:\/\/[a-z0-9]+\.supabase\.co)\/?['"]/i);
  const keyMatch = configText.match(/anonKey:\s*['"]([^'"]+)['"]/);
  if (!originMatch || !keyMatch) throw Error('Public catalog configuration could not be parsed');
  const origin = originMatch[1];
  const key = keyMatch[1];
  // Explicitly accept only the browser-publishable role; fail closed for privileged tokens.
  if (!key.startsWith('sb_publishable_')) {
    let claims;
    try { claims = JSON.parse(Buffer.from(key.split('.')[1], 'base64url').toString()); } catch { throw Error('Public catalog key is invalid'); }
    if (claims.role !== 'anon') throw Error('Public catalog key must have anon role');
  }
  const rows = [];
  const projection = ['id', 'animal', ...fields.map(f => f + ':data->' + f)].join(',');
  let cursor;
  for (;;) {
    const url = new URL(origin + '/rest/v1/conditions');
    url.searchParams.set('select', projection);
    url.searchParams.set('limit', '100');
    url.searchParams.set('order', 'id.asc');
    if (cursor !== undefined) url.searchParams.set('id', 'gt.' + cursor);
    const response = await fetchImpl(url, {
      headers: { apikey: key, ...(key.startsWith('sb_publishable_') ? {} : {Authorization:'Bearer ' + key}) },
      redirect: 'error', signal: AbortSignal.timeout(20000)
    });
    if (!response.ok) throw Error('Public catalog read failed (HTTP ' + response.status + ')');
    const page = await response.json();
    if (!Array.isArray(page)) throw Error('Invalid public catalog response');
    rows.push(...page);
    if (page.length < 100) {
      if (!rows.some(row => row && !row.deleted && en(row.name))) throw Error('Public catalog returned no disease rows; refusing a misleading bundled-only build');
      return rows;
    }
    if (typeof page.at(-1)?.id !== 'string' || page.at(-1).id === cursor) throw Error('Public catalog cursor stalled');
    cursor = page.at(-1).id;
  }
}

function mergeCatalog(base, rows) {
  const merged = new Map(base.diseases.map(d => [d.animal + '/' + d.id, d]));
  const baseById = new Map(), animals = new Set(base.animals.map(a => a.id));
  for (const d of base.diseases) {
    const list = baseById.get(d.id) || [];
    list.push(d.animal + '/' + d.id); baseById.set(d.id, list);
  }
  for (const row of rows) {
    if (!row || typeof row.id !== 'string' || typeof row.animal !== 'string') continue;
    if (row.id === 'animal:' + row.animal && row.kind === 'animal') {
      if (row.deleted === true) animals.delete(row.animal);
      else if (asText(row.en)) animals.add(row.animal);
      continue;
    }
    if (row.kind && row.kind !== 'disease') continue;
    const key = row.animal + '/' + row.id;
    const matches = baseById.get(row.id);
    const moved = !merged.has(key) && matches?.length === 1 ? matches[0] : key;
    if (row.deleted === true) { merged.delete(moved); continue; }
    if (!en(row.name)) continue;
    if (moved !== key) merged.delete(moved);
    const projected = Object.fromEntries(fields.filter(k => row[k] !== null && row[k] !== undefined).map(k => [k, row[k]]));
    // Exact cloud overlay, not a stale bundled field merge. Static image bytes are never read.
    merged.set(key, { ...projected, id: row.id, animal: row.animal });
  }
  return [...merged.values()].filter(d => animals.has(d.animal));
}

function selectPublicRecords(base, records) {
  const result = new Map();
  for (const d of records) {
    if (!d || !speciesMap.has(d.animal)) continue;
    // Broken identifiers and empty metadata must be reviewed, not silently published.
    if (!supportedId.test(d.id) || !en(d.name) || !en(d.summary)) throw Error('Missing or unsafe public disease identity: ' + String(d.animal) + '/' + String(d.id));
    const key = d.animal + '/' + d.id;
    if (result.has(key)) throw Error('Duplicate public disease key: ' + key);
    const refs = links(d.references, []);
    links(base.referenceBackfill?.[key], refs);
    result.set(key, { ...d, references: refs });
  }
  if (!result.size) throw Error('Refusing to generate an empty catalog');
  return [...result.values()].sort((a,b) => a.animal.localeCompare(b.animal) || en(a.name).localeCompare(en(b.name), 'en') || a.id.localeCompare(b.id));
}
const disclaimer = '<p class="disclaimer"><strong>For education only.</strong> Information is not a diagnosis. Consult a licensed veterinarian for advice about an animal or a suspected reportable disease.</p>';
const header = '<a class="skip" href="#main">Skip to content</a><header class="site-header"><a class="brand" href="/"><strong>VetAtlas</strong><span> Veterinary Disease Encyclopedia</span></a><nav aria-label="Site navigation"><a href="/diseases.html">Disease directory</a><a href="/#/checker">Symptom checker</a><a href="/#/compare">Compare</a></nav></header>';
const footer = '<footer class="site-footer">' + disclaimer + '<a href="/">VetAtlas home</a></footer>';
function renderPage(path, title, description, body, breadcrumbs) {
  const schema = { '@context':'https://schema.org', '@type':'BreadcrumbList', itemListElement: breadcrumbs.map(([name,url],index)=>({'@type':'ListItem',position:index+1,name,item:canonical(url)})) };
  return `<!doctype html>
<html lang="en">
<!-- Generated by VetAtlas public overview generator. -->
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escape(title)} | VetAtlas</title>
<meta name="description" content="${escape(description)}">
<link rel="canonical" href="${escape(canonical(path))}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="VetAtlas">
<meta property="og:title" content="${escape(title)} | VetAtlas">
<meta property="og:description" content="${escape(description)}">
<meta property="og:url" content="${escape(canonical(path))}">
<link rel="icon" href="/favicon.png" type="image/png">
<link rel="stylesheet" href="/static-seo.css">
<script type="application/ld+json">${safeJSON(schema)}</script>
</head><body>
${header}
<main id="main">
<nav class="breadcrumbs" aria-label="Breadcrumb">${breadcrumbs.map(([name,url],i)=>i===breadcrumbs.length-1?`<span aria-current="page">${escape(name)}</span>`:`<a href="${escape(url)}">${escape(name)}</a>`).join(' <span aria-hidden="true">›</span> ')}</nav>
${body}
</main>
${footer}
</body></html>
`;
}
// A static clinical photo is reused only for a non-graphic, already-bundled
// locally hosted image carrying a structured author, source and reuse licence.
// Cloud image bytes/credit prose are intentionally not downloaded or inferred.
function clinicalFigure(d) {
  const src = asText(d.image);
  const c = d.imageCredit;
  if (!/^images\/[a-z0-9][a-z0-9-]*\.(?:webp|avif|jpg|jpeg|png)$/i.test(src) || !c || c.graphic !== false) return '';
  if (!asText(c.author) || !safeURL(c.source) || !asText(d.imageAlt)) return '';
  if (!/^(?:CC BY(?:-SA)? |Public domain dedication)/i.test(asText(c.license))) return '';
  const license = safeURL(c.licenseUrl);
  if (/^CC /i.test(c.license) && !license) return '';
  const dimensions = Number.isInteger(c.width) && c.width > 0 && Number.isInteger(c.height) && c.height > 0 ? ` width="${c.width}" height="${c.height}"` : '';
  return `<details data-vet-static-photo><summary>Show clinical image</summary><template><figure><img data-vet-photo-src="/${escape(src)}" alt="${escape(asText(d.imageAlt))}" loading="lazy" decoding="async"${dimensions}><figcaption>Photo: <a href="${escape(safeURL(c.source))}">${escape(asText(c.author))}</a> · ${license ? `<a href="${escape(license)}">${escape(asText(c.license))}</a>` : escape(asText(c.license))}${asText(c.changes) ? ' · ' + escape(asText(c.changes)) : ''}</figcaption></figure></template><noscript><p><a href="/${escape(src)}">Open clinical image</a></p></noscript></details><script src="/static-photo.js?v=20261225-all-photo-gate" defer></script>`;
}
const section = (heading, body) => body ? `<section class="chapter"><h2>${escape(heading)}</h2>${body}</section>` : '';
const list = values => values.length ? '<ul>' + values.map(v=>'<li>'+escape(v)+'</li>').join('') + '</ul>' : '';
const diseaseLink = d => '<a href="'+localURL(d.animal,d.id)+'">'+escape(en(d.name))+'</a>';
// Match exact, recorded titles or aliases only. Species and uniqueness are
// part of the identity: partial labels, ambiguous matches and self-links stay text.
const exactLabel = value => asText(value).normalize('NFKC').toLowerCase().replace(/\s+/g,' ');
const catalogLinkIndex = records => {
  const index = new Map();
  for (const d of records) {
    const names = typeof d.name === 'string' ? [d.name] : Object.values(d.name || {});
    for (const label of [...names,...textList(d.aliases)]) {
      const key = exactLabel(label);
      if (!key) continue;
      const composite = d.animal + '/' + key;
      if (!index.has(composite)) index.set(composite,new Set());
      index.get(composite).add(d);
    }
  }
  return index;
};
function differentialLinks(d,index) {
  const labels = textList(d.differentials);
  if (!labels.length) return '';
  return '<ul>' + labels.map(label => {
    const matches = index.get(d.animal + '/' + exactLabel(label));
    const target = matches?.size === 1 ? [...matches][0] : null;
    return '<li>' + (target && target.id !== d.id
      ? '<a href="' + escape(localURL(target.animal,target.id)) + '">' + escape(label) + '</a>'
      : escape(label)) + '</li>';
  }).join('') + '</ul>';
}
function descriptionsByKey(records) {
  const counts = new Map();
  for (const d of records) {
    const meta = desc(en(d.summary));
    counts.set(meta,(counts.get(meta)||0)+1);
  }
  return new Map(records.map(d => {
    const original = desc(en(d.summary));
    // Disambiguate actual duplicates only; do not modify published summaries.
    const description = counts.get(original)>1
      ? desc(en(d.name) + ' · ' + speciesMap.get(d.animal).label + ': ' + en(d.summary))
      : original;
    return [d.animal+'/'+d.id,description];
  }));
}
function languageSection(d, lang, label) {
  const name = asText(d.name?.[lang]);
  const summary = asText(d.summary?.[lang]);
  if (!name || !summary) return '';
  return `<section class="chapter translation" lang="${lang}" dir="rtl"><h2>${escape(label)} </h2><h3>${escape(name)}</h3>${textParagraph(summary)}</section>`;
}
function article(d, base, index, descriptions) {
  const s = speciesMap.get(d.animal), title = en(d.name);
  const localizedTitle = `${title} · ${s.label}`;
  const meta = descriptions.get(d.animal+'/'+d.id);
  const facts = [
    ['Species',s.label],
    ['Category',base.types.find(x=>x.id===d.type)?.en],
    ['Body systems',textList(d.systems).map(id=>base.systems.find(x=>x.id===id)?.en).filter(Boolean).join(', ')]
  ].filter(x=>asText(x[1]));
  const aliases = textList(d.aliases);
  const references = d.references.length ? section('Veterinary references','<ol class="refs">'+d.references.map(r=>`<li><a href="${escape(r.url)}" rel="noopener noreferrer">${escape(r.title)}</a></li>`).join('')+'</ol>') : '';
  const body = `
<article>
<header class="article-heading"><p class="kicker">${escape(s.label)} · VetAtlas clinical reference</p><h1>${escape(title)}</h1><p class="standfirst">${escape(en(d.summary))}</p>
${aliases.length ? '<p class="aliases">Also known as: '+escape(aliases.join(', '))+'</p>' : ''}
<a class="primary" href="${interactiveURL(d.animal,d.id)}">Read the current full clinical article</a>
<p class="note">The interactive article contains the complete clinical sections, updated references, clinical images where recorded, print study guide and Case Sheet. This is a public overview snapshot; check the current article for updates.</p>
</header>
${disclaimer}
${clinicalFigure(d)}
${facts.length ? section('At a glance','<dl>'+facts.map(([k,v])=>'<div><dt>'+escape(k)+'</dt><dd>'+escape(v)+'</dd></div>').join('')+'</dl>') : ''}
${section('Clinical signs',list(textList(d.symptoms)))}
${section('Affected animals',textParagraph(d.affected))}
${section('Differential diagnoses',differentialLinks(d,index))}
${section('When to seek emergency care',list(textList(d.emergencySigns)))}
${section('Prognosis',textParagraph(d.prognosis))}
${references}
${languageSection(d,'ku','کوردی')}
${languageSection(d,'ar','العربية')}
<p><a href="/${d.animal}-diseases.html">See other ${escape(s.label.toLowerCase())} diseases</a></p>
</article>`;
  return renderPage(localURL(d.animal,d.id),localizedTitle,meta,body,[['VetAtlas','/'],['Disease directory','/diseases.html'],[s.label,'/'+s.id+'-diseases.html'],[title,localURL(d.animal,d.id)]]);
}
function directories(records) {
  const result = new Map();
  const groups = species.map(s=>({ ...s, entries: records.filter(d=>d.animal===s.id) }));
  const quickLinks = `<nav class="species-jump" aria-label="Browse animal species">${groups.map(s=>`<a href="#${s.id}">${escape(s.label)} <span>(${s.entries.length})</span></a>`).join('')}</nav>`;
  const all = groups.map(s=>`<section class="chapter" id="${s.id}"><h2>${escape(s.label)}</h2><p>${s.entries.length} published ${s.entries.length===1?'overview':'overviews'} · <a href="/${s.id}-diseases.html">Browse ${escape(s.label.toLowerCase())}</a></p><ul class="diseases">${s.entries.map(d=>'<li>'+diseaseLink(d)+'</li>').join('')}</ul></section>`).join('');
  result.set('diseases.html',renderPage('/diseases.html','Veterinary disease directory','Browse published VetAtlas disease overviews by animal species.',`<h1>Veterinary disease directory</h1><p>Browse ${records.length} published overviews across ${species.length} animal species. Open a disease for its current interactive clinical article.</p>${quickLinks}${disclaimer}${all}`,[['VetAtlas','/'],['Disease directory','/diseases.html']]));
  for (const s of species) {
    const path = s.id + '-diseases.html';
    const entries = records.filter(d=>d.animal===s.id);
    const body = `<h1>${escape(s.label)} disease guide</h1><p>Browse the published VetAtlas overviews.</p><p><a class="primary" href="/#/${s.id}">Open interactive library</a></p>${disclaimer}` + (entries.length ? '<ul class="diseases">'+entries.map(d=>'<li>'+diseaseLink(d)+'</li>').join('')+'</ul>' : '<p>No published overviews are recorded for this species.</p>');
    result.set(path,renderPage('/'+path,s.label+' disease guide','Browse the published VetAtlas veterinary disease overviews for '+s.label.toLowerCase()+'.',body,[['VetAtlas','/'],['Disease directory','/diseases.html'],[s.label,'/'+path]]));
  }
  return result;
}
function buildPages(base,records) {
  const selected = selectPublicRecords(base,records);
  const pages = directories(selected);
  const index = catalogLinkIndex(selected), descriptions = descriptionsByKey(selected);
  for (const d of selected) pages.set(pageFile(d.animal,d.id),article(d,base,index,descriptions));
  const locations = ['/',...Array.from(pages.keys()).map(file=>'/'+file.replace(/\/index\.html$/,'/'))];
  pages.set('sitemap.xml','<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+locations.map(path=>'  <url><loc>'+escape(canonical(path))+'</loc>'+(path==='/'?'<lastmod>'+homepageLastmod+'</lastmod>':'')+'</url>').join('\n')+'\n</urlset>\n');
  return { pages, selected };
}
async function writePages(out,pages,check) {
  let changed=0;
  // Only generated paths are owned by this generator. Never delete unknown files.
  for (const [file,content] of pages) {
    const path = resolve(out,file);
    if (!path.startsWith(resolve(out)+sep)) throw Error('Output escapes destination');
    let old;
    try { old=await fs.readFile(path,'utf8'); } catch (e) { if(e.code!=='ENOENT')throw e; }
    if (old===content) continue;
    if (old !== undefined && file.endsWith('.html') && !old.includes('<!-- Generated by VetAtlas public overview generator. -->')) throw Error('Refusing to replace non-generated HTML: '+file);
    changed++;
    if (check) continue;
    await fs.mkdir(resolve(path,'..'),{recursive:true});
    await fs.writeFile(path,content,'utf8');
  }
  return changed;
}
async function main() {
  const args=process.argv.slice(2), takes = key=>{const i=args.indexOf(key);if(i<0)return undefined;if(!args[i+1]||args[i+1].startsWith('--'))throw Error(key+' needs a path');return args[i+1];};
  const modes=[args.includes('--fetch-public'),args.includes('--bundle-only'),Boolean(takes('--snapshot'))];
  if(modes.filter(Boolean).length!==1) throw Error('Choose exactly one source: --fetch-public, --bundle-only, or --snapshot PATH (public projected rows)');
  if (args.includes('--bundle-only') && !takes('--out')) throw Error('--bundle-only is a test fixture; provide an explicit --out staging folder');
  const out = resolve(takes('--out')||root);
  const base = JSON.parse(await fs.readFile(join(root,'data.json'),'utf8'));
  let records=base.diseases, rows;
  if(modes[0]){
    rows=await fetchPublicRows(await fs.readFile(join(root,'supabase-config.js'),'utf8'));
    records=mergeCatalog(base,rows);
    const save=takes('--save-snapshot');
    if(save)await fs.writeFile(resolve(save),JSON.stringify(rows),{mode:0o600});
  }else if(modes[2]){
    rows=JSON.parse(await fs.readFile(resolve(takes('--snapshot')),'utf8'));
    if(!Array.isArray(rows) || !rows.some(row=>row && !row.deleted && en(row.name)))throw Error('Public snapshot must contain projected disease rows');
    records=mergeCatalog(base,rows);
  }
  const {pages,selected}=buildPages(base,records);
  // Detect stale article previews from older builds. Never remove a clinical
  // record or silently overwrite an unrelated file; require explicit cleanup.
  const stale = [];
  const articleRoot=join(out,'disease');
  try {
    for (const animal of await fs.readdir(articleRoot,{withFileTypes:true})) {
      if (!animal.isDirectory() || !speciesMap.has(animal.name)) continue;
      for (const id of await fs.readdir(join(articleRoot,animal.name),{withFileTypes:true})) {
        if (!id.isDirectory() || !supportedId.test(id.name)) continue;
        const file=pageFile(animal.name,id.name);
        if (pages.has(file)) continue;
        let html;
        try {html=await fs.readFile(join(out,file),'utf8');}catch(e){if(e.code==='ENOENT')continue;throw e;}
        if (html.includes('<!-- Generated by VetAtlas public overview generator. -->')) stale.push(file);
      }
    }
  } catch(e) {if(e.code!=='ENOENT')throw e;}
  if(stale.length) {
    if(args.includes('--check') || !args.includes('--prune-generated')) throw Error('Stale generated preview pages detected ('+stale.length+'); review removals before explicitly using --prune-generated');
    // This flag deletes generated presentation files only, not any database record.
    for (const file of stale) await fs.unlink(join(out,file));
  }
  const changed=await writePages(out,pages,args.includes('--check'));
  // The stylesheet is separate, small and dependency-free.
  if(out!==root && !args.includes('--check'))await fs.copyFile(join(root,'static-seo.css'),join(out,'static-seo.css'));
  console.log(`Prepared ${selected.length} public disease overviews and ${pages.size} generated files (${changed} changed).`);
  if(args.includes('--check')&&changed)process.exitCode=1;
}
module.exports={buildPages,fetchPublicRows,mergeCatalog,safeURL,localURL,selectPublicRecords,writePages};
if(require.main===module)main().catch(err=>{console.error(err.message);process.exitCode=1;});
