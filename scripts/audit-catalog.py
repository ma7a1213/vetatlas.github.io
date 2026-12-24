#!/usr/bin/env python3
"""Read-only quality audit of VetAtlas's public catalog. No credentials in reports.
No production writes, no medical accuracy claims, no inline image downloads.
Run: python scripts/audit-catalog.py --output /tmp/vetatlas-audit.json --check-urls
Use --bundled-only for offline testing; reports are local, not deployment artifacts.
"""
import argparse, base64, collections, datetime, ipaddress, json, re, subprocess, unicodedata, urllib.parse, urllib.request, urllib.error
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

ROOT=Path(__file__).resolve().parent.parent
SPECIES=('dog','cat','cattle','sheep','poultry')
LANG=('en','ku','ar')
ARRAYS=('aliases','systems','symptoms','symptomTags','differentials','references','emergencySigns')
TEXTS=('causativeAgent','affected','diagnosis','treatment','prevention','postMortem','prognosis','zoonoticNote','notifiableNote','meatNote')
FIELDS=('name','summary','aliases','type','systems','severity','symptoms','symptomTags','affected','causativeAgent','diagnosis','treatment','prevention','postMortem','zoonotic','zoonoticNote','notifiable','notifiableNote','meatSafe','meatNote','prognosis','meatSafetyStatus','imageAlt','imageCredit','conditionKey','differentials','emergencySigns','references','deleted','kind','en','ku','ar')
BASE='https://vetatlas.dpdns.org/'
# URL probes only use well-known public source hosts. Never probe arbitrary or private destinations.
APPROVED_HOSTS=('vetatlas.dpdns.org','www.merckvetmanual.com','www.msdvetmanual.com','merckvetmanual.com','msdvetmanual.com','doi.org','www.woah.org','woah.org','pubmed.ncbi.nlm.nih.gov','pmc.ncbi.nlm.nih.gov','www.ncbi.nlm.nih.gov','commons.wikimedia.org','upload.wikimedia.org','www.cdc.gov','cdc.gov','www.frontiersin.org','www.mdpi.com','www.fao.org')
class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl): return None
OPENER=urllib.request.build_opener(NoRedirect())
def text(v): return isinstance(v,str) and bool(v.strip())
def items(v): return isinstance(v,list) and any(text(x) for x in v)
def label(r): return f"{r.get('animal','?')}/{r.get('id','?')}"
def normalize(s):
    s=unicodedata.normalize('NFKC',s).casefold().translate(str.maketrans({'ك':'ک','ي':'ی','ى':'ی','ة':'ه','أ':'ا','إ':'ا','آ':'ا','ـ':''}))
    s=''.join(c for c in s if not unicodedata.combining(c)); s=re.sub(r'[^\w]+',' ',s,flags=re.UNICODE).strip()
    return re.sub(r'\s+',' ',s)
def url_value(s):
    if not text(s) or any(ord(c)<32 for c in s): return None
    s=s.strip()
    if re.fullmatch(r'(?:doi:\s*)?10\.\d{4,9}/\S+',s,re.I): s='https://doi.org/'+re.sub(r'^doi:\s*','',s,flags=re.I)
    try:
        u=urllib.parse.urlsplit(s);port=u.port
    except ValueError:return None
    if u.scheme!='https' or not u.hostname or u.username or u.password or port not in (None,443):return None
    if re.search(r'[\s<>"\\]',s) or '.' not in u.hostname:return None
    try:
        if not ipaddress.ip_address(u.hostname).is_global:return None
    except ValueError:pass
    return s

def api_config(path):
    conf=path.read_text(); base=re.search(r"url:\s*'([^']+)'",conf); key=re.search(r"anonKey:\s*'([^']+)'",conf)
    if not base or not key:raise RuntimeError('Public project configuration absent')
    endpoint=base[1]; token=key[1]; u=urllib.parse.urlsplit(endpoint)
    if u.scheme!='https' or u.hostname!='apcyhufyishrmjlhqijw.supabase.co' or u.path not in ('','/') or u.query or u.fragment or u.username or u.password:raise RuntimeError('Unexpected public project endpoint')
    if not token.startswith('sb_publishable_'):
        try:role=json.loads(base64.urlsafe_b64decode(token.split('.')[1]+'==='))['role']
        except Exception:role=None
        if role!='anon':raise RuntimeError('Refusing non-anonymous credential')
    return endpoint.rstrip('/'),token

