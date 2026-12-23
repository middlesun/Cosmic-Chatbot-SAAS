# CosmicCouncil — Cloudflare Deployment & Recovery Guide

This guide documents CosmicCouncil's two Cloudflare Workers, required runtime configuration (**names only — never store real values in Git**), safe deployment checks, and recovery steps.

---

## 1. Workers Overview

| Worker Name | Config File | Entry Point | Purpose |
| :--- | :--- | :--- | :--- |
| **`cosmic-chatbot-saas`** | `wrangler.jsonc` | `./worker.ts` | Main website, static assets (`./dist`), `/api/*` routes, auth, consultations, payments, Instant Clarity, and `PREP_QUEUE` producer. |
| **`cosmiccouncil-prep`** | `wrangler.prep.jsonc` | `./worker.prep.ts` | Slim background preparation Worker consuming `cosmiccouncil-prep-queue` (DLQ: `cosmiccouncil-prep-dlq`) and running scheduled crons (`*/5 * * * *`, `5 0 * * *`). |

### Protected Infrastructure Files
Never delete, empty, truncate, or modify these four files without a justified infrastructure requirement:
- `wrangler.jsonc`
- `wrangler.prep.jsonc`
- `worker.ts`
- `worker.prep.ts`

Both Workers must keep `"keep_vars": true` and `"limits": { "cpu_ms": 30000 }`.

---

## 2. Build-Time vs Runtime Configuration

Cloudflare Workers Builds has **two separate variable locations**:

1. **Build Variables** (*Settings → Build → Variables and Secrets*): Used only while `npm run build` compiles the frontend.
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
2. **Runtime Variables & Secrets** (*Settings → Variables and Secrets*): Passed into the Worker's `env` object at request time and copied into `process.env` by `syncWorkerEnvOnce()`.
   - Build variables are **not** automatically available at runtime — both must exist in the right place.

---

## 3. Main Worker (`cosmic-chatbot-saas`) Runtime Variables

Keep an offline backup of actual values in a password manager. Never commit values to GitHub.

### Secret (Encrypted)
- `SUPABASE_SERVICE_ROLE_KEY` *(full database access — keep strictly server-side)*
- `OPENROUTER_API_KEY`
- `FREE_ASTROLOGY_API_KEY`
- `DODO_API_KEY`
- `DODO_WEBHOOK_SECRET`
- `RESEND_API_KEY`

### Text (Non-Sensitive Settings)
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`
- `SUPABASE_URL`
- `SUPABASE_ANON_KEY`
- `OPENROUTER_CONSULTATION_MODEL`
- `OPENROUTER_UTILITY_MODEL`
- `DODO_ENVIRONMENT`
- `DODO_PRODUCT_PACK_10K`
- `DODO_PRODUCT_PACK_30K`
- `DODO_PRODUCT_PACK_50K`
- `DODO_PRODUCT_PACK_75K`
- `DODO_PRODUCT_PRO`
- `DODO_PRODUCT_GURU`
- `SANITY_PROJECT_ID`
- `SANITY_DATASET`
- `APP_URL`

### Optional / Feature-Specific Variables
- **V2 Chart Engine / FreeAstroAPI:** `FREE_ASTRO_API_KEY` (Secret — separate from `FREE_ASTROLOGY_API_KEY`), `FREE_ASTRO_RATE_MS`, `FREE_ASTROLOGY_RATE_MS`
- **Admin encryption:** `ADMIN_ENCRYPTION_SECRET` (Secret — falls back to `SUPABASE_SERVICE_ROLE_KEY` if unset)
- **Email & Admin defaults:** `RESEND_FROM_EMAIL`, `SUPPORT_EMAIL`, `RESEND_SUPPORT_EMAIL`, `PRIMARY_ADMIN_EMAIL`
- **Discover YouTube sync:** `YOUTUBE_DATA_API_KEY` / `YOUTUBE_DATA_API_KEYS` (Secret)
- **Abuse hashing & tuning:** `IP_HASH_SALT` (Secret), `OPENROUTER_JEV_MODEL`, `DIRECT_CI_MASTER_PROMPT_SLUG`, `ASTROWAY_API_KEY`, `ASTROLOGY_API_IO_KEY`, `LOG_LEVEL`, `VERBOSE_LOGGING`

### Preparation Worker (`cosmiccouncil-prep`) Runtime Variables
- Secrets: `SUPABASE_URL` (or `VITE_SUPABASE_URL`), `SUPABASE_SERVICE_ROLE_KEY`, optional `FREE_ASTROLOGY_API_KEY` / `FREE_ASTRO_API_KEY`
- Optional flags (Text): `FREE_ASTROLOGY_RATE_MS`, `FREE_ASTRO_RATE_MS`, `PREP_CRON_CATCHUP_ENABLED`, `PREP_CANARY_PROFILE_ID`

---

## 4. Deployment Commands & Built-In Safeguards

Every `npm run build` automatically runs `node scripts/validateCloudflareInfra.mjs` before Vite compiles. If any of the four protected files is missing, empty, invalid, misnamed, missing `keep_vars: true`, missing `assets.run_worker_first: ["/api/*"]`, or missing queue/cron settings, **the build stops before Wrangler can upload a broken version**.

### Recommended Cloudflare Dashboard Build/Deploy Commands
- **Main Worker (`cosmic-chatbot-saas`):**
  - Build command: `npm run build`
  - Deploy command: `npx wrangler deploy --config wrangler.jsonc`
- **Preparation Worker (`cosmiccouncil-prep`):**
  - Build command: `node scripts/validateCloudflareInfra.mjs --target=prep`
  - Deploy command: `npx wrangler deploy --config wrangler.prep.jsonc`

*(Passing `--config` explicitly guarantees Wrangler fails immediately if the config file is ever deleted, even if the validation script were also missing.)*

### Local / CLI Scripts (`package.json`)
- `npm run cf:validate` — Validates both Workers' configs and entry points (offline, zero secrets).
- `npm run cf:deploy` — Validates main config, builds `./dist`, and deploys `wrangler.jsonc`.
- `npm run cf:prep:deploy` — Validates prep config and deploys `wrangler.prep.jsonc`.
- `npm run cf:health -- https://cosmiccouncil.chat` — Verifies `/api/health` and `/api/config/public` return JSON with all expected flags present.
- `npm run cf:health -- --worker=prep https://<prep-worker-url>` — Verifies prep Worker `/health` probe.

