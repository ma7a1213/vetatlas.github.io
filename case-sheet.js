// Standalone VetAtlas clinical template: no network, storage, or AI calls.
const fields = [
  ['patient_id', 'Patient ID', 72], ['animal', 'Animal / species', 72], ['breed', 'Breed', 72],
  ['date', 'Date', 32], ['sex', 'Sex', 48], ['age', 'Age', 48], ['weight', 'Weight / unit', 48],
  ['history', 'Relevant history', 1400, true], ['symptoms', 'Clinical signs / symptoms', 1400, true],
  ['exam', 'Examination / vitals', 1400, true], ['diagnostics', 'Diagnostics / differentials', 1400, true],
  ['assessment', 'Clinical assessment', 1400, true], ['treatment', 'Veterinarian-directed treatment', 1400, true],
  ['follow_up', 'Follow-up and review', 1400, true], ['signature', 'Clinician name / signature', 120]
];

const copy = {
  en: {
    title: 'Clinical Case Sheet', tag: 'VETATLAS / CLINICAL WORKSHEET', reference: 'Reference topic', patient: 'Patient and visit',
    pdf: 'Download blank fillable PDF', fill: 'Fill on this page', print: 'Print completed sheet', visit: 'Visit record', notes: 'Clinical observations and plan',
    privacy: 'Entries stay in this page. VetAtlas does not save or send them. Leaving, reloading, or switching the site language clears your entries. Print only on a trusted device.',
    note: 'This is a blank clinical template. The reference topic is not a diagnosis. Assessment and treatment require a licensed veterinarian.',
    tip: 'The fillable PDF uses English labels. Open it in a PDF viewer that supports forms.',
    printError: 'Printing is unavailable in this browser.', labels: fields.map(field => field[1])
  },
  ku: {
    title: 'فۆڕمی کەیسی کلینیکی', tag: 'ڤێت ئەتڵەس / فۆڕمی کلینیکی', reference: 'بابەتی سەرچاوە', patient: 'نەخۆش و سەردان',
    pdf: 'داگرتنی PDFـی بەتاڵی پڕکردنەوە', fill: 'لەم پەڕەیەدا پڕی بکەوە', print: 'چاپکردنی فۆڕمی پڕکراوە', visit: 'تۆماری سەردان', notes: 'تێبینییە کلینیکییەکان و پلان',
    privacy: 'زانیارییەکان لە هەمان پەڕە دەمێننەوە؛ ڤێت ئەتڵەس خەزنیان ناکات و نایاننێرێت. بە دەرچوون، نوێکردنەوە یان گۆڕینی زمانی سایت دەسڕێنەوە. تەنها لە ئامێرێکی باوەڕپێکراو چاپ بکە.',
    note: 'ئەمە فۆڕمێکی بەتاڵە بۆ کاری کلینیکی. بابەتی سەرچاوە واتای دەستنیشانکردن نییە. هەڵسەنگاندن و چارەسەر پێویستی بە پزیشکی ئاژەڵانی مۆڵەتپێدراو هەیە.',
    tip: 'ناونیشانی خانەکانی PDF بە ئینگلیزییە. لە بەرنامەیەکی PDF بیکەرەوە کە پشتگیری فۆڕم دەکات.',
    printError: 'چاپکردن لەم وێبگەڕەدا بەردەست نییە.',
    labels: ['ناسنامەی نەخۆش', 'جۆری ئاژەڵ', 'نەژاد', 'بەروار', 'ڕەگەز', 'تەمەن', 'کێش / یەکە', 'مێژووی پەیوەندیدار',
      'نیشانە کلینیکییەکان', 'پشکنین / نیشانە ژیانییەکان', 'پشکنینەکان / دەستنیشانە جیاکەرەوەکان',
      'هەڵسەنگاندنی کلینیکی', 'چارەسەر بە ڕێنمایی پزیشکی ئاژەڵان', 'بەدواداچوون و پێداچوونەوە', 'ناو / واژۆی پزیشکی ئاژەڵان']
  },
  ar: {
    title: 'استمارة الحالة السريرية', tag: 'ڤيت أطلس / استمارة سريرية', reference: 'موضوع مرجعي', patient: 'الحيوان والزيارة',
    pdf: 'تنزيل نموذج PDF فارغ قابل للتعبئة', fill: 'التعبئة على هذه الصفحة', print: 'طباعة الاستمارة المعبّأة', visit: 'سجل الزيارة', notes: 'الملاحظات السريرية والخطة',
    privacy: 'تبقى البيانات في هذه الصفحة فقط. لا يحفظها VetAtlas ولا يرسلها. تُمسح عند مغادرة الصفحة أو إعادة تحميلها أو تغيير لغة الموقع. اطبع على جهاز موثوق.',
    note: 'هذا نموذج سريري فارغ. الموضوع المرجعي ليس تشخيصاً. يتطلب التقييم والعلاج طبيباً بيطرياً مرخّصاً.',
    tip: 'تسميات حقول PDF بالإنجليزية. افتحه بقارئ PDF يدعم النماذج.',
    printError: 'الطباعة غير متاحة في هذا المتصفح.',
    labels: ['معرّف الحيوان', 'الحيوان / النوع', 'السلالة', 'التاريخ', 'الجنس', 'العمر', 'الوزن / الوحدة', 'التاريخ المرضي',
      'العلامات السريرية / الأعراض', 'الفحص / العلامات الحيوية', 'الفحوصات / التشخيصات التفريقية', 'التقييم السريري',
      'العلاج بإشراف الطبيب البيطري', 'المتابعة والمراجعة', 'اسم الطبيب البيطري / التوقيع']
  }
};

