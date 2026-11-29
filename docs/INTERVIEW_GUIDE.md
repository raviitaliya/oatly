# Oatly: Development and Deployment Interview Guide

Use this as a factual project walkthrough. It describes what is implemented today and separates that from production improvements that are still needed. Do not present the local Kubernetes setup as a live production deployment.

## 1. Short project introduction

> Oatly is a plant-based dairy e-commerce application. It has a React storefront, a separate admin portal, a Node.js/Express API, MongoDB persistence, and Socket.IO for realtime order updates. I containerized the applications with Docker and Docker Compose, added a Jenkins pipeline for validation and image builds, and prepared Kubernetes manifests for local development. The Kubernetes configuration is not production-ready yet; I can explain the gaps and the steps I would take before a public rollout.

## 2. System architecture

```mermaid
flowchart LR
    Customer[Customer browser]
    Staff[Admin / delivery browser]
    Store[React storefront<br/>NGINX static server]
    Admin[React admin portal<br/>NGINX static server]
    API[Express API<br/>Socket.IO]
    Mongo[(MongoDB)]
    Razorpay[Razorpay]
    Cloudinary[Cloudinary]
    SMTP[Email provider]
    Firebase[Firebase Admin]

    Customer --> Store
    Staff --> Admin
    Store -->|/api and /socket.io| API
    Admin -->|/api and /socket.io| API
    API <-->|Mongoose| Mongo
    API -. optional .-> Razorpay
    API -. optional .-> Cloudinary
    API -. optional .-> SMTP
    API -. optional .-> Firebase
```

### Main components

| Component | Role | Implementation |
|---|---|---|
| Storefront | Product discovery, cart, checkout, customer account and orders | React + Vite, built to static files and served by NGINX |
| Admin portal | Product, order, inventory and delivery operations | Separate React + Vite app, also served by NGINX |
| Backend API | Authentication and commerce workflows | Express on Node.js; route groups under `/api/*` |
| Realtime updates | Order and notification events | Socket.IO hosted by the API process |
| Database | Application persistence | MongoDB accessed through Mongoose |
| Integrations | Payment, email, media and Firebase services | Optional; configured outside source control |

The active API is [`plant-milk-store-backend-full/backend`](../plant-milk-store-backend-full/backend). The top-level `backend` directory is legacy and is not used by the current Docker or Kubernetes manifests.

### Request flow example: order placement

1. The browser loads the storefront from NGINX and calls the API through the same-origin `/api` path.
2. Express applies CORS, security headers, rate limiting, body parsing and authentication/authorization middleware.
3. Checkout logic validates the request and current business rules, then reads or writes order and related records through Mongoose.
4. Payment operations call Razorpay when its credentials are configured. Missing optional payment credentials produce an explicit unavailable response rather than preventing the API from starting.
5. The API can send realtime order/notification events through Socket.IO to connected clients.

## 3. Development workflow

### Source locations

- Storefront: [`frontend/`](../frontend)
- Admin: [`admin/`](../admin)
- Active API: [`plant-milk-store-backend-full/backend/`](../plant-milk-store-backend-full/backend)
- Compose configuration: [`docker-compose.yml`](../docker-compose.yml)
- Single-file Windows launcher: [`run-oatly.bat`](../run-oatly.bat)

For rapid development, run Vite and the API in development mode so frontend edits hot-reload and backend edits can be restarted by the development process. The Docker launcher builds container images; it is not a hot-reload server. Save edits before launching it. The normal command uses Docker's build cache; `run-oatly.bat rebuild` forces a clean build and can take several minutes.

```powershell
# From the repository root
.\run-oatly.bat
.\run-oatly.bat status
.\run-oatly.bat stop
```

Local URLs:

- Storefront: <http://localhost:5173>
- Admin: <http://localhost:5174>
- API health: <http://localhost:8000/health>

The root `.env` is ignored by Git. It configures local runtime settings and integration credentials. Compose injects only explicitly declared variables into the backend container. For Docker-to-Docker MongoDB, the URI uses the Compose service hostname (for example `mongo:27017`). To reach MongoDB running on the Windows host, the container must use `host.docker.internal`; `localhost` inside a container means that container itself.

MongoDB data in the bundled Compose service is persisted in the `mongo-data` named volume. Stopping containers with `docker compose down` preserves the volume. Removing volumes is destructive and should only be done when intentionally discarding database data.

## 4. Docker design

The Dockerfiles use separate build/runtime concerns:

- **Backend:** Node 22 Alpine, installs production dependencies, runs as a non-root user and exposes the API health check.
- **Storefront and admin:** Node build stages run locked npm installs and Vite production builds; small NGINX runtime stages serve the generated static assets.
- **NGINX:** serves the SPA routes and proxies `/api` and `/socket.io` to the backend. Socket.IO proxying supports websocket upgrades.
- **Compose:** runs the backend, both web applications and MongoDB. Service health checks and `depends_on` establish startup order. The MongoDB volume preserves its data.

This keeps Node build tooling out of the web runtime images and makes the same application image portable between environments. The local launcher builds local images only; it does not publish or deploy them.

## 5. CI/CD and deployment workflow

The repository [`Jenkinsfile`](../Jenkinsfile) defines this workflow:

1. Check out the configured SCM revision.
2. Run selected backend syntax checks and render the Kubernetes manifests.
3. Install locked dependencies and run production builds for storefront and admin.
4. Build version-tagged Docker images.
5. Optionally publish images when `PUSH_IMAGES` is enabled and Docker registry credentials are configured.
6. Optionally deploy when `DEPLOY_TO_K8S` is enabled, image publishing is enabled, the branch is `main`, and a kubeconfig credential is supplied.

