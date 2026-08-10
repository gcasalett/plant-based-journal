# GitGrown — Deployment & Container Registry Guide

> **"Commit often. Water weekly."**  
> *A local-first plant journal web app designed for web hosting, Synology NAS deployment, and future mobile export.*

---

## Table of Contents
1. [Architecture & Infrastructure Overview](#1-architecture--infrastructure-overview)
2. [Publishing to GitHub Container Registry (GHCR)](#2-publishing-to-github-container-registry-ghcr)
   - [Method 1: Manual Push via Docker CLI](#method-1-manual-push-via-docker-cli)
   - [Method 2: Automated via GitHub Actions](#method-2-automated-via-github-actions)
   - [Managing Package Visibility](#managing-package-visibility)
3. [Deploying on a Synology NAS (DSM)](#3-deploying-on-a-synology-nas-dsm)
   - [Understanding Synology & Container Manager](#understanding-synology--container-manager)
   - [GUI Deployment Steps](#gui-deployment-steps)
   - [SSH / CLI Deployment Steps](#ssh--cli-deployment-steps)
4. [Sample docker-compose.yml Configurations](#4-sample-docker-composeyml-configurations)

---

## 1. Architecture & Infrastructure Overview

GitGrown utilizes a decoupled, local-first stack optimized for zero-config persistence and instant UI updates:

- **Frontend:** Vite + React (TypeScript) with Tailwind CSS.
- **Backend API:** Node.js / Express serving dynamic routes and handling file uploads via Multer.
- **Database:** SQLite with Write-Ahead Logging (`PRAGMA journal_mode = WAL;`) for high local performance and safe file volume mounting.
- **Storage Strategy:** Images are saved as files inside `/data/storage/` and referenced by relative paths in SQLite (never stored as raw BLOBs).
- **Containerization:** Packaged into a lightweight Docker image using multi-stage builds.

---

## 2. Publishing to GitHub Container Registry (GHCR)

Publishing your container to GHCR allows you and others to pull the exact built image without needing to compile code on the host machine.

The image path target format:  
`ghcr.io/<your-github-username>/gitgrown:latest`

### Method 1: Manual Push via Docker CLI

#### Step 1: Generate a GitHub Personal Access Token (PAT)
1. On GitHub, navigate to **Settings > Developer settings > Personal access tokens > Tokens (classic)**.
2. Click **Generate new token (classic)**.
3. Name it (e.g., `gitgrown-cli`) and enable the **`write:packages`** scope (this automatically includes `read:packages`).
4. Copy and save your token securely.

#### Step 2: Authenticate Local Docker
Open your terminal and execute:
```bash
echo "YOUR_PAT_TOKEN" | docker login ghcr.io -u YOUR_GITHUB_USERNAME --password-stdin
```

#### Step 3: Build, Tag, and Push
Ensure you include the OCI label in your `Dockerfile` so GitHub connects the container package to your repository:
```dockerfile
LABEL org.opencontainers.image.source="https://github.com/YOUR_GITHUB_USERNAME/gitgrown"
```

Then run:
```bash
# Build image locally
docker build -t ghcr.io/YOUR_GITHUB_USERNAME/gitgrown:latest .

# Push image to GHCR
docker push ghcr.io/YOUR_GITHUB_USERNAME/gitgrown:latest
```

---

### Method 2: Automated via GitHub Actions

To automatically build and push container updates whenever changes are merged into the `main` branch, create a GitHub Actions workflow file at `.github/workflows/docker-publish.yml`:

```yaml
name: Build and Push GitGrown Container

on:
  push:
    branches: [ "main" ]

jobs:
  build-and-push:
    runs-on: ubuntu-latest
    permissions:
      contents: read
      packages: write

    steps:
      - name: Checkout repository
        uses: actions/checkout@v4

      - name: Log in to GitHub Container Registry
        uses: docker/login-action@v3
        with:
          registry: ghcr.io
          username: ${{ github.actor }}
          password: ${{ secrets.GITHUB_TOKEN }}

      - name: Build and push Docker image
        uses: docker/build-push-action@v5
        with:
          context: .
          file: ./Dockerfile
          push: true
          tags: ghcr.io/${{ github.repository_owner }}/gitgrown:latest
```

---

### Managing Package Visibility

By default, new GHCR packages are **Private**.

* **Making the Package Public (Recommended for easy sharing):**
  1. Go to your GitHub profile -> **Packages** -> select **gitgrown**.
  2. Go to **Package settings** -> scroll to **Danger Zone**.
  3. Click **Change visibility** and set to **Public**.
  4. *Result:* Anyone (including Synology NAS instances) can pull `ghcr.io/YOUR_USERNAME/gitgrown:latest` without needing GitHub credentials.

* **Keeping the Package Private:**
  1. Go to **Package settings** -> **Manage Access**.
  2. Grant the target GitHub user **Read** permissions.
  3. The target user must generate a PAT with `read:packages` scope and log into GHCR on their server.

---

## 3. Deploying on a Synology NAS (DSM)

### Understanding Synology & Container Manager

Synology NAS devices run **DiskStation Manager (DSM)**, a web-based OS. Docker management is handled via **Container Manager** (Synology's GUI for Docker and Docker Compose).

---

### GUI Deployment Steps

#### Step 1: Prepare Storage Directories in File Station
1. Open **File Station** inside the Synology DSM desktop.
2. Navigate to the default `/docker` shared folder.
3. Create a folder named `gitgrown`, and inside it, create a `data` subfolder:  
   `/docker/gitgrown/data`

#### Step 2: Create a Project in Container Manager
1. Open **Container Manager** from the DSM main menu.
2. Click **Project** on the left menu bar, then click **Create**.
3. Fill out the project details:
   - **Project Name:** `gitgrown`
   - **Path:** Select `/docker/gitgrown`
   - **Source:** Choose *Create docker-compose.yml*
4. Paste the compose configuration (see Section 4 below). *Note: Volume paths on Synology typically require the `/volume1/` prefix.*
5. Click **Next** -> **Done**. Container Manager will pull the image from GHCR, create the persistent volume bindings, and launch the application.

---

### SSH / CLI Deployment Steps

If SSH access is enabled on the Synology NAS (Control Panel > Terminal & SNMP):

```bash
# 1. SSH into the NAS
ssh admin_user@<synology-ip>

# 2. Navigate to docker directory
cd /volume1/docker
mkdir -p gitgrown/data
cd gitgrown

# 3. Create docker-compose.yml and start container
nano docker-compose.yml
sudo docker compose up -d
```

---

## 4. Sample docker-compose.yml Configurations

### Option A: Pulling Pre-built Image from GHCR (Synology / Remote Host)

```yaml
version: '3.8'

services:
  gitgrown:
    image: ghcr.io/YOUR_GITHUB_USERNAME/gitgrown:latest
    container_name: gitgrown
    restart: unless-stopped
    ports:
      - "3000:3000"
    environment:
      - NODE_ENV=production
      - PORT=3000
      - DB_PATH=/app/data/gitgrown.sqlite
      - STORAGE_PATH=/app/data/storage
    volumes:
      # Use /volume1/docker/gitgrown/data on Synology
      # or relative ./data on standard Linux hosts
      - /volume1/docker/gitgrown/data:/app/data
```

### Option B: Building from Local Source (Standard Dev Host)

```yaml
version: '3.8'

services:
  gitgrown:
    build:
      context: .
      dockerfile: Dockerfile
    container_name: gitgrown
    restart: unless-stopped
    ports:
      - "3000:3000"
    environment:
      - NODE_ENV=production
      - PORT=3000
      - DB_PATH=/app/data/gitgrown.sqlite
      - STORAGE_PATH=/app/data/storage
    volumes:
      - ./data:/app/data
```

---

*Generated for GitGrown Project Documentation.*