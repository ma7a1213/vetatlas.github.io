# VetAtlas public catalog quality audit

**Snapshot:** 2026-12-24, 19:22:15 UTC (22:22:15 Baghdad). **Baseline:** `128d5cfe7302c940458bc0781f3a1f0c9edfa464`. All five live species; published disease metadata only. The audit made anonymous, paginated GET requests to the existing public catalog and used the application's cloud-replacement/animal-move/tombstone semantics rather than silently filling incomplete cloud records from old bundled content. No records were written, deleted, or changed; no credentials or raw medical prose were exported. The static fallback alone has 132 diseases and is insufficient to audit the live platform.

## Results by species

| Species | Published | Configured image | Missing image | Missing structured differential | Missing KU and AR title + summary | Missing separate emergency and prognosis fields | Missing dedicated references | Missing dedicated or bundled references |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Dog | 106 | 84 | 22 | 9 | 59 | 51 | 9 | 9 |
| Cat | 93 | 80 | 13 | 10 | 44 | 53 | 10 | 9 |
| Cattle | 70 | 57 | 13 | 21 | 0 | 70 | 21 | 11 |
| Sheep | 68 | 54 | 14 | 16 | 0 | 68 | 16 | 2 |
| Poultry | 11 | 11 | 0 | 0 | 0 | 11 | 0 | 0 |
| **Total** | **348** | **286** | **62** | **56** | **103** | **253** | **56** | **31** |

A configured photo is not equivalent to a decoded, medically correct, properly licensed image. Photo presence was counted by public ID-only queries (not downloading inline base64 photos). 3 configured records lack an explicit image-alt field; 278 lack a structured credit object. The latter is an editor-structure flag, not proof of uncredited use: legacy entries can have attribution inside diagnosis text. All 348 contain an English title/summary, populated core signs, diagnosis, treatment, and prevention text. Clinical text presence does not establish medical accuracy. English/Kurdish/Arabic quality requires domain-competent translation review; the 103 rows above lack both localized names and summaries, rather than proving existing translations are wrong.

## Structural and duplicate screening

- 0 same-species normalized exact title matches, title/alias matches, or shared multi-word specific aliases. The check intentionally excludes generic short alias/abbreviation matches, same-disease titles in different species, and semantic guesses. This is not a proof of zero semantic duplicates.
- Identifier-only live follow-up at 19:24 UTC: zero repeated exact public identities, zero exact duplicate bundled identities, zero disagreements between embedded ID or species and public row identity. This is structural consistency, not medical validation of species.
- 6 systems fields have an invalid/non-array shape. The current UI tolerates legacy strings by splitting them, so these are migration/review candidates rather than six broken routes. Preserve current semantics and validate taxonomy before converting.
- 7 returned public rows lack a disease identity and were excluded from the visible disease count, as the application excludes them. They are not asserted to be missing published diseases. No non-catalog/administrative field data was read or exported.
- 0 syntactically invalid or ambiguous non-inline configured image paths among the visible records. No claim about the full image corpus's HTTP reachability or decoding.
- No invalid structured types, severity IDs, symptom tags, zoonotic/reportable boolean types or structured reference objects detected. These consistency checks do not validate actual disease classification, medications or textual recommendations against veterinary evidence.

## Bounded HTTP checks

15 distinct reference URLs were sampled across the five species by host allowlist; 5 returned HTTP 200, 1 HTTP 203, 9 HTTP 302. No sampled response was 404 or 410. Redirects were deliberately not followed; redirects, access blocks and timeouts are inconclusive. Two allowlisted non-inline image URLs sampled returned HTTP 200. These are connectivity probes, not endorsement of reference content or image attribution/licensing. Inline photos were excluded from download.

## Prioritized action queue

1. Existing missing differential queue: verify 56 remaining against veterinary references, update only individually verified structured values. Keep count and evidence source; no placeholder medical guesses.
2. Core safety content review: 253 separate emergency/prognosis fields are absent, while relevant information may already be in prose. Add dedicated editable fields (separate UI change) where useful; migrate only statements that are source-verified. Flag uncertainty for administrator review, especially medication, zoonotic, reportable, treatment and inspection/withdrawal information. Do not convert text absence into fabricated clinical guidance.
3. Missing images: 62 remaining. Verify disease/species/real clinical photo, license, caption, attribution and decode; do not substitute generated art for clinical evidence. Review 3 absent alt fields and structured credit objects; ensure credits in existing prose are preserved.
4. Translate and review 103 legacy dog/cat titles and summaries into Kurdish and Arabic using correct veterinary terminology. Preserve scientific names and existing text until each translation is independently verified.
5. Standalone reference section: 31 lack dedicated or bundled references; review legacy prose citation extraction and image-only citations before declaring truly missing. Validate relevant reliable source first; do not invent URLs or alter clinical text automatically.
6. Audit the 6 legacy systems field shapes before a backward-compatible normalization; do not apply destructive or blanket changes. No duplicate deletions.

## Reproducing without production writes

From this checkout:

```sh
python scripts/audit-catalog.py --output /tmp/vetatlas-catalog-audit.json
python scripts/audit-catalog.py --output /tmp/vetatlas-catalog-audit-with-links.json --check-urls
PYTHONDONTWRITEBYTECODE=1 python -m unittest discover -s tests -p 'test_catalog_audit.py' -v
python scripts/audit-catalog.py --bundled-only --output /tmp/vetatlas-fallback-audit.json
```

The script rejects privileged credentials and unexpected project endpoints, only requests existing public `conditions` metadata, excludes the inline photo field, limits response pagination and sampled URL requests, never sends production write requests, and records issue counts/record IDs in the chosen local JSON output. Reports may vary as authorized daily publishing and editorial repairs continue. The 8 unit tests cover cloud replacement precedence, moved and deleted records, exact identity conflicts, invalid entries, duplicate controls, Arabic/Kurdish keyboard equivalence, URL safety and count invariants. Test fixtures exist only in memory; no production insert.
