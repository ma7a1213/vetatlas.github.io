
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const catalog = JSON.parse(fs.readFileSync(path.join(root, 'data.json'), 'utf8'));
const clip = (value, max) => typeof value === 'string' ? value.trim().slice(0, max) : '';
const translated = (value, max) => typeof value === 'object' && value !== null
  ? Object.fromEntries(['en', 'ar', 'ku'].filter(lang => typeof value[lang] === 'string').map(lang => [lang, clip(value[lang], max)]))
  : { en: clip(value, max) };

const entries = catalog.diseases.filter(item => ['dog', 'cat', 'cattle', 'sheep'].includes(item.animal)).map(item => {
  const identity = { id: item.id, animal: item.animal, name: translated(item.name, 160) };
  if (['cattle', 'sheep'].includes(item.animal)) {
    return { ...identity, reportable: item.notifiable === true || /^anthrax(?:-|$)/.test(item.id) };
  }
  return {
    ...identity,
    aliases: (item.aliases || []).map(alias => clip(alias, 160)).filter(Boolean),
    summary: translated(item.summary, 340),
    signs: (Array.isArray(item.symptoms) ? item.symptoms : [item.symptoms]).map(line => clip(line, 140)).filter(Boolean).slice(0, 4),
    topics: (item.symptomTags || []).join(' ').replaceAll('-', ' '),
    terms: [item.summary?.en ?? item.summary, item.summary?.ar, item.summary?.ku,
      ...(Array.isArray(item.symptoms) ? item.symptoms : [item.symptoms])]
      .map(value => clip(value, 500)).filter(Boolean).join(' ')
  };
});

const rendered = '[\n' + entries.map(item => '  ' + JSON.stringify(item)).join(',\n') + '\n]\n';
const target = path.join(root, 'supabase', 'functions', 'vetatlas-ai', 'knowledge.json');
if (process.argv.includes('--check')) {
  if (fs.readFileSync(target, 'utf8').replace(/\r\n/g, '\n') !== rendered) {
    throw new Error('Regenerate the AI catalog after changing data.json');
  }
} else {
  fs.writeFileSync(target, rendered);
}