def read_pages(endpoint,token,projection,filters=None):
    cursor=None; rows=[]
    for _ in range(500):
        params={'select':projection,'limit':100,'order':'id.asc',**(filters or {})}
        if cursor is not None:params['id']='gt.'+cursor
        req=urllib.request.Request(endpoint+'/rest/v1/conditions?'+urllib.parse.urlencode(params),headers={'apikey':token,'Authorization':'Bearer '+token,'Accept':'application/json'})
        try:
            with OPENER.open(req,timeout=25) as r:batch=json.load(r)
        except Exception as e:raise RuntimeError('Public catalog read failed: '+type(e).__name__) from None
        if not isinstance(batch,list) or any(not isinstance(x,dict) or not isinstance(x.get('id'),str) for x in batch):raise RuntimeError('Unexpected public catalog shape')
        rows.extend(batch)
        if len(batch)<100:return rows
        if batch[-1]['id']==cursor:raise RuntimeError('Catalog pagination stalled')
        cursor=batch[-1]['id']
    raise RuntimeError('Catalog size exceeds audit safety cap')

def merge_catalog(bundle,rows):
    """Replicate app.js precedence: cloud replaces, moves and deletes records; never fills missing cloud fields from stale static record."""
    animals={d['id']:d for d in bundle['animals']}; diseases={(d['animal'],d['id']):d.copy() for d in bundle['diseases']}; byid=collections.defaultdict(list); structural=[]
    for k in diseases:byid[k[1]].append(k)
    for (animal,id),count in collections.Counter((d.get('animal'),d.get('id')) for d in bundle['diseases']).items():
        if count>1:structural.append(f'{animal}/{id}: duplicate exact bundled identity ({count})')
    for (animal,id),count in collections.Counter((r.get('animal'),r.get('id')) for r in rows).items():
        if count>1:structural.append(f'{animal}/{id}: repeated exact public identity ({count}); verify snapshot consistency')
    for row in rows:
        id,animal=row.get('id'),row.get('animal'); d={f:row[f] for f in FIELDS if row.get(f) is not None}; k=(animal,id)
        if id=='animal:'+str(animal) and d.get('kind')=='animal':
            if d.get('deleted') is True:animals.pop(animal,None)
            elif text(d.get('en')):animals[animal]={**d,'id':animal}
            continue
        if not id or not animal:structural.append('record missing identity');continue
        if row.get('stored_id') is not None and row['stored_id']!=id:structural.append(f'{animal}/{id}: embedded ID differs from row ID')
        if row.get('stored_animal') is not None and row['stored_animal']!=animal:structural.append(f'{animal}/{id}: embedded species differs from row species')
        moved=byid[id][0] if k not in diseases and len(byid[id])==1 else k
        if d.get('deleted') is True:diseases.pop(moved,None);continue
        if d.get('kind') not in (None,'disease'):structural.append(f'{animal}/{id}: unknown record kind');continue
        if not (text(d.get('name')) or isinstance(d.get('name'),dict) and text(d['name'].get('en'))):structural.append(f'{animal}/{id}: missing valid name (not live-rendered)');continue
        if moved!=k:diseases.pop(moved,None)
        if animal not in animals:structural.append(f'{animal}/{id}: unknown animal category');continue
        diseases[k]={**d,'animal':animal,'id':id,'_cloud':True}
    return [r for (animal,id),r in diseases.items() if animal in animals and animal in SPECIES],structural

def duplicate_candidates(records):
    names=collections.defaultdict(list); aliases=collections.defaultdict(list); exact=set(); out=[]
    for d in records:
        n=d.get('name'); n=n if isinstance(n,dict) else {'en':n}
        for lang in LANG:
            if text(n.get(lang)):
                val=normalize(n[lang]);
                if len(val)>=4:names[(d['animal'],val)].append(label(d))
        for a in d.get('aliases',[]) if isinstance(d.get('aliases'),list) else []:
            if not text(a):continue
            val=normalize(a)
            # Avoid generic abbreviations and one-word alias collisions unless exact title match.
            if len(val)>=9 and len(val.split())>=2:aliases[(d['animal'],val)].append(label(d))
    def add(left,right,why,match):
        if left==right:return
        pair=tuple(sorted((left,right)))
        if pair in exact:return
        exact.add(pair);out.append({'records':pair,'reason':why,'normalized_match':match,'action':'manual review only'})
    from itertools import combinations
    for k,rs in sorted(names.items()):
        for left,right in combinations(sorted(set(rs)),2):add(left,right,'same normalized localized title',k[1])
    for k,rs in sorted(aliases.items()):
        for left in sorted(set(rs)):
            for right in sorted(set(names.get(k,[]))):add(left,right,'alias matches another localized title',k[1])
        for left,right in combinations(sorted(set(rs)),2):add(left,right,'shared specific multiword alias',k[1])
    return out

