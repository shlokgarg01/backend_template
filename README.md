# Backend API Template

Node.js + Express API with MongoDB, email+OTP auth, JWT access + refresh tokens, and soft delete. Use this as a base and customize user roles and the User model for your product.

---

## Setup

1. Copy env and set your values:
   ```bash
   cp .env.example .env
   ```
2. Set `MONGODB_URI` (e.g. local MongoDB or Atlas).
3. Set `JWT_SECRET` (required for tokens).
4. (Optional) Configure SMTP in `.env` for OTP emails; otherwise OTP is logged to console in non-production.

---

## Run

| Command | Description |
|--------|-------------|
| `npm run dev` | Development with file watch (nodemon). |
| `npm start` | Start server. |
| `npm run deploy` | First-time deploy: `npm i` then `pm2 start` (use on production server). |
| `npm run redeploy` | Redeploy: `npm i` then `pm2 restart --update-env`. |

Server runs on `PORT` (default 4000).

**Health check:** `GET /ping` → `{ "status": "ok", "timestamp": "..." }`.

---

## Stack

- **Runtime:** Node.js (ES modules)
- **Framework:** Express
- **Database:** MongoDB (Mongoose)
- **Auth:** Email + OTP (no password), JWT access token + refresh token
- **Other:** express-validator, express-rate-limit, morgan, nodemailer, mongoose-delete (soft delete)

---

## Models

All models use **soft delete** (mongoose-delete). Deleted documents have `deleted: true` and `deletedAt`; default queries exclude them. Use `findWithDeleted` / `findOneWithDeleted` when you need to include deleted records.

### User

| Field | Type | Description |
|-------|------|-------------|
| email | String | Required, unique, lowercase. |
| role | String | Required, enum (see **Customization** below). |
| profileComplete | Boolean | Default `false`. |
| timestamps | | `createdAt`, `updatedAt`. |

**Usage:** Created on OTP verify (signup). Used for login, `/me`, and as `ref` in RefreshToken.  
**Customization:** Change roles and add/remove fields in `src/models/User.model.js` and `src/utils/constants.js` (see **Customization** section).

### RefreshToken

| Field | Type | Description |
|-------|------|-------------|
| user | ObjectId | Ref to User. |
| token | String | Hashed value only (never store plain). |
| expiresAt | Date | Required. |
| deviceId | String | Optional. |
| timestamps | | `createdAt`, `updatedAt`. |

**Usage:** Issued on login/signup and on `/auth/refresh`. Validated for refresh; revoked on logout or when rotated. All deletions are soft delete.

### Otp

| Field | Type | Description |
|-------|------|-------------|
| email | String | Required, lowercase. |
| otpHash | String | Hashed OTP only. |
| purpose | String | `signup` \| `login`. |
| role | String | Optional; set for signup, used when creating User on verify. |
| expiresAt | Date | Required. |
| used | Boolean | Default `false`; set after successful verify. |
| timestamps | | `createdAt`, `updatedAt`. |

**Usage:** Created on send-otp (signup or login). Verified and marked used on verify-otp. Old OTPs for same email+purpose are soft-deleted before creating a new one.

---

## API Routes

Base path for auth: **`/api/auth`**.

| Method | Path | Auth | Body / Headers | Description |
|--------|------|------|----------------|-------------|
| GET | `/ping` | — | — | Health check. |
| POST | `/api/auth/send-otp` | — | `{ email, role? }` | Send OTP. **Signup:** include `role`. **Login:** omit `role`. Rate limited (e.g. 10/15 min). |
| POST | `/api/auth/verify-otp` | — | `{ email, otp }` | Verify OTP. Signup: create user with role from OTP. Login: load user. Returns `user`, `accessToken`, `refreshToken`, `expiresIn`. |
| POST | `/api/auth/refresh` | — | `{ refreshToken }` or `Authorization: Bearer <refreshToken>` | Issue new access + refresh token (rotation). |
| POST | `/api/auth/logout` | — | `{ refreshToken }` or `Authorization: Bearer <refreshToken>` | Revoke refresh token. |
| GET | `/api/auth/me` | Bearer access | `Authorization: Bearer <accessToken>` | Current user (`id`, `email`, `role`, `profileComplete`). |

Protected routes use **`Authorization: Bearer <accessToken>`**. On 401, client should try refresh then retry or redirect to login.

---

## Customization

- **User roles:** Edit `src/utils/constants.js` — update `USER_ROLES` and `USER_ROLE_VALUES`. Then update the **User** model enum and any validation (e.g. in `src/routes/auth.routes.js`) that references `USER_ROLE_VALUES`.
- **User model:** Add or remove fields in `src/models/User.model.js`. If you add fields required at signup, update the signup/verify flow and any DTOs or validation accordingly.
- **OTP purpose:** OTP purposes are `signup` and `login` in `src/utils/constants.js` (`OTP_PURPOSE`). Change only if you introduce new flows (e.g. password reset).

---

## Environment

See `.env.example`. Main variables: `PORT`, `MONGODB_URI`, `JWT_SECRET`, `JWT_ACCESS_EXPIRY`, `JWT_REFRESH_EXPIRY`, `OTP_EXPIRY_MINUTES`, `OTP_LENGTH`, and optional SMTP vars for nodemailer.
