
# VetAtlas AI setup

VetAtlas stays on static hosting. The optional `vetatlas-ai` Supabase Edge Function owns provider requests, key encryption, authorization, and usage reservations. AI starts disabled. A missing or unavailable function leaves the catalog, symptom checker, comparison, and existing sign-in available.

## Prepare staging and production

1. Verify a restorable backup of the target database before applying the migration. Account for any existing Auth and Storage data in the backup plan. Use a separate Supabase project for deployment verification and synthetic users, images, and credentials.
2. Apply the [additive migration](../supabase/migrations/20261211122821_vetatlas_ai.sql) with the project's migration workflow or its SQL editor. It creates three tables in a private schema and grants AI RPC execution only to the service role. It does not change the existing catalog, users, storage, or RLS policies.
3. Create a [Cloudflare Turnstile widget](https://developers.cloudflare.com/turnstile/get-started/) for the website hostnames. Use a Managed widget and add the exact hostnames in its dashboard. Configure the following Edge Function secrets through the Supabase dashboard or an env file kept outside Git.

| Variable | Value |
| --- | --- |
| `AI_ALLOWED_ORIGINS` | Comma-separated exact page origins, for example `https://vetatlas.dpdns.org`. Use explicit staging origins in staging. No trailing slash or wildcard. |
| `AI_ENCRYPTION_KEY` | Random 32-byte AES key, Base64-encoded. Generate and keep it in a secrets manager. The key must survive redeploys. |
| `AI_TURNSTILE_SITE_KEY` | Public site key for the Managed widget. |
| `AI_TURNSTILE_SECRET_KEY` | Matching private verification key. |
| `AI_CUSTOM_ENDPOINTS` | Optional comma-separated list of exact HTTPS OpenAI-compatible chat completions URLs. Use public IP-backed domains with operator-controlled or trusted DNS. No IP literals, ports, credentials, query strings, or redirects. |
| `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` | Standard Edge Function environment values supplied by Supabase. Keep the service-role key in the Edge Function environment. |
| `AI_SUPABASE_PUBLISHABLE_KEY`, `AI_SUPABASE_SECRET_KEY` | Optional server-side overrides when using Supabase's publishable and secret key pair. |

4. Deploy `vetatlas-ai` to the same Supabase project configured by `supabase-config.js`. From the repository root, use the Supabase CLI command `supabase functions deploy vetatlas-ai --project-ref PROJECT_REF` with the desired project reference. Keep the function's configuration in `supabase/config.toml`. The shared gateway route accepts public status and chat requests. The function independently validates the administrator's session and trusted `app_metadata.vetatlas_admin` for every administrative action. [Supabase authorization headers](https://supabase.com/docs/guides/functions/auth-headers)
5. Sign in to VetAtlas and open **AI Settings** from the administrator account page. Pick one of the six providers and enter a model ID the key can access. For a custom provider, enter a preapproved URL ending at its chat completions endpoint. Save a provider key, run **Test saved connection**, and enable the assistant after the test passes. Only enable photo uploads for a model that accepts images. Use the streaming switch for providers or proxies that return a single JSON response.
6. In staging, verify a non-admin receives a denial, confirm the widget works on the exact site origin, and test text, image handling if enabled, and usage counters. Check that the selected model returns useful English, Arabic and Sorani Kurdish answers. Provider responses, per-model vision support and treatment of submitted data depend on the model and the provider.

## Usage and privacy

- The backend checks the origin and verifies a short-lived Turnstile response for each provider-backed public chat turn. A transient hash prevents replay. Provider calls require an atomic budget reservation, including administrator connection tests. Limits reset on UTC minute/day boundaries. Failed and cancelled attempts retain their reservations for the period, because the provider may already have accepted the request.
- The daily request cap, usage-unit cap and estimated USD cap are enforced before provider calls. The estimate uses bounded request size, output allowance, a fixed image allowance and the configured estimated rate. It is separate from provider invoices and model-specific tokenization. Configure a genuinely enforced provider-side spend limit or prepaid credit ceiling where available. The dashboard displays raw provider token totals when supplied by the selected adapter.
- Provider API keys are stored as AES-GCM ciphertext bound to the provider and custom URL. The browser receives a saved-key indicator. Changing provider or URL requires replacing or removing the old key. To rotate the encryption secret, first remove the saved provider key and keep AI disabled, update the Edge Function encryption secret, then save and test a new key.
- The function sends recent conversation context and an optional resized photo to the chosen provider. The provider's retention terms apply. VetAtlas stores no conversation or photo on the server. Text history is in memory by default. The tab-level opt-in preserves text for the tab session and the **Clear chat** button removes it. Browser-resized photos are not added to history. The runtime records aggregate usage, sanitized error codes, and temporary challenge hashes. Keep request-body logging disabled in any custom proxy. [Supabase invocation logging](https://supabase.com/docs/guides/functions/logging)
- The assistant retrieves up to three relevant reviewed dog or cat entries for general chat. **Ask AI** on a disease page selects the reviewed entry and opens an editable draft. For cattle and sheep, the assistant uses the reviewed condition and animal names. Links for reportable livestock diseases return local public-safety guidance. Regenerate the function's knowledge file with `node scripts/generate-ai-knowledge.cjs` when `data.json` changes and redeploy the function to update the snapshot. It does not use unreviewed live edits as model context. It includes a local emergency message for some common warning signs. Neither the pattern checks nor a provider answer can rule out an emergency or confirm a diagnosis.

## Checks and rollback

- Run `node --test tests/vetatlas-ai.test.mjs` for the provider, authorization, key storage, budget, photo and failure fixtures.
- Run `node scripts/generate-ai-knowledge.cjs --check` to verify the checked-in knowledge snapshot.
- To pause service immediately, switch off **Enable assistant** in AI Settings or remove the saved key. If needed, redeploy the previous Edge Function version and revert the web commit. The isolated AI tables can remain in place during rollback. No catalog migration or data restoration is needed for a UI rollback.

### Visitor API keys

Open **AI Assistant**, open **Connection settings**, choose your own API key if prompted, and select a provider and model. Paste the key in **Your API key**. **Other model…** accepts a model ID that is outside the presets. Google Gemini preselects `gemini-3.5-flash-lite`. Change the model if your account requires a different one. Custom endpoints are available when listed in `AI_CUSTOM_ENDPOINTS`.

Visitor keys are held in the open page and sent in the request body to the Edge Function. The function forwards the key only to the selected provider. VetAtlas does not store it in browser storage, the database, or application logs. Separate conversations are used when credentials or providers change. Requests in this mode use the visitor's provider account and have per-worker rate and concurrency limits. They do not use or unlock the shared site key.

On the production VetAtlas Supabase project, visitor-key mode is enabled by default for `https://vetatlas.dpdns.org`. Set `AI_PERSONAL_KEYS=false` to disable this route, or set `AI_PERSONAL_KEYS=true` and `AI_ALLOWED_ORIGINS` explicitly in staging. Visitor keys work independently of the shared-key migration. For site-wide Gemini access, an administrator saves a key in **Account → AI Settings → Google Gemini → Save a new key** after the shared backend is configured.

### Private Gemini key saved to an account

In **AI Assistant → Connection settings**, sign in to an existing VetAtlas account
if needed. Choose **Saved account key**, select a Gemini model, then enter and save
a key directly in VetAtlas. Select **Remove saved key** to delete it. The provider
bills that account's key. The key is not sent back to the browser, cannot be used
by other accounts, and is not the shared assistant credential. Signed-out
visitors can still use their own key in the current tab only. This feature does
not enable public registration or change the administrator login or permissions.

Infrastructure: apply the personal-key vault migration and deploy
`vetatlas-personal-key` before publishing the browser files. The Edge Function
checks each bearer token with Supabase Auth before invoking the service-role-only
Vault bridge. Public and ordinary authenticated database roles have no direct
access to the storage or bridge. Run `node --test tests/vetatlas-personal-key.test.mjs`
for account separation, credential redaction, and the emergency path. For a UI
rollback, revert the corresponding browser changes while retaining users' saved
credentials; do not delete the database schema or Vault entries as part of a
frontend rollback.