def audit(bundle,records,configured,structural):
    counts={sp:collections.Counter({'total':0}) for sp in SPECIES}; flags=collections.defaultdict(list); refs=[]; known={k:{d['id'] for d in bundle[k]} for k in ('types','systems','severities','symptomCatalog')}
    def flag(d,k):counts[d['animal']][k]+=1; flags[k].append(label(d))
    def loc(d,f):
        v=d.get(f);v=v if isinstance(v,dict) else {'en':v}
        for lang in LANG:
            if not text(v.get(lang)):flag(d,f'missing_{f}_{lang}')
    for d in records:
        sp=d['animal']; counts[sp]['total']+=1; key=(sp,d['id']); loc(d,'name');loc(d,'summary')
        if key in configured:
            counts[sp]['configured_images']+=1
            if not text(d.get('imageAlt')):flag(d,'configured_without_alt')
            if not isinstance(d.get('imageCredit'),dict) or not text(d['imageCredit'].get('source')):flag(d,'configured_without_structured_credit')
        else:flag(d,'missing_image')
        if not items(d.get('differentials')):flag(d,'missing_differentials')
        if not items(d.get('emergencySigns')):flag(d,'missing_structured_emergency')
        if not items(d.get('symptoms')):flag(d,'missing_structured_symptoms')
        if not items(d.get('symptomTags')):flag(d,'missing_symptom_tags')
        for f in TEXTS:
            if f=='postMortem' and sp not in ('cattle','sheep','poultry'):continue
            if f=='meatNote' and sp not in ('cattle','sheep','poultry'):continue
            if f=='zoonoticNote' and d.get('zoonotic') is not True:continue
            if f=='notifiableNote' and d.get('notifiable') is not True:continue
            if not text(d.get(f)):flag(d,'missing_'+f)
        for f,t in (('type','types'),('severity','severities')):
            if not isinstance(d.get(f),str) or d[f] not in known[t]:flag(d,'invalid_'+f)
        for f,t in (('systems','systems'),('symptomTags','symptomCatalog')):
            v=d.get(f)
            if v is not None and (not isinstance(v,list) or any(not isinstance(x,str) or x not in known[t] for x in v)):flag(d,'invalid_'+f)
        for f in ('zoonotic','notifiable'):
            if not isinstance(d.get(f),bool):flag(d,'invalid_'+f)
        if any(d.get(f) is not None and not isinstance(d[f],list) for f in ARRAYS):flag(d,'nonarray_field')
        supplied=d.get('references'); supplement=bundle.get('referenceBackfill',{}).get(label(d),[])
        candidates=supplied if isinstance(supplied,list) else supplement if isinstance(supplement,list) else []
        valid=[url_value(x.get('url')) for x in candidates if isinstance(x,dict)];valid=[x for x in valid if x]
        if not (isinstance(supplied,list) and any(isinstance(x,dict) and url_value(x.get('url')) for x in supplied)):flag(d,'missing_dedicated_reference')
        if not valid:flag(d,'missing_dedicated_or_bundle_reference')
        if len(valid)!=len(candidates):flag(d,'invalid_structured_reference')
        refs.extend((label(d),u) for u in valid)
    return {sp:dict(c) for sp,c in counts.items()},dict(flags),refs

def probe(url):
    """HEAD only, no redirects, no credentials, no metadata from body. A redirect/block is not a broken link."""
    try:
        u=urllib.parse.urlsplit(url)
        if u.scheme!='https' or u.hostname not in APPROVED_HOSTS or u.username or u.password or u.port not in (None,443):return 'skipped_unapproved_host'
        req=urllib.request.Request(url,method='HEAD',headers={'User-Agent':'VetAtlas-public-reference-audit/1.0'})
        with OPENER.open(req,timeout=12) as r:return 'reachable_'+str(r.status)
    except urllib.error.HTTPError as e:
        return ('redirect_' if 300<=e.code<400 else 'possible_broken_' if e.code in (404,410) else 'inconclusive_')+str(e.code)
    except Exception:return 'inconclusive_network'

