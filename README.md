# Mini ERP & CRM Operations Portal

A premium, glassmorphic operations portal built to streamline business workflows including user authentication, customer CRM management, product inventories control, and sales challan delivery sheets.

---

## 🏗️ Architecture Overview

The application follows a decoupled client-server architecture:

```
┌────────────────────────────────┐
│      Vite React Client         │
│  (Tailwind CSS, Lucide Icons)  │
└───────────────┬────────────────┘
                │ HTTP / REST APIs
                ▼
┌────────────────────────────────┐
│      Node Express Server       │
│   (TypeScript, JWT Auth)       │
└───────────────┬────────────────┘
                │ Prisma ORM
                ▼
┌────────────────────────────────┐
│      PostgreSQL Database       │
│  (Prisma Schema Migrations)    │
└────────────────────────────────┘
```

### Key Architectural Choices & Trade-offs
1. **JSON Snapshotting for Challan Items**: 
   * **Implementation**: Delivery items are snapshots of products (`productName`, `sku`, `unitPrice`, `quantity`) preserved in a `Json` column on the `Challan` table instead of using a join junction table.
   * **Rationale & Trade-off**: This choice ensures historical transaction integrity. If a product's price or description changes in the future, past delivery sheets remain legally accurate to what was true at the time of sale. This design simplifies row reads (one query returns all item details) but limits cross-challan product reporting (e.g. running complex SQL analytics on which products are most frequently added to drafts). Given the scope, this was a deliberate design choice.
2. **Atomic Concurrency Protection**:
   * **Implementation**: Stock decrement operations during challan confirmations are executed inside a single database transaction (`$transaction`). Live allocations use conditional updates (`updateMany` where `currentStock >= quantity`).
   * **Rationale & Trade-off**: If any item row fails the query condition (insufficient stock), the transaction returns a count of `0`, triggers a custom exception, and rolls back the entire set of changes. This guarantees all-or-nothing transactional safety, preventing negative stock states or partial stock leaks under high concurrent load.
3. **Sequential Challan Locking**:
   * **Implementation**: Sequential challan numbers (e.g. `CH-2026-0001`) are calculated inside transactions using PostgreSQL native `SELECT ... FOR UPDATE` row locks.
   * **Rationale & Trade-off**: Locking the year-specific records prevents concurrent transactions from generating identical sequence numbers, preventing collisions without needing a complex sequence manager service.
4. **Bonus PDF Invoice Exporter**:
   * **Implementation**: Allows downloading fully styled sales invoice PDFs for confirmed challans directly from the browser detail card, streaming the generated file dynamically on the fly using `pdfkit`.
   * **Rationale & Trade-off**: Direct stream pipes response buffers dynamically without caching or saving temporary documents on disk or S3 bucket layers, keeping operations fast, lightweight, and memory-safe.

---

## 🛠️ Local Setup Instructions

### Prerequisites
* **Node.js**: v18 or higher
* **PostgreSQL**: v14 or higher (running locally or in a cloud instance like Neon)

### Step-by-Step Installation

1. **Clone the Repository**:
   ```bash
   git clone <repository-url>
   cd Fundsroom
   ```

2. **Configure Database & Backend**:
   Navigate to the backend directory, install packages, and set up your environment:
   ```bash
   cd backend
   npm install
   ```
   Create a `.env` file from the template:
   ```bash
   cp .env.example .env
   ```
   Open `.env` and set your connection URL:
   ```env
   PORT=5000
   DATABASE_URL="postgresql://postgres:your_password@localhost:5432/mini_erp_crm"
   JWT_SECRET="generate_a_secure_jwt_token_secret_phrase"
   CLIENT_URL="http://localhost:5173"
   ```

3. **Apply Database Migrations & Seed**:
   Verify your PostgreSQL instance is running, then execute Prisma migrations to create tables and seed default role accounts:
   ```bash
   npx prisma migrate dev --name init
   npx prisma db seed
   ```

