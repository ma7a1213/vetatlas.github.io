/* Public, source-bound clinical translation overlays; no AI provider or DB write. */
const SUPPORTED_LANGS = new Set(['ku','ar']);
const SPECIES = new Set(['dog','cat','cattle','sheep','poultry']);
const ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const STRINGS = new Set([
  'causativeAgent','affected','diagnosis','postMortem','treatment','prevention','prognosis',
  'zoonoticNote','meatNote','notifiableNote','diagnosisFooter','postMortemFooter','treatmentFooter','preventionFooter'
]);
const ARRAYS = new Set(['symptoms','differentials','emergencySigns']);
const FIELDS = [...STRINGS,...ARRAYS];
const DIGEST = /^[a-f0-9]{64}$/;
const validKey = (species,id) => SPECIES.has(species) && typeof id==='string' && id.length<=160 && ID.test(id);
const text = v => typeof v==='string' && v.trim().length>0 && v.length<=50000 && !/[\u0000\u202a-\u202e]/u.test(v);
const root = './clinical-locales/';
const isRecord = v => v && typeof v==='object' && !Array.isArray(v);

export async function clinicalSourceDigest(value, subtle=globalThis.crypto?.subtle) {
  if (!subtle) return null; // fail closed, never trust stale/unbound data
  const data = new TextEncoder().encode(JSON.stringify(value));
  const bytes = new Uint8Array(await subtle.digest('SHA-256', data));
  return Array.from(bytes,byte=>byte.toString(16).padStart(2,'0')).join('');
}

export async function validateClinicalOverlay(overlay, disease, lang, subtle=globalThis.crypto?.subtle) {
  if (!SUPPORTED_LANGS.has(lang) || !validKey(disease?.animal,disease?.id) ||
      !isRecord(overlay) || overlay.version!==1 || overlay.lang!==lang ||
      overlay.animal!==disease.animal || overlay.id!==disease.id || !isRecord(overlay.fields)) return {};
  const valid = Object.create(null);
  await Promise.all(FIELDS.map(async field => {
    const entry = overlay.fields[field], original = disease[field];
    if (!isRecord(entry) || !DIGEST.test(entry.source)) return;
    if (STRINGS.has(field)) {
      if (!text(original) || !text(entry.text)) return;
    } else if (!Array.isArray(original) || !Array.isArray(entry.text) || !original.length ||
      original.length!==entry.text.length || original.length>300 ||
      !original.every(text) || !entry.text.every(text)) return;
    try {
      const current = await clinicalSourceDigest(original,subtle);
      if (current && current===entry.source) valid[field]=entry.text;
    } catch { /* a failed digest means untranslated original, not a guess */ }
  }));
  return valid;
}

export function createClinicalLocaleLoader(fetcher=globalThis.fetch?.bind(globalThis)) {
  let indexPromise, indexFailedAt=0;
  const overlays = new Map(), failed = new Map();
  const safeJSON = async (url, limit) => {
    if (!fetcher) throw Error('Public locale fetch unavailable');
    const controller = new AbortController();
    const timer = setTimeout(()=>controller.abort(),8000);
    try {
      const response = await fetcher(url,{credentials:'omit',cache:'no-cache',redirect:'error',signal:controller.signal});
      if (!response.ok) throw Error('Reviewed locale unavailable');
      const raw = await response.text();
      if (raw.length>limit) throw Error('Reviewed locale exceeds limit');
      return JSON.parse(raw);
    } finally { clearTimeout(timer); }
  };
  function loadIndex() {
    if (indexPromise) return indexPromise;
    if (Date.now()-indexFailedAt<30000) return Promise.resolve(null);
    indexPromise=safeJSON(root+'index.json',512000).then(value=>{
      if (!isRecord(value) || value.version!==1 || !isRecord(value.records)) throw Error('Invalid locale index');
      const result=new Map();
      for (const lang of SUPPORTED_LANGS) {
        const rows=value.records[lang];
        if (!Array.isArray(rows) || rows.length>50000) throw Error('Invalid locale record list');
        result.set(lang,new Set(rows.filter(key=>{
          if(typeof key!=='string') return false;
          const [animal,id,...extra]=key.split('/');
          return !extra.length && validKey(animal,id);
        })));
      }
      return result;
    }).catch(()=>{indexFailedAt=Date.now();indexPromise=null;return null;});
    return indexPromise;
  }
  return async function load(disease,lang) {
    if (!SUPPORTED_LANGS.has(lang) || !validKey(disease?.animal,disease?.id)) return {};
    const path=disease.animal+'/'+disease.id;
    const index=await loadIndex();
    if (!index?.get(lang)?.has(path)) return {};
    const key=lang+'/'+path;
    if (Date.now()-(failed.get(key)||0)<30000) return {};
    let promise=overlays.get(key);
    if (promise) { overlays.delete(key); overlays.set(key,promise); }
    else {
      promise=safeJSON(root+key+'.json',256000).catch(()=>{
        overlays.delete(key);failed.set(key,Date.now());
        if(failed.size>48) failed.delete(failed.keys().next().value);
        return null;
      });
      overlays.set(key,promise);
      if (overlays.size>48) overlays.delete(overlays.keys().next().value);
    }
    return validateClinicalOverlay(await promise,disease,lang);
  };
}
const loadClinicalLocale=createClinicalLocaleLoader();
export {loadClinicalLocale};
