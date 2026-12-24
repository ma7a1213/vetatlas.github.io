import importlib.util,json,unittest
from pathlib import Path
P=Path(__file__).resolve().parent.parent
spec=importlib.util.spec_from_file_location('catalog_audit',P/'scripts/audit-catalog.py');m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)

class CatalogAuditTests(unittest.TestCase):
    def setUp(self):
        self.bundle=json.loads((P/'data.json').read_text())
    def test_cloud_replaces_not_merges_and_can_move(self):
        d=self.bundle['diseases'][0]
        new={'id':d['id'],'animal':'dog','name':{'en':'Fixture only'},'summary':{'en':'Synthetic test only'}}
        rows,errors=m.merge_catalog(self.bundle,[new]);self.assertFalse(errors)
        matches=[x for x in rows if x['id']==d['id']]
        self.assertEqual(len(matches),1);self.assertEqual(matches[0]['animal'],'dog');self.assertNotIn('treatment',matches[0])
    def test_cloud_deletion_excludes_record(self):
        d=self.bundle['diseases'][0]
        rows,_=m.merge_catalog(self.bundle,[{'id':d['id'],'animal':d['animal'],'deleted':True}])
        self.assertNotIn(d['id'],{x['id'] for x in rows})
    def test_invalid_names_flag_and_no_fake_data(self):
        rows,errors=m.merge_catalog(self.bundle,[{'id':'not-live','animal':'dog','name':{}}])
        self.assertTrue(errors);self.assertNotIn('not-live',{x['id'] for x in rows})
    def test_identity_conflicts_are_flagged_without_changing_cloud_category(self):
        row={'id':'local-fixture','animal':'dog','stored_animal':'cat','stored_id':'another','name':{'en':'Local fixture only'}}
        rows,errors=m.merge_catalog(self.bundle,[row,row])
        self.assertEqual(len([d for d in rows if d['id']=='local-fixture']),1)
        self.assertTrue(any('repeated exact' in x for x in errors))
        self.assertTrue(any('embedded species differs' in x for x in errors))
        self.assertTrue(any('embedded ID differs' in x for x in errors))
    def test_same_species_title_alias_and_cross_species_rejection(self):
        r=[{'id':'x','animal':'dog','name':{'en':'A rare disorder'},'aliases':['long distinct alternate']},{'id':'y','animal':'dog','name':{'en':'A RARE  disorder!'},'aliases':['CPR']},{'id':'z','animal':'dog','name':{'en':'Long distinct alternate'},'aliases':['CPR']},{'id':'cat-x','animal':'cat','name':{'en':'A rare disorder'},'aliases':['long distinct alternate']}]
        matches=m.duplicate_candidates(r)
        self.assertEqual(len(matches),2);self.assertTrue(all(x['records'][0].startswith('dog/') and x['records'][1].startswith('dog/') for x in matches))
    def test_unicode_keyboard_variants(self):
        self.assertEqual(m.normalize('كُوردي'),m.normalize('کوردی'))
    def test_url_safety(self):
        for bad in ('javascript:alert(0)','http://example.org','https://user:pass@example.org','https://example.org:bad','https://127.0.0.1','https://localhost','https://example.org/white space'):
            self.assertIsNone(m.url_value(bad),bad)
        self.assertEqual(m.url_value('10.1234/example'),'https://doi.org/10.1234/example')
        self.assertEqual(m.probe('https://example.org'),'skipped_unapproved_host')
    def test_all_bundle_counts_consistent(self):
        records,structural=m.merge_catalog(self.bundle,[])
        counts,flags,_=m.audit(self.bundle,records,{(d['animal'],d['id']) for d in records if d.get('image')},structural)
        self.assertEqual(sum(v['total'] for v in counts.values()),len(records))
        self.assertEqual(sum(v.get('missing_image',0)+v.get('configured_images',0) for v in counts.values()),len(records))
        self.assertEqual(sum(v.get('missing_image',0) for v in counts.values()),len(flags['missing_image']))
if __name__=='__main__':unittest.main()
