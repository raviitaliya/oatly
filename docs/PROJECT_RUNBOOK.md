# Oatly Project Runbook

This runbook covers local development, Docker Compose operations, production image release, and deployment readiness. Commands are written for Windows PowerShell and should be run from the repository root unless stated otherwise.

## Project entry points

- Storefront: `frontend`
- Admin application: `admin`
- Active API: `plant-milk-store-backend-full\backend`
- MongoDB, app containers, and local ports: `docker-compose.yml`
- Kubernetes development manifests: `deploy\kubernetes`
- Jenkins pipeline: `Jenkinsfile`

The top-level `backend` folder is legacy and is not used by the Compose or Kubernetes deployments.

## Prerequisites

- Docker Desktop using Linux containers for the container workflows.
- Node.js 22 and npm for running the applications directly on Windows.
- Optional: MongoDB Compass, `kubectl`, Minikube, and Jenkins.

Check the installed tools:

```powershell
docker version
docker compose version
node --version
npm --version
```

## Recommended local run: Docker Compose

Create the ignored root `.env` file and generate a local-only JWT secret. Do not commit `.env` files:

```powershell
if (-not (Test-Path .\.env)) {
  Copy-Item .\.env.example .\.env
  $jwtSecret = node -e "process.stdout.write(require('crypto').randomBytes(48).toString('base64url'))"
  (Get-Content .\.env) -replace '^JWT_SECRET=.*$', "JWT_SECRET=$jwtSecret" |
    Set-Content -Encoding ascii .\.env
  Remove-Variable jwtSecret
} else {
  Write-Output 'Keeping the existing ignored .env file.'
}
if (-not (Select-String -Quiet -Path .\.env -Pattern '^JWT_SECRET=.+$')) {
  throw 'Set JWT_SECRET in the ignored root .env file before starting Compose.'
}
```

Build and start the full local stack:

```powershell
docker compose config --quiet
docker compose up --build -d
docker compose ps
```

Open the applications:

- Storefront: <http://localhost:5173>
- Admin: <http://localhost:5174>
- API health: <http://localhost:8000/health>
- Bundled Compose MongoDB in Compass: `mongodb://127.0.0.1:27018/Oatly`
- Existing Windows MongoDB in Compass: `mongodb://localhost:27017/Oatly`

Optional email, Cloudinary, and Razorpay integrations are disabled when their values are blank. Add valid local development credentials to the ignored root `.env` only when testing those integrations. Do not paste credentials into source files, command history, or this runbook.

To make the Compose backend use an existing MongoDB server running on Windows, set this in the ignored root `.env`:

```dotenv
MONGODB_URI=mongodb://host.docker.internal:27017/Oatly
```

Leave `MONGODB_URI` empty to use the bundled Compose MongoDB instead. The backend's host URI uses `host.docker.internal`; `localhost` inside a container refers to that container, not Windows.

### Compose operations

```powershell
# See service status
docker compose ps

# Follow all service logs, or select services
docker compose logs -f
docker compose logs -f backend
docker compose logs -f mongo

# Restart a service without changing its configuration
docker compose restart backend
# Rebuild and recreate containers after code or Compose configuration changes
docker compose up --build -d

# Check API and database health
Invoke-RestMethod http://localhost:8000/health
docker compose exec -T mongo mongosh --quiet --eval "db.adminCommand({ ping: 1 }).ok"

# Stop containers; the MongoDB volume is retained
docker compose down
```

The MongoDB data is stored in the `mongo-data` named volume. Do not run `docker compose down --volumes` unless you deliberately intend to delete that data.

## Run from source for development

Use this workflow when you want hot reload. It runs MongoDB in Docker and the API/storefront/admin as separate local processes.

### 1. Prepare the local environment and start MongoDB

The root `.env` is needed by Compose even when only starting MongoDB:

```powershell
if (-not (Test-Path .\.env)) {
  Copy-Item .\.env.example .\.env
  $composeJwt = node -e "process.stdout.write(require('crypto').randomBytes(48).toString('base64url'))"
  (Get-Content .\.env) -replace '^JWT_SECRET=.*$', "JWT_SECRET=$composeJwt" |
    Set-Content -Encoding ascii .\.env
  Remove-Variable composeJwt
} else {
  Write-Output 'Keeping the existing ignored .env file.'
}
if (-not (Select-String -Quiet -Path .\.env -Pattern '^JWT_SECRET=.+$')) {
  throw 'Set JWT_SECRET in the ignored root .env file before starting Compose.'
}
docker compose up -d mongo
```

Create an ignored API environment file with a different local JWT secret and point it at the Compose MongoDB port:

```powershell
$apiEnvPath = '.\plant-milk-store-backend-full\backend\.env'
if (-not (Test-Path $apiEnvPath)) {
  Copy-Item .\plant-milk-store-backend-full\backend\.env.example $apiEnvPath
}
$apiEnv = Get-Content $apiEnvPath
if ($apiEnv -match '^JWT_SECRET=(|replace_with_a_long_random_secret)$') {
  $apiJwt = node -e "process.stdout.write(require('crypto').randomBytes(48).toString('base64url'))"
  $apiEnv = $apiEnv -replace '^JWT_SECRET=.*$', "JWT_SECRET=$apiJwt"
  Remove-Variable apiJwt
}
$apiEnv = $apiEnv -replace '^MONGODB_URI=.*$', 'MONGODB_URI=mongodb://127.0.0.1:27018/Oatly'
$apiEnv = $apiEnv -replace '^DB_NAME=.*$', 'DB_NAME=Oatly'
$apiEnv = $apiEnv -replace '^CLIENT_URLS=.*$', 'CLIENT_URLS=http://localhost:5173,http://localhost:5174'
$apiEnv | Set-Content -Encoding ascii $apiEnvPath
Remove-Variable apiEnv
if (-not (Select-String -Quiet -Path $apiEnvPath -Pattern '^JWT_SECRET=(?!replace_with_a_long_random_secret$).+$')) {
  throw 'Set a non-placeholder JWT_SECRET in the ignored backend .env file.'
}
```