def main():
    p=argparse.ArgumentParser(); p.add_argument('--bundled-only',action='store_true');p.add_argument('--check-urls',action='store_true');p.add_argument('--output',type=Path,required=True);args=p.parse_args()
    bundle=json.loads((ROOT/'data.json').read_text());rows=[];cloud_images=set();external=[]
    if not args.bundled_only:
        endpoint,key=api_config(ROOT/'supabase-config.js')
        rows=read_pages(endpoint,key,'id,animal,stored_id:data->>id,stored_animal:data->>animal,'+','.join(f'{f}:data->{f}' for f in FIELDS))
        # IDs only. Separate non-null and nonempty checks avoid repeating one URL query parameter.
        nonnull=read_pages(endpoint,key,'id,animal',{'data->>image':'not.is.null'})
        nonblank=read_pages(endpoint,key,'id,animal',{'data->>image':'neq.'})
        cloud_images={(x['animal'],x['id']) for x in nonnull}&{(x['animal'],x['id']) for x in nonblank}
        # Exclude inline image blobs. Fetch only path strings for image-link validity checks.
        externals=read_pages(endpoint,key,'id,animal,image:data->>image',{'data->>image':'not.like.data:*'})
        external=[(f"{x['animal']}/{x['id']}",x['image']) for x in externals if text(x.get('image'))]
    records,structural=merge_catalog(bundle,rows); active={(d['animal'],d['id']) for d in records}
    configured=(cloud_images|{(d['animal'],d['id']) for d in records if not d.get('_cloud') and text(d.get('image'))})&active
    external.extend((label(d),d['image']) for d in records if not d.get('_cloud') and text(d.get('image')) and not d['image'].startswith('data:'))
    counts,flags,refs=audit(bundle,records,configured,structural); image_urls=[]; invalid=[]
    for record,img in external:
        if record not in {label(d) for d in records}:continue
        if re.search(r'\s|[<>"\\]',img) or img.startswith('//') or img.startswith('/') or '..' in img.split('/') or not (url_value(img) or img.startswith('images/')):invalid.append(record);continue
        image_urls.append((record,urllib.parse.urljoin(BASE,img)))
    summary={'checked_utc':datetime.datetime.now(datetime.timezone.utc).isoformat(),'mode':'bundled-only' if args.bundled_only else 'live_public_read_only','git_base':subprocess.run(['git','rev-parse','HEAD'],cwd=ROOT,capture_output=True,text=True,check=True).stdout.strip(),'total':len(records),'by_species':counts,'all_counts':dict(sum((collections.Counter(v) for v in counts.values()),collections.Counter())),'flags_by_record':flags,'duplicates':duplicate_candidates(records),'invalid_or_ambiguous_image_paths':invalid,'unrendered_or_unknown_structure':structural,'url_sampling':{},'limitations':['Snapshot consists of paginated public reads; concurrent changes may alter counts.','Structured-field gaps are editorial review flags, not proof content is absent or medically wrong; legacy prose can contain information.','Exact image presence is configuration, not a guarantee of decoding, correctness or reuse rights. Inline images are not downloaded.','No individual medical claims, medication doses, image attribution or species validity inferred from text; human/source verification required.','Name/alias matches are potential duplicates only; no records modified or deleted.','HEAD subset only; redirects, blocks and timeouts are inconclusive, not broken links.']}
    if args.check_urls:
        # deterministic distinct URLs, sample spread across species, max 15 clinical citations and 8 image URLs
        for kind,source,cap in [('reference',refs,15),('image',image_urls,8)]:
            subset=[];seen=set()
            for sp in SPECIES:
                for record,url in sorted(source):
                    if not record.startswith(sp+'/') or url in seen or not url_value(url) or urllib.parse.urlsplit(url).hostname not in APPROVED_HOSTS:continue
                    seen.add(url);subset.append((record,url))
                    if len([x for x in subset if x[0].startswith(sp+'/')])>=max(1,cap//5):break
                if len(subset)>=cap:break
            with ThreadPoolExecutor(max_workers=3) as ex:statuses=list(ex.map(probe,[u for _,u in subset]))
            summary['url_sampling'][kind]={'count':len(subset),'results':[{'record':r,'url':u,'result':s} for (r,u),s in zip(subset,statuses)],'statuses':dict(collections.Counter(statuses))}
    args.output.parent.mkdir(parents=True,exist_ok=True);args.output.write_text(json.dumps(summary,ensure_ascii=False,indent=2)+'\n');print(json.dumps({k:summary[k] for k in ('checked_utc','mode','total','all_counts')},ensure_ascii=False));print('Potential duplicates:',len(summary['duplicates']),'URL sampled:',{k:v['statuses'] for k,v in summary['url_sampling'].items()})
if __name__=='__main__':main()