### Wrangler Version Pinning
- `wrangler.jsonc` uses `observability.issues.enabled`, which requires **Wrangler `>= 4.134.0`**.
- `wrangler` is currently **not** pinned in `package.json` (`npx wrangler` fetches npm `latest`, currently `4.177.0`).
- To pin without guessing: check the exact Wrangler version printed in your last successful Cloudflare Build log, then run once locally:
  ```bash
  npm install --save-dev --save-exact wrangler@<VERSION_FROM_BUILD_LOG>
  ```

---

## 5. Health Verification & Candidate Testing

After any deployment (or against a candidate version preview URL **before** promoting it to 100% traffic):

1. Run:
   ```bash
   node scripts/verifyDeploymentHealth.mjs https://<site-or-preview-url>
   ```
   Or open `https://cosmiccouncil.chat/api/health` in your browser and confirm all 7 flags are `true`:
   `supabaseServer`, `supabaseClient`, `openrouter`, `freeAstrologyApi`, `dodoPayments`, `resend`, `sanityBlog`.
2. **Important distinction:** `/api/health` only confirms that the **environment variables are present** — it does **not** prove external APIs (Supabase, OpenRouter, Dodo, Resend, Sanity, FreeAstrologyAPI) accepted the credentials or are currently reachable.
3. Complete a quick live smoke test: sign in, confirm saved birth profiles load, and open Instant Clarity.

### Optional Candidate-Version Flow (Zero Live Traffic Risk)
When you want to test a change before sending it to real users:
1. `npm run build`
2. `npx wrangler versions upload --config wrangler.jsonc` *(prints a preview URL without switching production traffic)*
3. `node scripts/verifyDeploymentHealth.mjs https://<preview-url>`
4. Promote in Dashboard (**Deployments → Version History → Deploy**) or `npx wrangler versions deploy --config wrangler.jsonc`.

---

## 6. Rollback & Recovery Procedure

### Instant Rollback (If a Deployment Breaks Production)
1. Open Cloudflare Dashboard → **Workers & Pages** → **`cosmic-chatbot-saas`**.
2. Go to **Deployments** → **Version History**.
3. Find the last known working version → click **`...`** → **Rollback**.
4. Production traffic switches back in seconds.

### Restoring Runtime Variables (If Ever Cleared Again)
> Remember: `keep_vars: true` inherits from the **latest uploaded version**, not the active rolled-back version. If a broken version ever clears runtime variables, rolling back restores traffic temporarily, **but** you must restore the variables on the latest version before resuming normal pushes.

1. Open **Workers & Pages** → **`cosmic-chatbot-saas`** → **Settings** → **Variables and Secrets**.
2. Verify `PREP_QUEUE` binding and build-time variables are still intact.
3. Re-add the 22 variables listed in Section 3 (selecting **Secret** or **Text** accordingly) using your offline backup.
4. Click **Deploy** once at the end.
5. Verify `https://cosmiccouncil.chat/api/health` shows all 7 integrations as `true`, then sign in and check saved profiles.
6. Leave `cosmiccouncil-prep` untouched unless its own variables were affected.
