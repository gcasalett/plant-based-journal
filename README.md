# SproutJournal - Local-First Plant Care Tracker

SproutJournal is a local-first web application designed to track plant growth, care routines, and progress logs through multi-photo journal entries. It features a clean, highly scannable, mobile-responsive layout optimized for future compilation into a native mobile app via Capacitor.

---

## 🏗️ Systems Architecture

```mermaid
graph TD
    Client[React SPA - Port 3000] -->|Proxied Requests /api| Express[Express API - Port 5000]
    Client -->|Static Uploads /uploads| Express
    Express -->|Drizzle ORM / LibSQL| DB[(SQLite Database - WAL Mode)]
    Express -->|Multer Engine| Storage[(Local Disk - /data/storage)]
```

### Technical Stack
* **Frontend**: React + TypeScript powered by **Vite** and styled with **Tailwind CSS v4** for clean visual aesthetics and organic, nature-inspired themes.
* **Backend**: **Node.js** + **Express** API layer.
* **ORM & Database**: **Drizzle ORM** communicating with an isolated **SQLite** database using the cross-platform **`@libsql/client`** driver.
* **Storage Pipeline**: **Multer** multi-part file uploads. Images are kept on local disk (saved as relative path strings in the database).
* **High-Performance Persistence**: Write-Ahead Logging (WAL) is programmatically activated on database launch to optimize concurrent reading and writing speeds.
* **Orchestration**: Fully dockerized multi-stage builds via a root `Dockerfile` and a `docker-compose.yml` setup.

---

## 📂 Project Structure

```text
├── apps/
│   ├── api/                   # Express backend API & database layer
│   │   ├── src/
│   │   │   ├── db/
│   │   │   │   ├── migrations/# Generated SQL migration files
│   │   │   │   ├── db.ts      # LibSQL connection & WAL pragma
│   │   │   │   └── schema.ts  # Drizzle schema (Plants, Entries, Images)
│   │   │   └── index.ts       # Express API routes, Multer configuration
│   │   └── package.json
│   └── web/                   # Vite + React frontend client
│       ├── src/
│       │   ├── App.tsx        # Dashboard, timeline, forms, and views
│       │   ├── styles.css     # Tailwind CSS directives & color palettes
│       │   └── types.ts       # Shared TypeScript interfaces
│       ├── package.json
│       └── vite.config.ts     # Vite setup, plugins, and proxy rules
├── data/                      # Persistent SQLite DB and image directory (Git-ignored)
├── Dockerfile                 # Multi-stage production container setup
├── docker-compose.yml         # Container & volumes orchestration
└── package.json               # Root monorepo workspace configurations
```

---

## 🗃️ Database Schema

The database consists of three linked tables with Cascade Deletes active:
1. **`plants`**: Holds the metadata profile for each plant.
   * `id` (INTEGER Primary Key, Auto-increment)
   * `name` (TEXT, Not Null)
   * `species` (TEXT, Optional)
   * `description` (TEXT, Optional)
   * `image_path` (TEXT, Optional profile photo path)
   * `created_at` (DATETIME, default CURRENT_TIMESTAMP)
2. **`journal_entries`**: Stores notes linked to a single plant.
   * `id` (INTEGER Primary Key, Auto-increment)
   * `plant_id` (INTEGER Foreign Key referencing `plants.id` ON DELETE CASCADE)
   * `note` (TEXT, Not Null)
   * `created_at` (DATETIME, default CURRENT_TIMESTAMP)
3. **`entry_images`**: Logs multi-photo associations for journal entries.
   * `id` (INTEGER Primary Key, Auto-increment)
   * `entry_id` (INTEGER Foreign Key referencing `journal_entries.id` ON DELETE CASCADE)
   * `image_path` (TEXT, Not Null relative path)
   * `created_at` (DATETIME, default CURRENT_TIMESTAMP)

> [!TIP]
> **Active Storage Cleanup**: Deleting a plant or a journal entry cascades and automatically unlinks their rows in the database, and the Express API physically deletes the associated image files from local disk storage to prevent data leakage.

---

## ⚡ Quick Start Guide

### Prerequisites
* **Node.js**: `v18` or later. (Node `v20` recommended, fully compatible with local `v24` via our LibSQL WASM wrapper).
* **npm**: `v9` or later.
* **Docker & Docker Compose** (Optional, for containerized run).

---

### Option A: Local Development (Without Docker)

1. **Install Dependencies**:
   Run the unified workspace installer at the root directory:
   ```bash
   npm run install:all
   ```
2. **Generate Database Migrations**:
   Run Drizzle Kit to generate database schemas:
   ```bash
   npm run db:generate --workspace=apps/api
   ```
3. **Start Development Servers**:
   Launch both the Vite dev client and Express API concurrently:
   ```bash
   npm run dev
   ```
4. **Access the App**:
   * Open **`http://localhost:3000`** in your browser to interact with the frontend.
   * The API runs on `http://localhost:5000` (requests are proxied automatically).

---

### Option B: Docker Compose (Production Environment)

1. **Launch Containers**:
   Spin up the application stack inside the Docker host:
   ```bash
   docker compose up --build
   ```
2. **Persistence Mapping**:
   Docker binds the local `./data/` directory to `/data/` inside the container:
   * **Database**: Persisted at `./data/db.sqlite` on the host.
   * **Images**: Saved at `./data/storage/` on the host.
3. **Access the App**:
   Navigate to **`http://localhost:5000`** where the Express API serves both the backend endpoints and the production-compiled static React assets.