4. **Configure Frontend**:
   Navigate to the frontend directory, install packages, and set up variables:
   ```bash
   cd ../frontend
   npm install
   ```
   Create a `.env` file from the template:
   ```bash
   cp .env.example .env
   ```
   Confirm it maps to your backend server URL:
   ```env
   VITE_API_URL="http://localhost:5000/api"
   ```

5. **Start Dev Servers**:
   * Start Backend (from `/backend` folder):
     ```bash
     npm run dev
     ```
   * Start Frontend (from `/frontend` folder):
     ```bash
     npm run dev
     ```
   Open your browser at [http://localhost:5173](http://localhost:5173) to enter the portal.

---

## 🔑 Test Login Credentials

Clickable quick-fill credentials are provided at the bottom of the Login Page for convenience:

| Role | Username | Password | Permissions Summary |
| :--- | :--- | :--- | :--- |
| **ADMIN** | `admin@fundsroom.com` | `AdminPass123` | Full access across all modules |
| **SALES** | `sales@fundsroom.com` | `SalesPass123` | Customer notes, Challans read/write, Products read-only |
| **WAREHOUSE** | `warehouse@fundsroom.com` | `WarehousePass123` | Products read/write, Stock adjustments, Challans read-only |
| **ACCOUNTS** | `accounts@fundsroom.com` | `AccountsPass123` | View-only access across CRM, Inventory, and Challans |

---

## 📋 Environment Variables

### Backend (`/backend/.env`)
| Variable | Description | Example Value |
| :--- | :--- | :--- |
| `PORT` | Local port backend server listens on | `5000` |
| `DATABASE_URL` | PostgreSQL connection string | `postgresql://postgres:1234@localhost:5432/mini_erp_crm` |
| `JWT_SECRET` | Secret token to sign user JWT payloads | `supersecretkeyjwt` |
| `CLIENT_URL` | Allowed CORS origin URL | `http://localhost:5173` |

### Frontend (`/frontend/.env`)
| Variable | Description | Example Value |
| :--- | :--- | :--- |
| `VITE_API_URL` | Root backend gateway URL | `http://localhost:5000/api` |

---

## 🌐 Intended Deployment Plan

### Database & Backend (Render + Render Postgres)
1. Provision a free-tier **Render PostgreSQL** instance.
2. Create a Web Service on **Render** linked to your backend directory repository:
   * Build Command: `npm install && npm run build`
   * Start Command: `node dist/server.js`
   * Variables: Mount `DATABASE_URL` (pointing to Render database), `JWT_SECRET`, and `CLIENT_URL` (Vercel URL).

### Frontend Web App (Vercel)
1. Create a project on **Vercel** pointing to the repository's `/frontend` subfolder.
2. Build Settings:
   * Build Command: `npm run build`
   * Output Directory: `dist`
3. Variables: Set `VITE_API_URL` to point to the live Render backend gateway `/api`.

---

## 📐 Architecture Decisions & Assumptions

* **Challan Numbers per Year**: Challan numbers prefix with the current year (e.g. `CH-2026-`). The sequence number increments from the highest existing digit for the current year. If a new calendar year starts, the sequence naturally resets back to `0001` (e.g., `CH-2027-0001`).
* **Note timeline audit trails**: Customer follow-up notes are audited. Notes are locked and immutable once recorded to protect historical trace records.
* **Warehouse movements control**: The warehouse team manages live product details and logs manual stock IN/OUT movements (e.g., receipt of goods or damage scrap), but is excluded from confirming or cancelling customer delivery challans (the sales team handles order sheets).

---

## ⚠️ Known Limitations / Incomplete Parts

* **Docker Containers**: Dockerization of environment services was omitted to optimize development within the 4-hour timeline.
* **PDF Exporter**: Deliveries are viewed live in the browser details grid; physical paper PDF printing and invoice generation components are not built.
* **AWS Deployment**: Cloud deployment is documented for Render/Vercel free-tier setups; deployment to AWS services (ECS/EKS/RDS) was skipped to prioritize local validation and concurrency safety.
