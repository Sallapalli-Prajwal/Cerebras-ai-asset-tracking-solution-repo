# Deploy API + Next.js frontend to Google Cloud Run
# Usage: .\deploy\gcp\deploy.ps1 -ProjectId YOUR_PROJECT_ID [-Region us-central1]

param(
  [Parameter(Mandatory = $true)]
  [string]$ProjectId,
  [string]$Region = "us-central1",
  [string]$ApiToken = "asset-tracking-deploy-token"
)

$ErrorActionPreference = "Stop"

Write-Host "Project: $ProjectId  Region: $Region"

gcloud config set project $ProjectId

gcloud services enable run.googleapis.com cloudbuild.googleapis.com artifactregistry.googleapis.com --quiet

Write-Host "`n=== Deploying API ===" -ForegroundColor Cyan
Push-Location (Join-Path $PSScriptRoot "..\..\api")
gcloud run deploy asset-tracking-api `
  --source . `
  --region $Region `
  --platform managed `
  --allow-unauthenticated `
  --port 8080 `
  --memory 512Mi `
  --cpu 1 `
  --min-instances 0 `
  --max-instances 1 `
  --quiet
Pop-Location

$ApiUrl = gcloud run services describe asset-tracking-api --region $Region --format "value(status.url)"
if (-not $ApiUrl) { throw "Could not read API service URL" }
$ApiBase = "$ApiUrl/v1"
Write-Host "API URL: $ApiBase" -ForegroundColor Green

Write-Host "`n=== Deploying Web (Next.js) ===" -ForegroundColor Cyan
Push-Location (Join-Path $PSScriptRoot "..\..")
gcloud run deploy asset-tracking-web `
  --source . `
  --dockerfile Dockerfile.web `
  --region $Region `
  --platform managed `
  --allow-unauthenticated `
  --port 3000 `
  --memory 1Gi `
  --cpu 1 `
  --min-instances 0 `
  --max-instances 3 `
  --set-env-vars "API_BASE_URL=$ApiBase,API_TOKEN=$ApiToken" `
  --quiet
Pop-Location

$WebUrl = gcloud run services describe asset-tracking-web --region $Region --format "value(status.url)"
Write-Host "`n=== Done ===" -ForegroundColor Green
Write-Host "Frontend (submit this URL): $WebUrl"
Write-Host "API:                      $ApiBase"
Write-Host "Health:                   $ApiUrl/health"
Write-Host "`nTest reset: curl -X POST $WebUrl/api/upstream/reset"