Secrets belong in Jenkins credentials or an approved secret manager, not in the repository or image. Image publication and Kubernetes deployment are opt-in parameters.

**Current implementation status:** the Jenkinsfile exists, and a local inline validation job has passed. That local job was not an SCM-backed execution of this Jenkinsfile. The repository-backed Jenkins pipeline and its publishing/deployment stages still need to be configured and validated before claiming an automated production release.

The intended release flow is:

```mermaid
flowchart LR
    SCM[Reviewed commit] --> CI[Jenkins validation and build]
    CI --> Registry[Versioned container images]
    Registry --> Deploy[Reviewed deployment / rollout]
    Deploy --> Web[Storefront and admin]
    Deploy --> API[Backend API]
    API --> DB[(Managed MongoDB)]
```

## 6. Kubernetes status

The manifests in [`deploy/kubernetes/`](../deploy/kubernetes) describe a development deployment: namespace, ConfigMap, backend/frontend/admin Services and workloads, a MongoDB StatefulSet with a PVC, and HTTP ingress.

They are **not a production deployment as-is**:

- `NODE_ENV` is development and the ingress uses `.local` hosts without TLS.
- MongoDB is a single in-cluster replica; it has no demonstrated production backup/restore or high-availability setup.
- Production secret management, a real domain/certificate and a production overlay are not prepared.
- The Jenkins deployment stage currently applies the base manifests, so it must be changed to target a reviewed production overlay before production use.

No Kubernetes resources should be applied to a production cluster from these base manifests. Verify the kube context and review a diff before any approved deployment.

## 7. Production design: what I would do next

If asked how to take this project to production, explain this sequence:

1. **Credential remediation:** revoke/rotate credentials exposed in Git history or chat. Move replacement values to a secret manager and Jenkins credentials; keep `.env` local and ignored.
2. **Environment separation:** create explicit development/staging/production configuration. Do not reuse the development `.env`, test payment credentials, localhost origins or `.local` domains in production.
3. **Images and releases:** build once from a reviewed commit, tag images immutably (preferably also record image digests), scan them, and promote the same artifacts between environments.
4. **Network and TLS:** configure real DNS, TLS ingress, HTTPS-only cookies, correct CORS origins, restrictive ingress/network rules and trusted-proxy settings.
5. **Database:** use managed MongoDB or a designed replica set with authentication, TLS, backups and a tested restore procedure. Apply schema/index changes through controlled deployment steps.
6. **Availability and scaling:** add readiness/liveness behavior and resource limits, then scale only after API state is externalized. Rate limiting currently uses process memory, and Socket.IO is hosted in the API process; multiple replicas require shared rate-limit storage and a Socket.IO adapter/sticky-session strategy.
7. **Operations:** add centralized logs, metrics, tracing, alerts, dashboards, deployment rollback procedures and an incident runbook.
8. **Media and dependencies:** keep uploads on durable external storage (the container's temporary upload directory is ephemeral) and resolve dependency audit findings before release.

There is no Redis service in the repository today. I would not claim Redis-backed sessions, rate limits or Socket.IO fanout exist.

## 8. Honest project status and discussion points

- The local Compose stack has been built and validated; API health and web pages have returned HTTP 200.
- A Minikube cluster and local images were prepared in an earlier validation, but application manifests were intentionally not applied.
- The project has deployment foundations, not a fully hardened public production deployment.
- Recent clean npm installs reported dependency audit findings, including critical advisories. Review the current lockfiles with `npm audit` and remediate before a production release; do not claim the dependencies are vulnerability-free.
- Firebase initialization requires an actual service-account credential file or JSON supplied securely. A path variable alone is not a credential.
- Never show real `.env` contents, private keys, passwords, tokens or registry credentials in an interview, screenshot or repository.

## 9. Sample interview answers

### “Walk me through the architecture.”

> The system has two React clients: a customer storefront and an admin portal. NGINX serves each static build and proxies API and Socket.IO traffic to an Express backend. The backend owns authentication and commerce workflows and persists data in MongoDB through Mongoose. Payment, email and media integrations are optional external services. For local development I use Docker Compose; Kubernetes manifests represent a development deployment, not a production-ready cluster.

### “How do code changes reach the running site?”

> In local Compose, the source must be saved and the image rebuilt. The single-file runner does a cached Docker build by default, and has a clean rebuild option. The frontend is a static Vite build inside the image, so restarting an old container without rebuilding cannot update its assets. In production, I would build and scan versioned images in CI, publish them to a registry, then roll out the new image and verify health/rollout status. I would not copy source code onto a running production container.

### “How do you protect secrets?”

> Local secrets live in an ignored `.env`, and the Docker build context excludes environment and Firebase credential files. CI credentials belong in Jenkins credentials; production values belong in a managed secret store. Credentials that were exposed must be rotated, and removing them from the current tree does not erase Git history.

### “What would you improve before scaling?”

> First I would address dependency audit findings, secure deployment configuration and database recovery. Before multiple API replicas, I would move in-memory rate limiting to shared storage and configure Socket.IO fanout through an adapter, then add observability and test horizontal scaling under realistic load.

### “Is it production-ready?”

> Not yet. The code has Docker and Kubernetes deployment foundations, but the Kubernetes base uses development settings, HTTP `.local` domains and a single MongoDB instance. A production rollout needs credential rotation, TLS, a production overlay, managed database recovery, secret management, dependency remediation and an SCM-backed release pipeline. I would state those limitations rather than claim a production deployment that has not happened.
