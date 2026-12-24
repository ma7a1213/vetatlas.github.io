/* Read-only catalog quality indicators. No private records, network writes, or claims of medical verification. */
const COPY = {
  en: {
    title: 'Catalog quality center', subtitle: 'Review published disease records without editing or downloading them.',
    live: 'Live catalog loaded', fallback: 'Bundled fallback only; counts do not describe the complete cloud catalog.',
    scope: 'Database connection indicator, not a database health audit.', total: 'Published diseases', species: 'Species',
    missingPhoto: 'Missing photo', pendingPhoto: 'Photo status unknown', missingReference: 'No clinical reference', translation: 'Missing translation',
    clinical: 'Missing core fields', duplicate: 'Possible duplicate', review: 'Review queue', all: 'All flagged records',
    language: 'Name', issues: 'Flags', actions: 'Review', open: 'Open disease', edit: 'Edit disease', prev: 'Previous', next: 'Next',
    none: 'No matching flags in this catalog snapshot.', invalid: 'Quality center could not be verified for this account.',
    loading: 'Verifying administrator access…', refresh: 'Refresh indicators', referenceNote: 'References and photos are counted as configured, not checked for accuracy, license, reachability or medical correctness.',
    duplicateNote: 'Matching normalized names or aliases within the same species are candidates only; confirm before changing any record.',
    clinicalNote: 'Core clinical fields: affected animals, cause, symptoms, diagnosis, differential, treatment and prevention. Missing content is a review flag, not a clinical finding.',
    pending: 'Pending drafts, detailed database health, website logs, AI usage and approval history are not tracked here. Use the existing feedback inbox and provider/settings tools.',
    page: '{start}–{end} of {count}', photoPresent: 'Configured photos'
  },
  ku: {
    title: 'ناوەندی کوالێتی نەخۆشییەکان', subtitle: 'پشکنینی تۆمارە بڵاوکراوەکان بەبێ دەستکاری یان دابەزاندنیان.',
    live: 'کاتەلۆگی ڕاستەوخۆ بارکرا', fallback: 'تەنها کاتەلۆگی ناوخۆ؛ ژمارەکان هەموو داتابەیس ناگرنەوە.',
    scope: 'نیشانەی پەیوەندی داتابەیسە، نەک پشکنینی تەندروستی داتابەیس.', total: 'نەخۆشی بڵاوکراوە', species: 'جۆری ئاژەڵ',
    missingPhoto: 'وێنە نییە', pendingPhoto: 'دۆخی وێنە نادیارە', missingReference: 'سەرچاوەی کلینیکی نییە', translation: 'وەرگێڕان کەمە',
    clinical: 'زانیاری سەرەکی کەمە', duplicate: 'گومانی دووبارەبوونەوە', review: 'لیستی پشکنین', all: 'هەموو نیشانەکراوەکان',
    language: 'ناو', issues: 'نیشانەکان', actions: 'پشکنین', open: 'کردنەوەی نەخۆشی', edit: 'دەستکاری نەخۆشی', prev: 'پێشوو', next: 'دواتر',
    none: 'هیچ نیشانەیەکی گونجاو لەم کاتەلۆگەدا نییە.', invalid: 'دەسەڵاتی ئەم هەژمارە پشتڕاست نەکرایەوە.',
    loading: 'پشتڕاستکردنەوەی دەسەڵاتی بەڕێوەبەر…', refresh: 'نوێکردنەوەی نیشانەکان', referenceNote: 'سەرچاوە و وێنەکانی تۆمارکراو ژمێردراون؛ دروستی، مۆڵەت و کارکردنی بەستەرەکان پشکنین نەکراون.',
    duplicateNote: 'ناوە یەکسانەکان لە هەمان جۆری ئاژەڵدا تەنها گومانن؛ پێش دەستکاری پشتڕاستی بکەرەوە.',
    clinicalNote: 'خانە سەرەکییەکان: ئاژەڵ، هۆکار، نیشانەکان، دەستنیشانکردن، جیاکردنەوە، چارەسەر و پێشگیری. ئەمە نیشانەی پشکنینە نەک دەستنیشانکردن.',
    pending: 'ڕەشنووس، تەندروستی وردی داتابەیس، تۆماری هەڵە، بەکارهێنانی AI و مێژووی پەسەندکردن لێرە تۆمار ناکرێن. بەشی ڕەخنە و ڕێکخستنەکان بەکاربهێنە.',
    page: '{start}–{end} لە {count}', photoPresent: 'وێنە تۆمارکراوەکان'
  },
  ar: {
    title: 'مركز جودة الأمراض', subtitle: 'راجع سجلات الأمراض المنشورة دون تعديلها أو تنزيلها.',
    live: 'تم تحميل الكتالوج المباشر', fallback: 'الكتالوج المحلي فقط؛ الأعداد لا تمثل جميع السجلات السحابية.',
    scope: 'مؤشر الاتصال بقاعدة البيانات وليس تدقيقاً لصحتها.', total: 'الأمراض المنشورة', species: 'الأنواع',
    missingPhoto: 'صورة مفقودة', pendingPhoto: 'حالة الصورة مجهولة', missingReference: 'لا مرجع سريري', translation: 'ترجمة ناقصة',
    clinical: 'حقول أساسية ناقصة', duplicate: 'تكرار محتمل', review: 'قائمة المراجعة', all: 'جميع السجلات المعلّمة',
    language: 'الاسم', issues: 'الملاحظات', actions: 'المراجعة', open: 'فتح المرض', edit: 'تعديل المرض', prev: 'السابق', next: 'التالي',
    none: 'لا توجد ملاحظات مطابقة في نسخة الكتالوج.', invalid: 'لم يتم التحقق من صلاحيات هذا الحساب.',
    loading: 'جارٍ التحقق من صلاحية المسؤول…', refresh: 'تحديث المؤشرات', referenceNote: 'يُحسب وجود الصور والمراجع دون التحقق من صحتها أو تراخيصها أو إمكانية الوصول إليها أو دقتها الطبية.',
    duplicateNote: 'تطابق الأسماء أو المرادفات ضمن النوع نفسه مجرد احتمال؛ تحقّق قبل تعديل أي سجل.',
    clinicalNote: 'الحقول الأساسية: الحيوانات، السبب، الأعراض، التشخيص، التشخيص التفريقي، العلاج والوقاية. النقص مؤشر مراجعة وليس نتيجة سريرية.',
    pending: 'لا تُجمع هنا المسودات أو صحة قاعدة البيانات التفصيلية أو سجلات الأخطاء أو استخدام الذكاء الاصطناعي أو سجل الموافقات. استخدم صندوق الملاحظات والإعدادات الحالية.',
    page: '{start}–{end} من {count}', photoPresent: 'صور مسجّلة'
  }
};
const FLAGS = ['missingPhoto','pendingPhoto','missingReference','translation','clinical','duplicate'];
const LANGS = ['en','ku','ar'];
function nonblank(v) { return typeof v==='string' && Boolean(v.trim()); }
function present(v) {
  if (Array.isArray(v)) return v.some(present);
  if (v && typeof v==='object') return Object.values(v).some(present);
  return nonblank(v);
}
function translations(v) { return v && typeof v==='object' && LANGS.every(lang => nonblank(v[lang])); }
function canonical(v) {
  return typeof v==='string' ? v.normalize('NFKC').toLowerCase().replace(/[\u064B-\u065F\u0670]/g,'')
    .replace(/ك/g,'ک').replace(/[يى]/g,'ی').replace(/[^\p{L}\p{N}]+/gu,' ').trim() : '';
}
function explicitRef(v) {
  if (!v || !nonblank(v.url) || /^Image article:/i.test(v.title || '')) return false;
  try { const u = new URL(v.url); return u.protocol==='https:' && !u.username && !u.password; } catch { return false; }
}
function rowKey(d) { return d.animal + ':' + d.id; }
function route(d, mode='disease') { return '#/'+mode+'/'+encodeURIComponent(d.animal)+'/'+encodeURIComponent(d.id); }