### 2. Run each application in its own PowerShell window

API:

```powershell
Set-Location .\plant-milk-store-backend-full\backend
npm ci
npm run dev
```

Storefront:

```powershell
Set-Location .\frontend
npm ci
npm run dev
```

Admin:

```powershell
Set-Location .\admin
npm ci
npm run dev
```

The Vite development ports are 5173 and 5174. The frontend clients use `http://localhost:8000/api` by default. Stop each process with `Ctrl+C`; from the repository root, stop the database with `docker compose stop mongo`.

## Production release: build and publish images

The Dockerfiles build a production Node.js API image and static frontend/admin images served by NGINX. The current Compose file is for local development, and the current Kubernetes base manifests are also development configuration; neither is a production deployment target as-is. See [production readiness](#production-deployment-readiness) before deploying.

Build immutable, commit-tagged images from the repository root:

```powershell
if (git status --porcelain) {
  throw 'Release from a clean, reviewed commit; the working tree has uncommitted changes.'
}
$namespace = Read-Host 'Docker Hub namespace'
$tag = (git rev-parse --short=12 HEAD).Trim()

docker build -f .\plant-milk-store-backend-full\backend\Dockerfile `
  -t "docker.io/$namespace/oatly-backend:$tag" .
docker build -f .\frontend\Dockerfile --build-arg VITE_API_BASE_URL=/api `
  -t "docker.io/$namespace/oatly-frontend:$tag" .
docker build -f .\admin\Dockerfile --build-arg VITE_API_BASE_URL=/api `
  -t "docker.io/$namespace/oatly-admin:$tag" .
```

Authenticate interactively (never put a registry password in a command or file), then push:

```powershell
docker login docker.io --username $namespace
docker push "docker.io/$namespace/oatly-backend:$tag"
docker push "docker.io/$namespace/oatly-frontend:$tag"
docker push "docker.io/$namespace/oatly-admin:$tag"
Remove-Variable namespace, tag
```

For CI, use the repository [Jenkinsfile](../Jenkinsfile) rather than storing credentials in the repository. Configure Jenkins credentials `oatly-dockerhub` (username/password) and, only for an approved cluster deployment, `oatly-kubeconfig` (secret file). The pipeline defaults `PUSH_IMAGES` and `DEPLOY_TO_K8S` to `false`; set `IMAGE_NAMESPACE` to the registry namespace when publishing. Configure the Jenkins job from SCM so `checkout scm` checks out the intended branch. The current Jenkins deploy stage applies the development base manifests, so keep `DEPLOY_TO_K8S=false` for production until the pipeline is changed to use a reviewed production overlay.

## Production deployment readiness

There is **no production-ready deployment command in this repository yet**. The Kubernetes base currently uses `NODE_ENV=development`, `.local` HTTP hostnames, a single in-cluster MongoDB replica, and no TLS configuration. Do not apply `deploy\kubernetes` to a public or production cluster.

Before deploying, an operator must:

1. Revoke and rotate credentials previously committed to Git history. Removing them from the current working tree does not remove historical copies.
2. Select a production domain and TLS certificate; configure ingress, HTTPS, trusted proxy behavior, and the API CORS/cookie origins for the real domains.
3. Use a managed MongoDB deployment (or design and test a production MongoDB HA/backup/restore plan), restricted credentials, TLS, and a tested recovery process.
4. Create a production Kubernetes overlay with `NODE_ENV=production`, production image references, TLS ingress, resource/replica policies, and externalized secrets. Store secret values in an approved secret manager; do not commit Kubernetes Secret values or `.env` files.
5. Confirm persistent media storage (for example, configured Cloudinary), monitoring, alerting, backups, and a rollback plan.
6. Review the target cluster and planned changes before applying anything.

Once that production overlay exists and has been reviewed, use the following **template** with its real path. It is intentionally not runnable against the current development-only manifests:

```powershell
# Verify this is the intended production cluster before continuing.
kubectl config get-contexts
kubectl config current-context
kubectl kustomize .\deploy\kubernetes\overlays\production

# Review the diff with the deployment owner before applying.
kubectl diff -k .\deploy\kubernetes\overlays\production
# Only after explicit change approval:
kubectl apply -k .\deploy\kubernetes\overlays\production
kubectl rollout status deployment/backend --namespace oatly --timeout=180s
kubectl rollout status deployment/frontend --namespace oatly --timeout=180s
kubectl rollout status deployment/admin --namespace oatly --timeout=180s
kubectl get pods,services,ingress,pvc --namespace oatly
```

## Local Kubernetes (Minikube only)

The repository's current Kubernetes manifests are suitable only for local development. Do not run these commands against a production context. Verify the context before any write:

```powershell
minikube status
kubectl config get-contexts
kubectl config current-context
kubectl get nodes
kubectl kustomize .\deploy\kubernetes
```

Minikube deployment requires local images, an ingress controller, and the `oatly-secrets` Secret. Before following the namespace/secret/apply steps in the root README, verify that the active context is the intended local Minikube cluster, inspect any existing `oatly` resources, and obtain deployment approval. The checks above are read-only and apply no Kubernetes resources.
