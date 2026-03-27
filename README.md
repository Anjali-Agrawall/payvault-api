# 💳 Secure Payment Simulation API

A Node.js REST API with JWT authentication simulating a secure payment system.

---

## 🚀 Quick Start

### 1. Install dependencies
```bash
npm install
```

### 2. Configure environment
Edit `.env` (already created for you):
```
PORT=3000
JWT_SECRET=my_super_secret_payment_key_2024
JWT_EXPIRES_IN=1h
```

### 3. Start the server
```bash
# Development (auto-restart on changes)
npm run dev

# Production
npm start
```

Server starts at → http://localhost:3000

---

## 📁 Project Structure

```
payment-api/
├── index.js                        ← Entry point
├── .env                            ← Environment variables
├── package.json
└── src/
    ├── controllers/
    │   ├── authController.js       ← Register & Login logic
    │   └── paymentController.js    ← Payment CRUD logic
    ├── middleware/
    │   ├── authMiddleware.js       ← JWT verification
    │   └── errorHandler.js        ← Global error handler
    ├── models/
    │   ├── user.js                 ← In-memory user store
    │   └── payment.js              ← In-memory payment store
    ├── routes/
    │   ├── auth.js                 ← /auth routes
    │   └── payments.js             ← /payments routes (protected)
    └── services/
        └── tokenService.js         ← JWT sign/verify helpers
```

---

## 🔌 API Endpoints

### Public (no token needed)

| Method | URL              | Body                            | Description         |
|--------|------------------|---------------------------------|---------------------|
| POST   | /auth/register   | name, email, password           | Create account      |
| POST   | /auth/login      | email, password                 | Get JWT token       |

### Protected (require: `Authorization: Bearer <token>`)

| Method | URL                    | Body/Query              | Description             |
|--------|------------------------|-------------------------|-------------------------|
| GET    | /payments/me           | —                       | Profile + balance       |
| POST   | /payments              | amount, currency, etc.  | Make a payment          |
| GET    | /payments/history      | ?page=1&limit=10        | Payment history + stats |
| GET    | /payments/:id          | —                       | Single payment by ID    |

---

## 🧪 Test with cURL

### Step 1 — Register
```bash
curl -X POST http://localhost:3000/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Alice","email":"alice@test.com","password":"secret123"}'
```

### Step 2 — Login (copy the token!)
```bash
curl -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"alice@test.com","password":"secret123"}'
```

### Step 3 — Make a Payment
```bash
curl -X POST http://localhost:3000/payments \
  -H "Authorization: Bearer YOUR_TOKEN_HERE" \
  -H "Content-Type: application/json" \
  -d '{"amount":49.99,"currency":"USD","description":"Netflix subscription","recipient":"Netflix Inc."}'
```

### Step 4 — View History
```bash
curl http://localhost:3000/payments/history \
  -H "Authorization: Bearer YOUR_TOKEN_HERE"
```

### Step 5 — View Profile
```bash
curl http://localhost:3000/payments/me \
  -H "Authorization: Bearer YOUR_TOKEN_HERE"
```

---

## 💡 Key Concepts Explained

### JWT Flow
1. User logs in → server signs a JWT with user ID + email
2. Client stores the token (localStorage / memory)
3. Every protected request sends `Authorization: Bearer <token>`
4. Middleware verifies signature → extracts user → attaches to `req.user`

### Password Security
- Passwords are hashed with `bcryptjs` (salt rounds = 10) before storage
- Plain passwords are NEVER stored or logged

### Payment Simulation
- Each payment randomly gets status: `success`, `failed`, or `pending`
- Balance is only deducted on `success`
- Maximum $10,000 per transaction
- Starting balance: $1,000 per user

---

## 🔧 Common Errors

| Status | Error             | Cause                                |
|--------|-------------------|--------------------------------------|
| 400    | Bad Request       | Missing/invalid fields               |
| 401    | Unauthorized      | No token provided                    |
| 402    | Insufficient Funds| Balance too low                      |
| 403    | Forbidden         | Token expired or invalid             |
| 404    | Not Found         | User or payment doesn't exist        |
| 409    | Conflict          | Email already registered             |

---

## 🔄 Upgrade Ideas

- Replace in-memory store with **MongoDB** (mongoose) or **PostgreSQL** (sequelize/prisma)
- Add `POST /auth/refresh` with refresh tokens
- Add **rate limiting** with `express-rate-limit`
- Write tests with **Jest + Supertest**
- Add **Swagger UI** documentation
- Deploy to **Railway** or **Render**