export function analyzeCatalog({ diseases=[], animals=[], photoStatus=()=> 'unknown' }={}) {
  const species = new Map(animals.map(a=>[a.id,{animal:a.id,label:a.label||a.id,count:0}]));
  const records = diseases.filter(d=>nonblank(d?.id)&&nonblank(d?.animal)&&d.deleted!==true);
  const duplicateIndex=new Map();
  for (const d of records) {
    if (!species.has(d.animal)) species.set(d.animal,{animal:d.animal,label:d.animal,count:0});
    species.get(d.animal).count++;
    const names = typeof d.name==='string' ? [d.name] : Object.values(d.name || {});
    const aliases = Array.isArray(d.aliases) ? d.aliases : [];
    for (const name of new Set([...names,...aliases].map(canonical).filter(name=>name.length>=4))) {
      const key=d.animal+':'+name;
      const set=duplicateIndex.get(key) || new Set();
      set.add(rowKey(d)); duplicateIndex.set(key,set);
    }
  }
  const duplicates=new Set();
  for(const keys of duplicateIndex.values()) if(keys.size>1) keys.forEach(key=>duplicates.add(key));
  const counts=Object.fromEntries(FLAGS.map(flag=>[flag,0])); let photos=0;
  const rows=[];
  for (const d of records) {
    const flags=[];
    const photo=photoStatus(d);
    if (photo==='present') photos++;
    else flags.push(photo==='missing'?'missingPhoto':'pendingPhoto');
    if (!Array.isArray(d.references)||!d.references.some(explicitRef)) flags.push('missingReference');
    if (!translations(d.name)||!translations(d.summary)) flags.push('translation');
    if (!['affected','causativeAgent','symptoms','diagnosis','differentials','treatment','prevention'].every(key=>present(d[key]))) flags.push('clinical');
    if (duplicates.has(rowKey(d))) flags.push('duplicate');
    flags.forEach(flag=>counts[flag]++);
    if(flags.length) rows.push({key:rowKey(d),animal:d.animal,id:d.id,name:d.displayName || d.name?.en || (typeof d.name==='string' && d.name) || d.id, flags});
  }
  return { total:records.length, photos, species:[...species.values()], counts, rows };
}
function el(doc, tag, className, txt) { const n=doc.createElement(tag); if(className)n.className=className; if(txt != null)n.textContent=String(txt); return n; }
function ensureStyles(doc) {
  if(doc.querySelector('link[data-admin-quality-css]'))return;
  const link=doc.createElement('link');link.rel='stylesheet';link.href='admin-quality.css?v=20261224-quality';link.dataset.adminQualityCss='';doc.head.append(link);
}

