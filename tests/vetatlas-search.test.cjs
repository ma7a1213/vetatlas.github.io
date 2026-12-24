const test = require('node:test');
const assert = require('node:assert/strict');
const { normalize, createEngine, distance, highlight, terms } = require('../search-engine');
const catalog = require('../data.json');
const meta = { symptom: id => catalog.symptomCatalog.find(x => x.id === id),
  animal: id => catalog.animals.find(x => x.id === id),
  type: id => catalog.types.find(x => x.id === id),
  system: id => catalog.systems.find(x => x.id === id) };

test('keyboard variants, Arabic diacritics, Latin accent and both numeral sets normalize without erasing distinct Sorani letters', () => {
  assert.equal(normalize('شيردان كوردی'), normalize('شیردان کوردی'));
  assert.equal(normalize('مُحَمَّد ١٢٣ ۱۲۳ café'), 'محمد 123 123 cafe');
  assert.equal(normalize('ڕ ڵ ۆ ێ ە'), 'ڕ ڵ ۆ ێ ە');
  assert.notEqual(normalize('ڕ'), normalize('ر'));
  assert.notEqual(normalize('ە'), normalize('ه'));
});

test('exact names rank above clinical mentions and results respect species filters', () => {
  const engine = createEngine(catalog.diseases, meta);
  assert.equal(engine.search('mastitis', 'cattle')[0].disease.id,'mastitis');
  assert.equal(engine.search('mastitis', 'sheep')[0].disease.id,'mastitis-sheep');
  assert.ok(engine.search('mastitis', 'sheep').every(x => x.disease.animal === 'sheep'));
  assert.equal(engine.search('التهاب الضرع')[0].disease.id,'mastitis');
  assert.deepEqual(engine.search('شيردان').map(x=>x.disease.id),engine.search('شیردان').map(x=>x.disease.id));
});

test('conservative fuzzy fallback fixes swapped/missing title letters, preserves no-match for unrelated terms', () => {
  const engine = createEngine(catalog.diseases, meta);
  assert.equal(distance('matsitis','mastitis',1),1);
  assert.ok(engine.search('matsitis','cattle')[0].fuzzy);
  assert.equal(engine.search('mastits','cattle')[0].disease.id,'mastitis');
  assert.deepEqual(engine.search('zzzzzzzzzz'), []);
  assert.deepEqual(engine.search('aa'), []);
});

test('search includes symptoms and published synonyms but does not turn unknown text into a diagnosis', () => {
  const fixtures = [{id:'first',animal:'dog',name:{en:'Alpha syndrome'}, aliases:['ALPHA medical term'],symptoms:['Vomiting'],summary:{en:'Test example'}},
    {id:'second',animal:'cat',name:{en:'Other syndrome'},summary:{en:'Mention of Alpha syndrome'}}];
  const engine = createEngine(fixtures);
  assert.equal(engine.search('alpha syndrome')[0].disease.id,'first');
  assert.equal(engine.search('vomiting')[0].disease.id,'first');
  assert.equal(engine.search('alpha medical term')[0].disease.id,'first');
  assert.deepEqual(engine.search('vomitnig'),[]);
});

test('query lengths and local cache bounded, highlight returns only literal segments (caller safely escapes HTML)', () => {
  assert.ok(terms('a '.repeat(200)).length <= 10);
  const input = '<script>Mastitis</script>';
  assert.equal(highlight(input, 'mastitis').map(x=>x.text).join(''),input);
  assert.deepEqual(highlight(input, 'mastitis').filter(x=>x.match).map(x=>x.text),['Mastitis']);
  assert.equal(highlight('Mastitis','mastits').filter(x=>x.match).length,0);
  const e=createEngine(catalog.diseases,meta);
  const first=e.search('mastitis');
  assert.equal(first,e.search('mastitis'));
});
