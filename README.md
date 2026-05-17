# Lab asset tracking

**Live app:** https://asset-tracking-web-4018057728.us-central1.run.app

Cerebras manufacturing challenge submission — technician scan workflows and a manager dashboard on top of the ops API, with server-side orchestration for deploy/store side-effects and cross-system reconciliation.

Use the header **role switcher** to move between **Tech** and **Manager**.

---

## Demo reset (before Loom or manual testing)

```bash
curl -X POST https://asset-tracking-web-4018057728.us-central1.run.app/api/upstream/reset \
  -H "Content-Type: application/json" -d "{}"
```

PowerShell: use `curl.exe` instead of `curl`.

---

## What I built

### Technician (`/tech/*`)

Mobile-first, scan-driven flows. Every field supports:

- **Handheld scanner** — Enter submits; focus stays on the active field
- **Camera** — `html5-qrcode` (works well scanning a phone screen / printed label)
- **Manual entry** — type + Continue
- **Upload / paste** — barcode image file, screenshot paste (Ctrl+V), or pasted tag text (e.g. `C0009025`)

| Route | Flow |
|---|---|
| `/tech/receive` | Asset tag → serial → location |
| `/tech/store` | Tag → confirm asset card → storage location |
| `/tech/deploy` | Tag → rack location (requires RU) |
| `/tech/transfer` | Tag → receiver badge |

API errors branch on `code` (e.g. `and_match_failed` shows the existing serial on the tag).

**Test barcodes:** `/dev/barcodes` — printable Code 128 labels for local or phone-to-webcam demos.

### Manager (`/manager/*`)

- **Register** — filter by state / site / custodian, search, pagination (25/page); highlights assets in received / RMA / disposed for standup
- **Asset detail** — state, location, procurement note, event timeline (newest first)
- **Reconciliation** (`/manager/reconcile`) — ops vs facilities vs finance, categorized with “action items only” by default

### Server routes

| Route | Why server-side |
|---|---|
| `POST /api/scans/deploy` | Deploy + facilities rack upsert + finance capitalize in one request |
| `POST /api/scans/store` | De-rack facilities when storing from `in_service` |
| `GET /api/reconcile` | Join three systems; bearer token never in the browser |
| `/api/upstream/*` | Same-origin proxy to ops API (`API_TOKEN` attached server-side) |

### Reconciliation categories

| Category | Meaning |
|---|---|
| **Rack mismatch** | Ops and facilities disagree — walk the floor |
| **Ghost in facilities** | Rack map shows equipment ops says isn't racked |
| **Finance needs review** | e.g. disposed but still capitalized |
| **Finance orphan** | Finance row with no ops asset |
| **Expected gap** | Normal scope difference (stored, not on rack map) |
| **All clear** | No action |

---

## Three calls I nearly made the other way

1. **Client-side mock writes vs server routes** — The proxy already keeps the token off the client, so browser POSTs to facilities/finance were possible. I used server routes for deploy/store side-effects so failed mock writes can't half-complete a scan the user thinks succeeded, and so the pattern matches reconciliation.

2. **Full receive form vs scan-only** — I considered model/manufacturer/class pickers. For dock speed I kept scan-only with sensible defaults on receive; the interesting cases are tag / serial / location, not SKU entry.

3. **Reconciliation as one flat diff table** — A single “mismatches” list is overwhelming at ~1000 assets. I categorized and default-filter to actionable rows so standup starts with “12 need a walk” not “987 rows.”

---

## Local development

From the **monorepo root**:

```bash
pnpm install
pnpm dev
# API :8080, app :3000
```

Copy env if needed: `cp starter/.env.example starter/.env`

| Variable | Purpose |
|---|---|
| `API_BASE_URL` | Upstream API including `/v1` (e.g. `http://localhost:8080/v1`) |
| `API_TOKEN` | Server-only bearer token — never `NEXT_PUBLIC_` |

Open http://localhost:3000.

**Windows / pnpm 11:** If install fails with `ERR_PNPM_IGNORED_BUILDS`, run `pnpm install` again (see `pnpm-workspace.yaml`). If port 8080 is in use, run `pnpm dev:app` only and point `API_BASE_URL` at your hosted API.

---

## Tests

```bash
pnpm --filter @asset-tracking/starter test
```

Covers scan input behavior, location parsing, barcode decode helpers, and reconciliation classification.

---

## Deployment (Google Cloud Run)

Both services run on GCP project `outfit-vision`, region `us-central1`:

| Service | URL |
|---|---|
| Web (use this) | https://asset-tracking-web-4018057728.us-central1.run.app |
| API backend | Used by the web app only — not meant to be opened in a browser. Health check: https://asset-tracking-api-4018057728.us-central1.run.app/health |

Web env vars: `API_BASE_URL=https://asset-tracking-api-4018057728.us-central1.run.app/v1`, `API_TOKEN`.

Full steps: [`deploy/gcp/README.md`](./deploy/gcp/README.md) and `deploy/gcp/deploy.ps1`.

SQLite on Cloud Run is ephemeral per instance; API is capped at **1 instance** for consistency. Redeploy or call reset before a recorded demo.

---

## Loom checklist

1. Reset demo data (command above)
2. Happy path: receive → store → deploy → transfer
3. Manager register → asset detail → reconcile (one actionable row)
4. Mention one UX choice from “Three calls” above

---

## Scope notes

**Built:** scan UX, manager views, reconciliation, deploy/store orchestration, dev barcodes, tests.

**Not built:** RMA/dispose UI, offline queue, bulk export, SSO, in-app production reset.

**Seed quirk:** `C0000113` appears in finance (`pending_receipt`) but not in hand-crafted ops assets — useful orphan test for reconciliation.

---

## Reference docs

| Doc | |
|---|---|
| [`starter/docs/api-reference.md`](./starter/docs/api-reference.md) | API contract |
| [`starter/docs/happy-path.md`](./starter/docs/happy-path.md) | 10-step smoke test |
| [`docs/CHALLENGE.md`](./docs/CHALLENGE.md) | Original challenge brief |