function ascii(value, fallback) {
  return String(value || '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[\u2010-\u2015]/g, '-')
    .replace(/[^\x20-\x7e]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 160) || fallback;
}
const literal = value => '(' + value.replace(/[\\()]/g, char => '\\' + char) + ')';

/**
 * Generate an unfilled one-page A4 PDF with native text AcroForm widgets.
 * Only published reference strings reach this serializer; clinical entries are
 * never copied to this downloadable template.
 */
export function buildCaseSheetPdf({ disease, species } = {}) {
  const W = 595.28, H = 841.89, M = 36, CW = W - M * 2;
  const x2 = n => n.toFixed(2);
  const num = n => Number(x2(n));
  const text = (x, top, size, content, font = 'F1', color = '0.10 0.22 0.27') =>
    `BT /${font} ${size} Tf ${color} rg 1 0 0 1 ${num(x)} ${num(H - top)} Tm ${literal(content)} Tj ET\n`;
  const rectangle = (x, top, w, h, color) => `${color} rg ${num(x)} ${num(H - top - h)} ${num(w)} ${num(h)} re f\n`;
  let objects = [''];
  const add = (content = '') => objects.push(content) - 1;
  const ref = index => index + ' 0 R';
  const catalog = add(), pages = add(), page = add(), form = add();
  const font = add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
  const bold = add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
  const stream = (body, extra = '') => `<< /Length ${body.length}${extra} >>\nstream\n${body}endstream`;
  const refs = [];
  const diseaseText = ascii(disease, 'See the VetAtlas disease page');
  const animalText = ascii(species, '');
  let art = rectangle(0, 0, W, 116, '0.94 0.98 0.98') + rectangle(0, 0, 8, 116, '0.02 0.38 0.38');
  art += text(M, 29, 9, 'VETATLAS / CLINICAL WORKSHEET', 'F2', '0.02 0.37 0.38');
  art += text(M, 57, 24, 'Clinical Case Sheet', 'F2');
  // Conservative Helvetica-Bold width estimate keeps long titles within A4.
  function estimatedWidth(value) {
    return [...value].reduce((sum, ch) => sum + (/[MW@%&mw]/.test(ch) ? 10 :
      /[A-Z]/.test(ch) ? 8 : /[ilfjtr .,:;]/.test(ch) ? 4.5 : 6.5), 0);
  }
  function splitLine(value, room) {
    let visible = value;
    while (visible && estimatedWidth(visible) > room) visible = visible.slice(0, -1);
    if (visible.length < value.length && visible.lastIndexOf(' ') > visible.length / 2) {
      visible = visible.slice(0, visible.lastIndexOf(' '));
    }
    return [visible, value.slice(visible.length).trim()];
  }
  const prefix = 'Reference topic: ';
  const [first, rest] = splitLine(diseaseText, CW - estimatedWidth(prefix) - 6);
  art += text(M, 79, 10, prefix + first, 'F2');
  if (rest) {
    const [second, remainder] = splitLine(rest, CW - 20);
    art += text(M, 93, 10, second + (remainder ? '...' : ''), 'F2');
  }
  art += text(M, 108, 8, 'Reference only. Diagnosis and treatment require a licensed veterinarian.', 'F1', '0.24 0.33 0.35');
  function band(top, label) {
    art += rectangle(M, top - 12, CW, 17, '0.93 0.97 0.97') + text(M + 7, top, 9, label, 'F2');
  }
  band(140, 'PATIENT AND VISIT');
  band(253, 'CLINICAL OBSERVATIONS AND PLAN');
  function drawField(field, x, top, w, h) {
    const [id, label, limit, multiline] = field;
    const y = H - (top + 15) - h;
    art += text(x + 1, top + 10, 9, label, 'F2');
    const v = id === 'animal' ? animalText.slice(0, 30) : '';
    let painting = `q 1 1 1 rg 0 0 ${num(w)} ${h} re f 0.62 0.72 0.73 RG 0.65 w 0.33 0.33 ${num(w - .66)} ${num(h - .66)} re S\n`;
    if (v) painting += `/Tx BMC q 1 1 ${num(w - 2)} ${h - 2} re W n BT /Helv 9 Tf 0.10 0.22 0.27 rg 1 0 0 1 4 ${num(h / 2 - 3)} Tm ${literal(v)} Tj ET Q EMC\n`;
    painting += 'Q\n';
    const ap = add(stream(painting, ` /Type /XObject /Subtype /Form /FormType 1 /BBox [0 0 ${num(w)} ${h}] /Resources << /Font << /Helv ${ref(font)} >> >>`));
    refs.push(add(`<< /Type /Annot /Subtype /Widget /FT /Tx /T ${literal(id)} /TU ${literal(label)} /V ${literal(v)} /DV ${literal(v)}
/Rect [${num(x)} ${num(y)} ${num(x + w)} ${num(y + h)}] /F 4 /Ff ${multiline ? 4096 : 0} /MaxLen ${limit} /P ${ref(page)}
/DA (/Helv 9 Tf 0.10 0.22 0.27 rg) /BS << /W 0.65 /S /S >> /MK << /BC [0.62 0.72 0.73] /BG [1 1 1] >> /AP << /N ${ref(ap)} >> >>`));
  }
  const gap = 10, col = (CW - gap * 3) / 4;
  for (let i = 0; i < 7; i++) drawField(fields[i], M + (i % 4) * (col + gap), 150 + 42 * Math.floor(i / 4), col, 23);
  for (let i = 7; i < 14; i++) drawField(fields[i], M, 261 + (i - 7) * 67, CW, 43);
  drawField(fields[14], M, 735, CW, 28);
  art += rectangle(M, 798, CW, .6, '0.68 0.75 0.75');
  art += text(M, 815, 8, 'Clinical education only. Handle completed medical records privately.', 'F1');
  art += text(W - M - 45, 815, 8, 'A4 / 1 OF 1', 'F2');
  const contents = add(stream(art));
  const widgets = refs.map(ref).join(' ');
  objects[catalog] = `<< /Type /Catalog /Pages ${ref(pages)} /AcroForm ${ref(form)} >>`;
  objects[pages] = `<< /Type /Pages /Count 1 /Kids [${ref(page)}] >>`;
  objects[page] = `<< /Type /Page /Parent ${ref(pages)} /MediaBox [0 0 ${W} ${H}] /Tabs /R /Resources << /Font << /F1 ${ref(font)} /F2 ${ref(bold)} >> >> /Contents ${ref(contents)} /Annots [${widgets}] >>`;
  objects[form] = `<< /Fields [${widgets}] /DR << /Font << /Helv ${ref(font)} >> >> /DA (/Helv 9 Tf 0.10 0.22 0.27 rg) /NeedAppearances false >>`;
  let pdf = '%PDF-1.7\n';
  const offsets = [0];
  for (let i = 1; i < objects.length; i++) {
    offsets.push(pdf.length);
    pdf += `${i} 0 obj\n${objects[i]}\nendobj\n`;
  }
  const startXref = pdf.length;
  pdf += `xref\n0 ${objects.length}\n0000000000 65535 f \n`;
  for (let i = 1; i < offsets.length; i++) pdf += String(offsets[i]).padStart(10, '0') + ' 00000 n \n';
  pdf += `trailer\n<< /Size ${objects.length} /Root ${ref(catalog)} >>\nstartxref\n${startXref}\n%%EOF\n`;
  return new TextEncoder().encode(pdf);
}

function el(tag, cls, text) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text !== undefined) node.textContent = text;
  return node;
}
function headingBlock(parent, t, refTitle) {
  const header = el('header', 'case-sheet-heading');
  header.append(el('p', 'case-sheet-tag', t.tag), el('h2', '', t.title));
  const reference = el('p', 'case-sheet-reference');
  reference.append(el('strong', '', t.reference + ': '));
  const value = el('bdi', '', refTitle);
  reference.append(value);
  header.append(reference);
  parent.append(header);
}

