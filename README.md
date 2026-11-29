# Oatly

Plant-based dairy e-commerce application with a React storefront, admin panel, Express API, MongoDB, and Socket.IO.

The deployment configuration in this repository uses `plant-milk-store-backend-full/backend` as the API. The older `backend` folder is not used by these container and Kubernetes manifests.

For complete PowerShell startup, operations, and release commands, see the [project runbook](docs/PROJECT_RUNBOOK.md). For the system context, components, deployment topology, and production limitations, see the [high-level design](docs/HIGH_LEVEL_DESIGN.md). For an interview-ready walkthrough of the development and deployment approach, see the [interview guide](docs/INTERVIEW_GUIDE.md).

## One-click local runner

Start Docker Desktop, then double-click the single launcher file `run-oatly.bat` from File Explorer:

```powershell
.\run-oatly.bat
```

The launcher creates a local `.env` with a generated JWT secret only if needed, builds app images and applies saved source changes, starts the Compose stack, then opens the storefront and admin pages. Save your code before running it. Run `.\run-oatly.bat rebuild` for a slower clean build without Docker cache, `.\run-oatly.bat status` to check services, or `.\run-oatly.bat stop` to stop them without deleting MongoDB data.

The local runner rebuilds only this machine's images. A production deployment must separately publish the rebuilt images and deploy them through the configured CI/CD pipeline; restarting existing production containers alone does not update their image.

## Run locally with Docker Compose

Prerequisites: Docker Desktop with the Linux container engine running.

1. Copy the environment template and create a private JWT secret:

   ```powershell
   Copy-Item .env.example .env
   $jwtSecret = node -e "process.stdout.write(require('crypto').randomBytes(48).toString('base64url'))"
   (Get-Content .env) -replace '^JWT_SECRET=.*$', "JWT_SECRET=$jwtSecret" | Set-Content .env
   ```

   Add credentials for optional email, Cloudinary, and Razorpay integrations to `.env` if you need them.

2. Build and start the apps:

   ```powershell
   docker compose up --build -d
   docker compose ps
   ```

3. Open:
   - Storefront: <http://localhost:5173>
   - Admin panel: <http://localhost:5174>
   - Backend health: <http://localhost:8000/health>
   - Bundled Compose MongoDB in Compass: `mongodb://127.0.0.1:27018/Oatly`

To use your existing Windows MongoDB server and its data, set `MONGODB_URI=mongodb://host.docker.internal:27017/Oatly` in the ignored root `.env`; connect Compass to `mongodb://localhost:27017/Oatly`. The template defaults to the bundled Compose MongoDB at `mongodb://mongo:27017`; connect Compass to that database on port `27018`. When running the backend directly on Windows, its URI is `mongodb://127.0.0.1:27018/Oatly`. The hostnames differ because a container cannot use `localhost` to reach a service running on Windows.

Compose exposes the local MongoDB port only on loopback. Its data persists in the `mongo-data` volume. `docker compose down` keeps the database; `docker compose down -v` deletes it.

## Kubernetes deployment

The manifests under `deploy/kubernetes` are for a local development cluster. They deploy the API, both web apps, and a single authenticated MongoDB instance with a persistent volume claim. The local cluster uses HTTP and development cookie settings. Do not expose this setup to the public internet as-is; configure TLS ingress, `NODE_ENV=production`, `CLIENT_URLS`, managed database backups, and production secrets first.

Prerequisites:
- Kubernetes cluster and `kubectl`
- An NGINX Ingress Controller installed in the cluster
- Docker images built into a runtime available to the cluster

Enable the Minikube ingress add-on if using Minikube:

```powershell
minikube addons enable ingress
```

Build the images from the repository root:

```powershell
docker build -f plant-milk-store-backend-full/backend/Dockerfile -t oatly-backend:local .
docker build -f frontend/Dockerfile --build-arg VITE_API_BASE_URL=/api -t oatly-frontend:local .
docker build -f admin/Dockerfile --build-arg VITE_API_BASE_URL=/api -t oatly-admin:local .
```

For Minikube, load the images into its container runtime:

```powershell
minikube image load oatly-backend:local
minikube image load oatly-frontend:local
minikube image load oatly-admin:local
```

Create the namespace and Kubernetes secret before applying the manifests. The generated MongoDB password uses URL-safe characters for the connection URI:

```powershell
kubectl create namespace oatly --dry-run=client -o yaml | kubectl apply -f -
$mongoUser = "oatly"
$mongoPassword = node -e "process.stdout.write(require('crypto').randomBytes(24).toString('hex'))"
$jwtSecret = node -e "process.stdout.write(require('crypto').randomBytes(48).toString('base64url'))"
$mongoUri = "mongodb://${mongoUser}:${mongoPassword}@mongodb:27017/?authSource=admin"
kubectl create secret generic oatly-secrets --namespace oatly `
  --from-literal=MONGO_ROOT_USERNAME=$mongoUser `
  --from-literal=MONGO_ROOT_PASSWORD=$mongoPassword `
  --from-literal=MONGODB_URI=$mongoUri `
  --from-literal=JWT_SECRET=$jwtSecret
kubectl apply -k deploy/kubernetes
kubectl get pods,services,ingress,pvc --namespace oatly
```

Configure local DNS for the ingress hostnames `oatly.local` and `admin.oatly.local` to resolve to the cluster ingress IP. For Minikube, use `minikube ip`; for other clusters, use the ingress controller's address. On Windows, add the host entries to `C:\Windows\System32\drivers\etc\hosts`. Then open:
- Storefront: <http://oatly.local>
- Admin panel: <http://admin.oatly.local>

Set optional email, Cloudinary, Razorpay, and Firebase values as additional keys in the `oatly-secrets` Secret when those integrations are configured. For a private container registry, configure an image-pull Secret in the Kubernetes workloads before deploying.

## Jenkins pipeline

The root `Jenkinsfile` checks backend syntax and Kubernetes manifests, installs locked frontend/admin dependencies, runs both production builds, and builds all three Docker images. Image publishing and Kubernetes deployment are opt-in build parameters:

1. Configure a Jenkins agent with Git, Node.js/npm, Docker, and `kubectl` on its `PATH`. The Jenkins service account must be able to access the Docker engine.
2. Create a Jenkins **Username with password** credential with ID `oatly-dockerhub` for Docker Hub.
3. For cluster deploys, create a Jenkins **Secret file** credential with ID `oatly-kubeconfig`. Prepare the cluster, namespace, `oatly-secrets`, ingress controller, and image-pull access as described above.
4. Create a Pipeline or Multibranch Pipeline job for this repository and run it. `PUSH_IMAGES` and `DEPLOY_TO_K8S` default to false. Set `IMAGE_NAMESPACE` to the Docker Hub username/organization to publish. Kubernetes deployment requires image publishing and runs only from the `main` branch. Make the three Docker Hub repositories public, or configure a Kubernetes image-pull Secret for private repositories before deploying.

Build images locally and inspect service logs with:

```powershell
docker compose logs -f backend
docker compose logs -f frontend admin
```
