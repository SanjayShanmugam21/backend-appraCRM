# Appra CRM Backend — API Documentation (React Integration Guide)

**Base URL (local):** `http://localhost:5000`
**API Prefix:** `/api`
**CORS Allowed Origin:** configured via `CLIENT_URL` in `backend/.env` (default: `http://localhost:5173`).

---

## Standard Response Format

**Success**
```json
{
  "success": true,
  "message": "Lead created successfully",
  "data": {}
}
```

**Error**
```json
{
  "success": false,
  "message": "Validation failed",
  "errors": [
    { "field": "contactName", "message": "Contact name is required" }
  ]
}
```

## Authentication Header

All CRM endpoints (except `/api/health`, `/api/auth/login`, `/api/auth/forgot-password`, `/api/auth/verify-otp`, and `/api/auth/reset-password`) require:

```http
Authorization: Bearer <jwt_token>
```

---

## Quick Start Commands

```powershell
cd d:\Appra_Technologies\appraCRM\backend
npm install
npm run seed   # Seeds initial Admin, Meena, and Rahul (idempotent)
npm run dev    # Starts server with nodemon on http://localhost:5000
npm start      # Production-style start
```

> **Transactions Note:** `runInTransaction()` automatically uses real MongoDB ACID transactions on Atlas / replica sets and falls back cleanly on standalone local MongoDB.

---

## Endpoints Reference

