# Oatly High-Level Design

## 1. System overview

Oatly is a plant-based dairy e-commerce system with a customer storefront, an administration interface, a Node.js/Express API, MongoDB persistence, and optional external integrations. The deployment manifests currently describe a local development topology; they are not a production-ready public deployment.

## 2. Context and request flow

```mermaid
flowchart LR
    Customer[Customer browser]
    Staff[Admin and delivery staff browsers]
    Edge[Ingress or TLS reverse proxy]
    Store[Storefront SPA and NGINX]
    Admin[Admin SPA and NGINX]
    API[Express API and Socket.IO]
    DB[(MongoDB)]
    Pay[Razorpay payment gateway]
    Media[Cloudinary media storage]
    Mail[SMTP email provider]
    Firebase[Firebase Admin services]

    Customer -->|HTTPS| Edge
    Staff -->|HTTPS| Edge
    Edge -->|Storefront host| Store
    Edge -->|Admin host| Admin
    Store -->|Static SPA| Customer
    Admin -->|Static SPA| Staff
    Store -->|/api and /socket.io| API
    Admin -->|/api and /socket.io| API
    API <-->|Mongoose data access| DB
    API -. optional payment .-> Pay
    API -. optional image uploads .-> Media
    API -. optional email .-> Mail
    API -. optional identity .-> Firebase
```

The browser clients use same-origin `/api` and `/socket.io` paths in container deployments. Their NGINX configuration serves the SPA, forwards API calls to the backend, and upgrades Socket.IO connections. In direct Vite development, the clients default to `http://localhost:8000/api`.

## 3. Application components

| Component | Responsibility | Current implementation |
|---|---|---|
| Storefront | Product browsing, cart, checkout, customer account, orders | React + Vite; static build served by NGINX |
| Admin | Catalog, order, inventory, delivery, and operational management | React + Vite; separate static build served by NGINX |
| API | Authentication, authorization, catalog, cart, checkout, orders, payments, delivery, reviews, inventory, notifications, subscriptions | Express on Node.js; API routes under `/api/*` |
| Realtime | Authenticated user rooms and order tracking events | Socket.IO hosted by the API process |
| Persistence | Users, products, addresses, orders, inventory and related application records | MongoDB accessed through Mongoose |
| Optional integrations | Payment, email, image storage, and Firebase-backed services | Razorpay, SMTP/Nodemailer, Cloudinary, Firebase Admin; require separately managed credentials |

The active API is in `plant-milk-store-backend-full/backend`. The top-level `backend` directory is legacy and is not used by the supplied Docker or Kubernetes deployment configuration.

## 4. Main application flows

1. **Browse and purchase:** the storefront requests catalog data, maintains customer cart/address state, and submits checkout/order requests to the API. The API validates the operation and persists order state in MongoDB.
2. **Payment:** the API integrates with Razorpay when valid payment configuration is present. Payment endpoints return an explicit service-unavailable response when the optional payment credentials are absent.
3. **Operations and delivery:** authorized staff use the admin client and role-protected API routes to manage products, inventory, orders, and delivery workflows.
4. **Realtime updates:** Socket.IO uses the API process and joins authenticated user/order rooms for order-related updates.
5. **Media and communication:** configured Cloudinary and SMTP integrations handle external media/email operations; these are not required for the local stack to start.

## 5. Deployment topology in this repository

```mermaid
flowchart TB
    subgraph Local["Docker Compose: local development"]
        Browser[Browsers]
        Web[Storefront NGINX container]
        AdminWeb[Admin NGINX container]
        Backend[Backend container]
        Mongo[(MongoDB container)]
        Browser --> Web
        Browser --> AdminWeb
        Web -->|/api and /socket.io| Backend
        AdminWeb -->|/api and /socket.io| Backend
        Backend --> Mongo
    end

    subgraph K8s["Kubernetes base manifests: local development"]
        Ingress[NGINX Ingress]
        FrontSvc[Frontend Service and Deployment]
        AdminSvc[Admin Service and Deployment]
        ApiSvc[Backend Service and Deployment]
        MongoSS[MongoDB StatefulSet and PVC]
        Ingress --> FrontSvc
        Ingress --> AdminSvc
        FrontSvc --> ApiSvc
        AdminSvc --> ApiSvc
        ApiSvc --> MongoSS
    end
```

Compose exposes the applications and MongoDB on loopback-only host ports and persists MongoDB in a named volume. The Kubernetes base uses Services and Deployments for the web/API processes and a StatefulSet with a PVC for MongoDB. Its current ConfigMap, `.local` hostnames, HTTP ingress, and single MongoDB replica mark it as a development setup.

## 6. CI/CD

The root `Jenkinsfile` checks selected API JavaScript syntax, renders Kubernetes manifests, performs locked frontend/admin installs and production builds, then builds all three Docker images. Image publishing and Kubernetes deployment are opt-in parameters. Publishing requires the `oatly-dockerhub` Jenkins credential; deployment additionally requires `oatly-kubeconfig`, a prepared cluster, and the `main` branch.

The expected production flow is:

```mermaid
flowchart LR
    SCM[Source control] --> Jenkins[Jenkins validation and image build]
    Jenkins -->|opt-in| Registry[Container registry]
    Registry -->|reviewed production release| Cluster[Production Kubernetes]
    Cluster --> Web[Storefront and admin]
    Cluster --> API[Backend API]
    API --> DB[(Managed MongoDB)]
```

## 7. Production constraints and evolution

- The supplied Kubernetes base is not production-ready: it sets development configuration, uses HTTP and `.local` domains, and runs a single MongoDB replica. Production needs a reviewed overlay, TLS, real hostnames, managed secrets, and a tested database backup/restore strategy.
- There is no Redis service in the repository. The current API is one process with in-process rate-limit state and Socket.IO rooms. Before running multiple API replicas, design shared rate-limit state, Socket.IO adapter/sticky-session behavior, and health-aware load balancing.
- The backend container's temporary upload directory is ephemeral. Configure durable external media storage before relying on uploads in a production rollout.
- Optional external integrations must be configured and tested in each intended environment; they should not block unrelated application startup when absent.
- Credentials found in Git history must be rotated/revoked. Removing secret files from the current tree is not a substitute for history remediation.
