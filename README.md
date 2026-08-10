# Mini ERP + CRM Operations Portal - Phase 1

This repository contains the full-stack codebase for the **Mini ERP + CRM Operations Portal**, built as a case study for wholesale/distribution business workflows. 

Phase 1 focuses on setting up the database layer, creating backend authentication/role-guard middlewares, and implementing the frontend authentication loop.

---

## 🏛️ Architecture Overview

The system is split into three main tiers:
1. **Frontend**: React (Vite) + TypeScript styled with Tailwind CSS v4. Handles user interaction, form validation (`react-hook-form` + `zod`), API requests (`axios`), routing (`react-router-dom`), and state persistence.
2. **Backend**: Express + TypeScript Node.js server. Validates incoming requests using `zod`, processes business logic, signs JWT session keys, and enforces access control via custom role middlewares.
3. **Database**: PostgreSQL database. Object-relational mapping and database migrations are managed using Prisma ORM.

### Folder Structure
```
/backend
  /prisma
    schema.prisma      # DB definitions for all 5 schema models
    seed.ts            # Test user seeding script
  /src
    /middleware
      auth.ts          # requireAuth & requireRole middlewares
    /modules
      /auth            # Express routes and controllers for login
      /customers       # (Placeholder) Customer CRM module
      /products        # (Placeholder) Product Inventory module
      /challans        # (Placeholder) Sales Challans module
    /utils
      errors.ts        # Centrally handled API Error utility classes
    app.ts             # Express core settings
    server.ts          # HTTP Server listener entry point
/frontend
  /src
    /api
      client.ts        # Axios client with JWT injection interceptor
    /components
      ProtectedRoute.tsx # Guards paths against unauthenticated logs
    /context
      AuthContext.tsx  # Auth state hooks and storage triggers
    /pages
      Login.tsx        # Modern glassmorphic log in page
      Dashboard.tsx    # Landing workspace placeholder
    App.tsx            # Main layout and Router configurations
    index.css          # Tailwind CSS v4 base styles
```

---

## 🚀 Local Setup Instructions

### Prerequisites
- Node.js (v18+)
- PostgreSQL instance running locally (default port `5432`)

### 1. Database Setup
Ensure PostgreSQL is active. Create a database named `mini_erp_crm` (or another name of your preference).

### 2. Backend Installation & Run
1. Navigate to the backend folder:
   ```bash
   cd backend
   ```
2. Copy the environment template and configure your connection string and JWT secret:
   ```bash
   cp .env.example .env
   ```
   *Make sure `DATABASE_URL` matches your local database credentials.* For example:
   ```env
   DATABASE_URL="postgresql://postgres:YOUR_PASSWORD@localhost:5432/mini_erp_crm?schema=public"
   ```
3. Install dependencies:
   ```bash
   npm install
   ```
4. Run the Prisma database migrations:
   ```bash
   npx prisma migrate dev --name init
   ```
5. Seed the database with test users:
   ```bash
   npm run prisma:seed
   ```
6. Start the backend server in development mode:
   ```bash
   npm run dev
   ```
   The backend will be running at `http://localhost:5000`.

### 3. Frontend Installation & Run
1. Open a new terminal and navigate to the frontend folder:
   ```bash
   cd frontend
   ```
2. Copy the environment template:
   ```bash
   cp .env.example .env
   ```
3. Install dependencies:
   ```bash
   npm install
   ```
4. Start the development server:
   ```bash
   npm run dev
   ```
   The frontend will be running at `http://localhost:5173`. Open this URL in your browser to view the login portal.

---

## 🔑 Test Login Credentials

The seeding script registers one user account for each organizational department:

| Role | Email Address | Plain-Text Password |
| :--- | :--- | :--- |
| **ADMIN** | `admin@fundsroom.com` | `AdminPass123` |
| **SALES** | `sales@fundsroom.com` | `SalesPass123` |
| **WAREHOUSE** | `warehouse@fundsroom.com` | `WarehousePass123` |
| **ACCOUNTS** | `accounts@fundsroom.com` | `AccountsPass123` |

*Note: For testing convenience, clickable quick-fill buttons for each credential are provided at the bottom of the Login Page.*

---

## 🌐 Deployment Plan (TODO)
- **Backend Service**: Deploy to **Render** integrated with a managed **Render PostgreSQL** database instance.
- **Frontend App**: Build static assets (`npm run build`) and host on **Vercel**.

---

## ⚠️ Known Limitations
- This is **Phase 2 of 5**. 
- Customer CRM module is fully built and operational (includes directory search, filters, pagination, profile additions/updates, and follow-up notes logs).
- Product Inventory, Stock Movements, and Sales Challan modules are not yet built. Database tables exist, but backend endpoints and frontend views are currently placeholders. These will be implemented in subsequent phases.