### 1. Health

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/api/health` | Public | Server & MongoDB connection status (`200` connected, `503` disconnected) |

---

### 2. Authentication (`/api/auth`)

| Method | Endpoint | Auth | Body | Notes |
|---|---|---|---|---|
| `POST` | `/api/auth/login` | Public (Rate-limited) | `{ email, password }` | Returns `{ token, expiresIn, admin }`. Never exposes `passwordHash`. |
| `GET` | `/api/auth/me` | Bearer | — | Returns `{ admin }` |
| `POST` | `/api/auth/forgot-password` | Public (Rate-limited) | `{ email }` | Emails a 4-digit OTP via Nodemailer. Same response whether email exists or not. |
| `POST` | `/api/auth/verify-otp` | Public (Rate-limited) | `{ email, otp }` | Optional pre-check for a multi-step React UI. Locks after 5 wrong tries. |
| `POST` | `/api/auth/reset-password` | Public (Rate-limited) | `{ email, otp, newPassword }` | Re-verifies OTP, updates password hash, clears OTP (single-use). Min 8-char password. |

*Public admin registration does **not** exist.*

---

### 3. Team Members (`/api/team-members`)

*Team members (e.g., Meena, Rahul) are assignees only — they do not log in.*

| Method | Endpoint | Query / Body | Notes |
|---|---|---|---|
| `GET` | `/api/team-members` | `?activeOnly=true`, `?isActive=true\|false`, `?search=` | Returns `{ teamMembers }` with `assignedLeadsCount` |
| `POST` | `/api/team-members` | `{ name, email?, phone? }` | `201 Created`. Blank `email` normalized to `undefined`. |
| `GET` | `/api/team-members/:id` | — | Returns `{ teamMember }` with `assignedLeadsCount` |
| `PATCH` | `/api/team-members/:id` | `{ name?, email? \| null, phone? }` | Pass `email: null` to clear email |
| `PATCH` | `/api/team-members/:id/status` | `{ isActive: boolean }` | Returns `409` if deactivating while non-archived leads are assigned |

---

### 4. Leads (`/api/leads`)

| Method | Endpoint | Query / Body | Notes |
|---|---|---|---|
| `GET` | `/api/leads` | `?search=`, `?stage=`, `?owner=`, `?source=`, `?sortBy=`, `?sortOrder=asc\|desc`, `?page=1`, `?limit=10` | Excludes archived leads. Returns `{ leads, pagination }`. Allowed `sortBy`: `createdAt`, `updatedAt`, `contactName`, `company`, `expectedValue`, `nextFollowUp`, `stage`. |
| `POST` | `/api/leads` | `{ contactName, phone, owner, company?, email?, source?, expectedValue?, requirement?, nextFollowUp? }` | `201 Created`. Defaults `stage: "NEW"`. Logs `LEAD_CREATED`. |
| `GET` | `/api/leads/:id` | — | Returns `{ lead }` with populated `owner` and `createdBy` |
| `PATCH` | `/api/leads/:id` | Any subset of editable lead fields | Validates active owner. Logs `OWNER_CHANGED` and/or `LEAD_UPDATED`. Blocks archived leads (`409`). |
| `PATCH` | `/api/leads/:id/stage` | `{ stage }` | Valid stages: `NEW`, `CONTACTED`, `INTERESTED`, `PROPOSAL_SENT`, `WON`, `LOST`. Logs `STAGE_CHANGED`. |
| `PATCH` | `/api/leads/:id/archive` | — | Soft-archives (`isArchived: true`). Logs `LEAD_ARCHIVED`. |

---

### 5. Notes & Activities (`/api/leads/:id/...`)

| Method | Endpoint | Query / Body | Notes |
|---|---|---|---|
| `GET` | `/api/leads/:id/notes` | — | Newest-first list of all notes (populates Admin `name`, `email`) |
| `POST` | `/api/leads/:id/notes` | `{ note }` | `201 Created`. Never overwrites old notes. Logs `NOTE_ADDED`. |
| `GET` | `/api/leads/:id/activities` | `?activityType=` | Newest-first immutable audit timeline |

*Activity types:* `LEAD_CREATED`, `LEAD_UPDATED`, `OWNER_CHANGED`, `STAGE_CHANGED`, `LEAD_ARCHIVED`, `NOTE_ADDED`, `FOLLOW_UP_CREATED`, `FOLLOW_UP_UPDATED`, `FOLLOW_UP_COMPLETED`, `FOLLOW_UP_CANCELLED`.

---

### 6. Follow-ups (`/api/follow-ups`)

| Method | Endpoint | Query / Body | Notes |
|---|---|---|---|
| `GET` | `/api/follow-ups` | `?bucket=overdue\|today\|upcoming`, `?status=SCHEDULED\|COMPLETED\|CANCELLED`, `?lead=<id>`, `?includeArchived=true` | Excludes archived leads by default. Adds computed `bucket` field. |
| `POST` | `/api/follow-ups` | `{ lead, scheduledAt, description }` | `201 Created`. Syncs `Lead.nextFollowUp`. Logs `FOLLOW_UP_CREATED`. |
| `PATCH` | `/api/follow-ups/:id` | `{ scheduledAt?, description?, status?: "CANCELLED" }` | Updates or cancels a `SCHEDULED` follow-up (`409` if already completed/cancelled). Syncs `Lead.nextFollowUp`. |
| `PATCH` | `/api/follow-ups/:id/complete` | — | Sets `status: "COMPLETED"`, `completedAt`. Syncs `Lead.nextFollowUp`. Logs `FOLLOW_UP_COMPLETED`. |

---

### 7. Pipeline (`/api/pipeline`)

| Method | Endpoint | Notes |
|---|---|---|
| `GET` | `/api/pipeline` | Returns `{ stages, summary }`. Always includes all 6 stages in order with `count`, `totalExpectedValue`, and `leads[]` (populated `owner`). Excludes archived leads. |

---

### 8. Dashboard (`/api/dashboard`)

| Method | Endpoint | Notes |
|---|---|---|
| `GET` | `/api/dashboard` | Returns `{ summary, leadSourceBreakdown, pipelineStageBreakdown, definitions }`. Dynamically aggregated from MongoDB; excludes archived leads and follow-ups on archived leads. |

- **`totalExpectedPipelineValue`**: sum of `expectedValue` across non-archived **open** leads (`NEW`, `CONTACTED`, `INTERESTED`, `PROPOSAL_SENT`).
- **`totalWonDealValue`**: sum of `expectedValue` across non-archived `WON` leads.

---

## React Integration Starter (`src/lib/api.js`)

```js
const BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

export async function apiRequest(path, { method = "GET", body, token } = {}) {
  const authToken = token ?? localStorage.getItem("crm_token");

  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
    },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });

  const data = await res.json();

  if (!res.ok) {
    if (res.status === 401 && path !== "/auth/login") {
      localStorage.removeItem("crm_token");
      window.location.href = "/login";
    }
    const err = new Error(data.message || "Request failed");
    err.status = res.status;
    err.errors = data.errors || [];
    throw err;
  }

  return data;
}

// Example usage:
// const loginRes = await apiRequest("/auth/login", { method: "POST", body: { email, password } });
// localStorage.setItem("crm_token", loginRes.data.token);
// const { data } = await apiRequest("/dashboard");
```

---

## Postman Collection

Import [Appra_CRM_API.postman_collection.json](./postman/Appra_CRM_API.postman_collection.json) into Postman, set `adminPassword` in **Variables**, and run requests in order (`Login` → `List Team Members` → `Create Lead` → `Notes/Follow-ups` → `Pipeline/Dashboard`). Collection variables auto-save `token`, `teamMemberId`, `leadId`, and `followUpId`.
