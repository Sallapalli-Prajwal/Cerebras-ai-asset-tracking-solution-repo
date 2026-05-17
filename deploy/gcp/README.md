# Deploy to Google Cloud Run

Deploys both services:

| Service | Cloud Run name | Source |
|---------|----------------|--------|
| API | `asset-tracking-api` | `api/` (existing Dockerfile) |
| Web | `asset-tracking-web` | repo root + `Dockerfile.web` |

## Prerequisites

1. [Google Cloud account](https://cloud.google.com) with billing enabled
2. [gcloud CLI](https://cloud.google.com/sdk/docs/install) installed
3. Login: `gcloud auth login`
4. Create or pick a project, note the **Project ID**

## One-command deploy (PowerShell)

From repo root:

```powershell
.\deploy\gcp\deploy.ps1 -ProjectId YOUR_GCP_PROJECT_ID
```

Optional:

```powershell
.\deploy\gcp\deploy.ps1 -ProjectId YOUR_GCP_PROJECT_ID -Region us-central1 -ApiToken your-secret-token
```

## Manual deploy

### API

```bash
cd api
gcloud run deploy asset-tracking-api \
  --source . \
  --region us-central1 \
  --allow-unauthenticated \
  --port 8080 \
  --max-instances 1
```

### Web

```bash
# From repo root — set API URL from step above
gcloud run deploy asset-tracking-web \
  --source . \
  --dockerfile Dockerfile.web \
  --region us-central1 \
  --allow-unauthenticated \
  --port 3000 \
  --set-env-vars "API_BASE_URL=https://YOUR-API-URL/v1,API_TOKEN=your-token"
```

## After deploy

- Open the **web** URL in a browser
- Reset demo data: `POST https://YOUR-WEB-URL/api/upstream/reset`
- Submit the **web** URL on the challenge form

## Notes

- SQLite on Cloud Run is ephemeral; redeploys reseed. Use `/api/upstream/reset` before your Loom.
- API is limited to **1 instance** so SQLite stays consistent.
