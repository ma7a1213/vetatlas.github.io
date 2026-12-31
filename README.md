# VetAtlas — Veterinary Disease Encyclopedia

[Open the live VetAtlas veterinary disease guide](https://vetatlas.dpdns.org/)

VetAtlas is a free educational veterinary disease encyclopedia for veterinary students and veterinarians, covering dogs, cats, cattle, sheep and poultry. Open the live guide above for the current catalog. The interface supports English, Sorani Kurdish and Arabic; source-reviewed clinical translations are added progressively. The bundled catalog supports offline reading, and Supabase supplies shared online catalog changes.

**For education only. Consult a licensed veterinarian.**

## Optional AI assistant

Set up the assistant, administrator settings, and production safeguards with the [AI setup guide](docs/ai.md).

## Run it locally

Browsers block `fetch()` of local JSON when a page is opened with `file://`, so use a small local server.

### Windows (included helper)

Double-click **`serve.ps1`**, or open PowerShell in this folder and run:

```powershell
powershell -ExecutionPolicy Bypass -File .\serve.ps1
```

Then open <http://localhost:8000>.

Choose another port if needed:

```powershell
powershell -ExecutionPolicy Bypass -File .\serve.ps1 -Port 8080
```

### Static hosting or preview on another system

Create a separate public directory containing `index.html`, `style.css`, `app.js`,
`data.json`, `supabase-config.js`, and the public raster images under `images/`.
Serve that directory with your static host. For a local preview, run this inside
the public directory:

```bash
python -m http.server 8000 --bind 127.0.0.1
```

Then open <http://127.0.0.1:8000>. Keep PowerShell scripts, backups, workspace
files and SQL out of the public directory.

### Opening `index.html` directly

The site detects the blocked JSON request and offers a **Choose data.json** button. Selecting the bundled `data.json` loads the built-in starter catalog without a server. A local server is still the most convenient option.

## Files

| File | Purpose |
| --- | --- |
| `index.html` | App shell, inline SVG icon sprite, header, footer and comparison tray |
| `style.css` | Responsive mobile-first theme, light/dark modes, RTL layout and print styles |
| `app.js` | Routing, pages, search, filters, comparison, symptom checker, language and theme |
| `data.json` | Built-in disease entries, taxonomy and the symptom catalogue |
| `serve.ps1` | Loopback-only Windows PowerShell web server and standalone local catalog API |
| `images/` | Photos added through the “Add disease” page (created automatically) |

The bundled catalog loads independently of the version-pinned Supabase client from jsDelivr. Cloud edits appear after synchronization. The content security policy allows the pinned script and managed `*.supabase.co` connections. For a custom Supabase domain, update `connect-src` in the page, local server, and hosting headers to include its HTTPS origin.

### Local API administrator

The website's sign-in page uses Supabase. The separate loopback API has an optional
administrator for local API clients. Local writes stay disabled until a verifier is
configured. Generate a verifier for a new, unique password in your PowerShell session:

```powershell
$env:VETATLAS_ADMIN_VERIFIER = & .\hash.ps1
.\serve.ps1
```

Use `POST /api/login` with JSON containing the username `admin` and your new password.
Pass the returned token in `Authorization: Bearer <token>` to local write requests.
The token expires after eight hours or when signed out. Each local catalog write
creates a verified, timestamped copy in `.vetatlas-backups` before replacing `data.json`.
The local API and the static catalog are separate from Supabase. Keep the verifier and the
backup directory private. Rotate the previous bundled password anywhere it was reused.

## Features

- Search and browsing by disease, sign or symptom across dogs, cats, cattle, sheep and poultry in the live guide.
- Filters for disease type, body system and severity, plus A–Z / Z–A sorting.
- Disease entries cover causes, affected animals, clinical signs, diagnosis, differential diagnoses, treatment, prevention, prognosis, emergency warnings, zoonotic risk and references; applicable food-animal entries include post-mortem and meat-safety information.
- Side-by-side comparison of any two diseases, including cross-species comparison and shared signs.
- Educational symptom checker ranked by the number of matching signs.
- Light/dark theme and English / Kurdish Sorani / Arabic interface with automatic RTL layout.
- Keyboard navigation, visible focus states, print-friendly disease entries and persistent disclaimers.
- Built-in offline starter catalog: 132 profiles (19 cattle, 18 sheep, 55 dogs and 40 cats). The live catalog is larger and includes poultry; open VetAtlas for the current catalog.

## Add a disease

### From the website

Sign in with the email and password of a Supabase administrator and choose **Add disease**. The form supports JPG, PNG, WebP and GIF photos up to 5 MB. Changes to animals and diseases are shared through Supabase. Reload the site to see changes made by another browser.


### By editing `data.json`

1. Open `data.json` in a UTF-8 capable editor.
2. Add a new object to the `diseases` array. Use the existing entries as a template.
3. Keep the disease `id` unique within its animal and use only IDs that already exist in the data:

```json
{
  "id": "example-disease",
  "animal": "cattle",
  "name": {
    "en": "Example disease",
    "ku": "نەخۆشی نموونە",
    "ar": "مرض مثال"
  },
  "summary": {
    "en": "One or two plain-language sentences.",
    "ku": "ڕستەیەک یان دوو ڕستەی سادە.",
    "ar": "جملة أو جملتان بلغة واضحة."
  },
  "aliases": ["Another English name"],
  "type": "bacterial",
  "systems": ["digestive"],
  "severity": "moderate",
  "zoonotic": false,
  "zoonoticNote": "",
  "notifiable": false,
  "notifiableNote": "",
  "meatSafe": true,
  "meatNote": "Whether meat can enter the food chain after recovery, official inspection and drug withdrawal. Give the conditions and any condemnation rules.",
  "causativeAgent": "Name of the organism or cause.",
  "affected": "Which animals and age groups are affected.",
  "symptoms": [
    "English clinical sign one",
    "English clinical sign two",
    "English clinical sign three"
  ],
  "symptomTags": ["fever", "appetite-loss", "diarrhea"],
  "diagnosis": "How the diagnosis is confirmed.",
  "postMortem": "Gross post-mortem findings and useful samples. Mention any zoonotic or notifiable-disease safety precautions.",
  "treatment": "Treatment principles. Mention that a veterinarian must direct treatment.",
  "prevention": "Prevention, vaccination and control measures.",
  "image": "images/example-photo.jpg",
  "imageAlt": "Short description of what the photo shows."
}
```

`image` and `imageAlt` are optional. Use a path relative to `index.html` (for photos added through the website, always `images/<file>`). Supported formats are JPG, PNG, WebP and GIF up to 5 MB.

4. Choose `type`, `systems`, `severity` and `symptomTags` from the existing ID lists in `data.json`:

- `types`: `bacterial`, `viral`, `parasitic`, `metabolic`, `nutritional`, `fungal`, `reproductive`, `complex`, `prion`
- `severities`: `critical`, `high`, `moderate`, `low`
- `systems`: `respiratory`, `digestive`, `skin`, `musculoskeletal`, `reproductive`, `nervous`, `mammary`, `urinary`, `circulatory`, `systemic`
- `symptomTags`: any `id` from `symptomCatalog`

5. If you need a new symptom, add it to `symptomCatalog` first:

```json
{
  "id": "new-symptom-id",
  "group": "general",
  "en": "New symptom",
  "ku": "نیشانەی نوێ",
  "ar": "عرض جديد"
}
```

Use a `group` from `general`, `digestive`, `respiratory`, `skin`, `musculoskeletal`, `reproductive`, `mammary`, `nervous`, `urinary`, `circulatory` or `systemic`.

6. Save with UTF-8 encoding. Reload the browser. Counts, search, filters, comparison and the symptom checker update automatically from the JSON.

The disease name and summary should include all three languages. Clinical descriptions use English source fields; reviewed Sorani and Arabic clinical overlays live under `clinical-locales/`. Where a current reviewed translation is unavailable, the guide labels the English source text as a fallback. Post-mortem content describes gross findings and sampling; histopathology and laboratory tests are still needed for a final diagnosis.

`meatSafe: true` means meat may enter the food chain only after recovery, official ante- and post-mortem inspection and completion of drug withdrawal periods. It is never permission to eat an animal that died of disease or was not slaughtered under inspection. Use official local meat-inspection rules for every decision.

## Supabase setup and upgrade

1. Back up the current conditions table. In **Authentication > Users**, confirm that your administrator has an email/password account. Set a new password if you reused the password from an older site build.
2. Review the actual deployed policies. The legacy `supabase.sql` is retained unchanged and is **not safe to run on production**, as it reflects historical catalog permissions. The live project's administrator-only-write restrictions were independently verified. Do not run any SQL, change authentication, or deploy functions based on this frontend release. Separately review and test proposed backend hardening and migrations before requesting explicit authorization.
3. In the SQL Editor, run the following after replacing the sample UUID with your administrator's user ID from **Authentication > Users**. This updates trusted app metadata while preserving existing metadata.

```sql
update auth.users
set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb)
    || '{"vetatlas_admin": true}'::jsonb
where id = '00000000-0000-0000-0000-000000000000'::uuid;
```

4. Keep your project's URL and publishable or legacy anon key in supabase-config.js. Verify that the configured key is public before deploying.
5. Verify your existing policies in a staging Supabase project before making deployment changes. Deploy the public frontend over HTTPS. Configure the host to send `Content-Security-Policy` with the page's policy plus `frame-ancestors 'none'`, `X-Content-Type-Options: nosniff`, and `Referrer-Policy: no-referrer`. Test public browsing and sign in as an administrator in separate staging sessions. Use staging fixtures for write tests.

The catalog reads bundled entries and applies cloud changes by ID. Deletions hide entries through cloud markers that preserve the saved record. Removing an animal from the catalog hides its diseases. Offline visitors see the bundled catalog. Catalog records acquire a `_vetatlas_rev` revision on their next save to detect stale edits between updated clients. A conflicting edit requires a reload.

## Dog and cat library

The bundled profiles include veterinary references, emergency warning signs, differential diagnoses, prognosis and species-specific details. A shared `conditionKey` pairs dog and cat profiles for a condition while each profile retains its own `id`. English clinical source text is preserved, with reviewed Sorani and Arabic overlays where available; the interface supports all three languages.

The companion library works immediately from `data.json`. `supabase/seed-companion.sql` is optional for teams that want these records in the hosted editing catalog. It inserts missing records only. Existing IDs, species-specific normalized English names or aliases, condition keys and matching deletion markers take precedence. Inspect the current catalog and any additional language aliases before importing. Verify a backup and test the seed in staging. Production execution requires approval.

Generate a fresh SQL seed from the reviewed catalog with `node scripts/generate-companion-seed.cjs`. Store the output as UTF-8. Clinical image credits and license information appear beside each local WebP. The original source and applicable licenses also appear in `images/COMPANION-CREDITS.md`.


## Content note

The entries are practical educational summaries, not a formulary or a diagnostic standard. Drug choices, withdrawal periods, vaccination schedules and notifiable-disease rules vary by country and change over time. Have local content reviewed by a licensed veterinarian before using the guide for decisions.

## Public search directory

The public directory generator publishes script-free disease **overviews** at stable paths `/disease/{animal}/{id}/`, updates the six existing directory pages, and rebuilds `sitemap.xml`. Each overview self-canonicalizes to its real path and links to the existing interactive hash route for the current complete clinical article, clinical photo, references, study PDF, and Case Sheet. The old hash routes remain valid.

Run from a clean staging checkout: `node scripts/generate-disease-directory.cjs --fetch-public --out /tmp/vetatlas-seo-preview`. The build uses the configured browser-publishable key only and requests public catalog presentation metadata, not auth/account data, images or revision secrets. It fails closed if a cloud request fails; do not deploy a partial or stale snapshot. For repeatable tests, add `--save-snapshot /tmp/current-public-rows.json`, then use `--snapshot /tmp/current-public-rows.json` and the same `--out`. Never commit that raw snapshot. `--bundle-only` is an explicit offline test mode, not the production catalog. `--check` detects a mismatch for the chosen source. Stale generated pages are reported without removal; review those paths before an explicit `--prune-generated` of generated presentation files only. No database write occurs.

After staging checks and publication authorization, run the generator against the exact verified fresh public snapshot with the repository root as the output (omit `--out`), commit only the generated disease/ directory, static-seo.css, existing directories, sitemap and generator/tests, and verify deployment. Repeat after published catalog changes; the live hash library continues to be the up-to-date source between snapshots. The `sync-public-directory` workflow checks the public catalog after every scheduled publishing round, verifies a deterministic full snapshot, commits only generated files when needed, and requests an existing GitHub Pages build. No new secret or repository setting is required. GitHub Actions must be enabled and allowed to write contents and request Pages builds; protected branches can intentionally block the commit. It never force-pushes, changes deployment settings, removes records, or prunes generated HTML automatically. A failed or stale snapshot leaves the previous release intact. If GitHub refuses the built-in Pages rebuild token, the previous site stays live and an administrator should inspect the failed workflow rather than adding a broad personal access token. The schedule may run late because GitHub-hosted cron is best-effort. Check sitemap, canonical, public HTTP 200, unknown HTTP 404, directory links and two representative no-JavaScript pages before and after deploy. Search Console indexing must be verified separately. Kurdish and Arabic names and summaries appear with their original language/direction when both exist; no hreflang alternatives are asserted until full language-specific URLs exist.

**indexnow-verification.txt** is the public IndexNow ownership proof for vetatlas.dpdns.org.

### Production assets

The static Pages deployment uses checked-in `app.min.js`, `style.min.css`, and `data.compact.json` generated from the readable source files. Use Node.js with `npm ci`, then `npm run build` after editing source or the bundled data, and commit the generated assets together. No build or package installation runs in a visitor's browser. The source data is unchanged; the compact representation preserves exactly the same JSON values. Bump the service worker release and asset version on each public release.