/* Caller supplies existing verified auth and current in-memory public catalog; nothing is persisted. */
export function mountQualityCenter(host, {lang='en', verified=false, readSnapshot, photoIndexReady=()=>false}) {
  if(!host)return ()=>{};
  const doc=host.ownerDocument;
  const t=COPY[lang] || COPY.en;
  host.replaceChildren();
  if(verified!==true || typeof readSnapshot!=='function'){host.textContent=t.invalid;return ()=>host.replaceChildren();}
  ensureStyles(doc);
  let disposed=false, currentPage=0, filter='all', latest;
  const n = new Intl.NumberFormat(lang==='ku'?'ku':lang);
  const value = x => n.format(x);
  const root=el(doc,'section','admin-quality'); root.setAttribute('aria-label',t.title);
  const head=el(doc,'header','quality-head');
  const intro=el(doc,'div','');intro.append(el(doc,'h2','',t.title),el(doc,'p','muted',t.subtitle));
  const refresh=el(doc,'button','btn btn--secondary btn--small',t.refresh);refresh.type='button';head.append(intro,refresh);
  const status=el(doc,'p','quality-status');status.setAttribute('role','status');
  const statistics=el(doc,'div','quality-stats');
  const species=el(doc,'div','quality-species');
  const controls=el(doc,'div','quality-controls');
  const heading=el(doc,'h3','',t.review);
  const label=el(doc,'label','quality-label');label.textContent=t.issues+' ';
  const select=el(doc,'select','quality-filter');label.append(select);
  controls.append(heading,label);
  const list=el(doc,'div','quality-list');
  const nav=el(doc,'div','quality-page-nav');
  const prev=el(doc,'button','btn btn--secondary btn--small',t.prev);prev.type='button';
  const next=el(doc,'button','btn btn--secondary btn--small',t.next);next.type='button';
  const pageLabel=el(doc,'span','muted');pageLabel.setAttribute('aria-live','polite');
  nav.append(prev,pageLabel,next);
  const notes=el(doc,'div','quality-notes');
  [t.referenceNote,t.duplicateNote,t.clinicalNote,t.pending].forEach(s=>notes.append(el(doc,'p','muted',s)));
  root.append(head,status,statistics,species,controls,list,nav,notes);host.append(root);
  function renderRows(){
    if(disposed||!latest)return;
    const matching=latest.rows.filter(row=>filter==='all'||row.flags.includes(filter));
    const size=20;const last=Math.max(0,Math.ceil(matching.length/size)-1);currentPage=Math.min(currentPage,last);
    const start=currentPage*size;const end=Math.min(start+size,matching.length);
    list.replaceChildren();
    for(const row of matching.slice(start,end)){
      const article=el(doc,'div','quality-row');
      const title=el(doc,'div','quality-row-title');title.append(el(doc,'bdi','',row.name),el(doc,'small','muted',latest.species.find(s=>s.animal===row.animal)?.label||row.animal));
      const flags=el(doc,'div','quality-flags');
      row.flags.forEach(flag=>flags.append(el(doc,'span','quality-flag',t[flag])));
      const actions=el(doc,'div','quality-actions');
      for(const [mode,txt] of [['disease',t.open],['edit',t.edit]]){const a=el(doc,'a','btn btn--secondary btn--small',txt);a.href=route(row,mode);actions.append(a);}
      article.append(title,flags,actions);list.append(article);
    }
    if(!matching.length)list.append(el(doc,'p','muted',t.none));
    nav.hidden=matching.length===0;
    prev.disabled=currentPage<=0;next.disabled=currentPage>=last;
    pageLabel.textContent=t.page.replace('{start}',value(matching.length?start+1:0)).replace('{end}',value(end)).replace('{count}',value(matching.length));
  }
  function update(){
    if(disposed||!host.isConnected)return;
    let snap;try{snap=readSnapshot();latest=analyzeCatalog(snap);}catch{status.textContent=t.invalid;return;}
    status.textContent=(snap.live===true?t.live:t.fallback)+' · '+t.scope;
    statistics.replaceChildren();
    for(const [key,count] of [['total',latest.total],['photoPresent',latest.photos],...FLAGS.map(f=>[f,latest.counts[f]])]){
      const card=el(doc,'div','quality-stat');
      card.append(el(doc,'strong','',value(count)),el(doc,'span','',t[key]));statistics.append(card);
    }
    species.replaceChildren(...latest.species.map(s=>el(doc,'span','quality-species-chip',s.label+' · '+value(s.count))));
    select.replaceChildren();
    for(const f of ['all',...FLAGS]){const o=el(doc,'option','',t[f]);o.value=f;select.append(o);}
    select.value=filter;
    renderRows();
  }
  refresh.addEventListener('click',update);
  select.addEventListener('change',()=>{filter=FLAGS.includes(select.value)?select.value:'all';currentPage=0;renderRows();});
  prev.addEventListener('click',()=>{currentPage=Math.max(0,currentPage-1);renderRows();});
  next.addEventListener('click',()=>{currentPage++;renderRows();});
  update();
  // Cloud photo metadata may arrive shortly after catalog synchronization. Refresh local indicators only.
  let ticks=0;let timer=host.ownerDocument.defaultView.setInterval(()=>{
    if(disposed||!host.isConnected||++ticks>12){host.ownerDocument.defaultView.clearInterval(timer);return;}
    if(!latest?.counts.pendingPhoto){host.ownerDocument.defaultView.clearInterval(timer);return;}
    if(photoIndexReady()){update();host.ownerDocument.defaultView.clearInterval(timer);}
  },500);
  return ()=>{disposed=true;host.ownerDocument.defaultView.clearInterval(timer);host.replaceChildren();};
}