/** Mount an isolated in-memory case sheet with explicit blank download and print. */
export function mountCaseSheet(container, { lang = 'en', disease = '', species = '', diseaseEn, speciesEn } = {}) {
  const t = copy[lang] || copy.en;
  const direction = lang === 'ku' || lang === 'ar' ? 'rtl' : 'ltr';
  const refTitle = [disease, species].filter(Boolean).join(' / ');
  const section = el('section', 'case-sheet');
  section.lang = lang === 'ku' ? 'ckb' : lang;
  section.dir = direction;
  headingBlock(section, t, refTitle);
  section.append(el('p', 'case-sheet-note', t.note));
  const downloadRow = el('div', 'case-sheet-actions');
  const disclosure = el('details', 'case-sheet-options');
  disclosure.append(el('summary', '', t.fill), el('p', 'case-sheet-note', t.privacy));
  const form = el('form');
  form.autocomplete = 'off';
  form.addEventListener('submit', event => event.preventDefault());
  const inputs = [];
  const initial = fields.map(([id]) => id === 'animal' ? species : '');
  const patient = el('fieldset', 'case-sheet-fields case-sheet-patient');
  patient.append(el('legend', '', t.patient));
  const notes = el('fieldset', 'case-sheet-fields case-sheet-notes');
  notes.append(el('legend', '', t.notes));
  fields.forEach(([id, _caption, max, multiline], index) => {
    const label = el('label', 'case-sheet-field');
    const caption = el('span', '', t.labels[index]);
    const input = el(multiline ? 'textarea' : 'input', 'input');
    if (!multiline) input.type = id === 'date' ? 'date' : 'text';
    else input.rows = 4;
    input.autocomplete = 'off';
    input.maxLength = max;
    input.dir = 'auto';
    input.spellcheck = false;
    input.value = initial[index];
    inputs.push(input);
    label.append(caption, input);
    (index < 7 ? patient : notes).append(label);
  });
  const actions = el('div', 'case-sheet-actions');
  const download = el('button', 'btn btn--secondary', t.pdf);
  const print = el('button', 'btn btn--primary', t.print);
  const status = el('p', 'case-sheet-note');
  status.setAttribute('role', 'status');
  download.type = print.type = 'button';
  downloadRow.append(download);
  actions.append(print);
  form.append(patient, notes, actions, status);
  disclosure.append(form);
  section.append(downloadRow, el('p', 'case-sheet-note', t.tip), disclosure);
  container.replaceChildren(section);
  let printable;
  let clearPrintTimer;

  function clearPrint() {
    if (clearPrintTimer) window.clearTimeout(clearPrintTimer);
    clearPrintTimer = undefined;
    if (printable) {
      printable.remove();
      printable = undefined;
      document.body.classList.remove('case-sheet-printing');
    }
  }
  function clearOnLeave() {
    inputs.forEach((input, index) => { input.value = initial[index]; });
    clearPrint();
  }
  download.addEventListener('click', () => {
    const pdf = buildCaseSheetPdf({ disease: diseaseEn || disease, species: speciesEn || species });
    const blobUrl = URL.createObjectURL(new Blob([pdf], { type: 'application/pdf' }));
    const link = el('a');
    link.href = blobUrl;
    link.download = 'vetatlas-clinical-case-sheet.pdf';
    document.body.append(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(blobUrl), 30_000);
  });
  print.addEventListener('click', () => {
    clearPrint();
    if (typeof window.print !== 'function') { status.textContent = t.printError; return; }
    status.textContent = '';
    printable = el('article', 'case-sheet-print');
    printable.dir = direction;
    printable.lang = section.lang;
    headingBlock(printable, t, refTitle);
    printable.append(el('p', 'case-sheet-note', t.note));
    const createRows = (start, end, title) => {
      const group = el('section', 'case-sheet-print-group');
      group.append(el('h3', '', title));
      const items = el('dl', start === 0 ? 'case-sheet-print-patient' : 'case-sheet-print-notes');
      for (let i = start; i < end; i++) {
        const item = el('div', 'case-sheet-print-item');
        const value = el('dd', '', inputs[i].value);
        value.dir = 'auto';
        item.append(el('dt', '', t.labels[i]), value);
        items.append(item);
      }
      group.append(items);
      printable.append(group);
    };
    createRows(0, 7, t.visit);
    createRows(7, inputs.length, t.notes);
    document.body.append(printable);
    document.body.classList.add('case-sheet-printing');
    // Invoke directly from the button so mobile browsers retain user activation.
    try { window.print(); }
    catch { clearPrint(); status.textContent = t.printError; }
    // Most browsers fire afterprint. Keep a bounded fallback for viewers that do not.
    if (printable) clearPrintTimer = window.setTimeout(clearPrint, 120_000);
  });
  window.addEventListener('afterprint', clearPrint);
  window.addEventListener('pagehide', clearOnLeave);
  return () => {
    window.removeEventListener('afterprint', clearPrint);
    window.removeEventListener('pagehide', clearOnLeave);
    clearOnLeave();
    section.remove();
  };
}

