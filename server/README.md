# Best-Food API

REST API for the Best-Food ordering app. Built with **Node.js 22, Express 5, MongoDB (Mongoose), JWT**.

## Run it locally

```bash
cd server
npm install
cp .env.example .env        # then fill in MONGO_URI and JWT_SECRET
npm run seed:demo           # menu + demo admin + demo customer + sample orders
npm run dev                 # http://localhost:5000
```

| Script | What it does |
|--------|--------------|
| `npm run dev` | Starts the API and restarts it when files change |
| `npm start` | Starts the API (used in production) |
| `npm run seed` | Adds the menu and the admin account. Never overwrites existing dishes or orders |
| `npm run seed:demo` | Also resets orders and messages to realistic samples and creates a demo customer |
| `npm test` | Runs the test suite (needs a MongoDB on `localhost:27017`, or set `TEST_MONGO_URI`) |

**Demo accounts** (created by `npm run seed:demo`)

| Role | Email | Password |
|------|-------|----------|
| Admin | `admin@bestfood.demo` | `Admin@12345` |
| Customer | `customer@bestfood.demo` | `Customer@12345` |

## API

All responses are JSON. Errors always look like `{ "error": "Readable message", "details": [...] }`.
Protected routes need the header `Authorization: Bearer <token>`.

### Public

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/health` | Health check |
| GET | `/api/config` | Currency, delivery rules, categories, order statuses |
| GET | `/api/dishes` | Menu. Query: `category`, `search`, `featured`, `sort` (`name`, `-name`, `price`, `-price`, `newest`), `limit` |
| GET | `/api/dishes/:id` | One dish |
| POST | `/api/inquiries` | Contact message, catering request or chef application (`type`: `contact`, `catering`, `chef`) |

### Accounts

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/auth/register` | | Create an account, returns `{ token, user }` |
| POST | `/api/auth/login` | | Log in, returns `{ token, user }` |
| GET | `/api/auth/me` | Yes | Current user |
| PATCH | `/api/auth/me` | Yes | Update name, phone, address (used to pre-fill checkout) |

### Orders (customer)

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/orders` | Place an order. Body: `{ items: [{ dish, quantity }], delivery: { name, phone, address, notes } }` |
| GET | `/api/orders/mine` | My orders, newest first |
| GET | `/api/orders/:id` | One of my orders |
| PATCH | `/api/orders/:id/cancel` | Cancel (only while `pending`) |

Order status flow: `pending → preparing → out_for_delivery → delivered`, and `cancelled` from any step before delivery.

### Admin (role `admin`)

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/admin/stats` | Dashboard numbers |
| GET / POST | `/api/admin/dishes` | List all dishes (including hidden) / create a dish |
| PUT / DELETE | `/api/admin/dishes/:id` | Update (partial) / delete a dish |
| GET | `/api/admin/orders` | All orders. Query: `status`, `page`, `limit` |
| PATCH | `/api/admin/orders/:id/status` | Move an order to its next status |
| GET | `/api/admin/inquiries` | Messages. Query: `type`, `status`, `page`, `limit` |
| PATCH / DELETE | `/api/admin/inquiries/:id` | Mark read or unread / delete |

## Design decisions

- **The server never trusts the browser for money.** An order contains only dish ids and quantities; prices, delivery fee and totals are calculated on the server (in cents, so there are no floating-point errors).
- **Orders keep a copy of each dish** (name, price, image) so history never changes when the menu does.
- **Someone else's order returns 404, not 403**, so order ids cannot be probed.
- **Order status follows a strict flow**, enforced with an atomic update so two admins cannot create an invalid state.
- **Validation with Zod on every route.** Unknown fields are stripped (nobody can register as an admin), and bad input gets a readable message.
- **Security basics:** bcrypt password hashing, signed JWTs, `helmet`, a CORS allowlist, rate limits on login, orders and public forms, a hidden honeypot field against form spam, a 10 KB body limit, and regex-escaped search.

## Project structure

```
server/
├── server.js              starts the server, connects to the database
├── src/
│   ├── app.js             builds the Express app (also used by the tests)
│   ├── config/            environment, pricing rules, database
│   ├── models/            User, Dish, Order, Inquiry
│   ├── validators/        Zod schemas
│   ├── middleware/        auth, validation, rate limits, error handling
│   ├── controllers/       the logic for each route
│   ├── routes/            URL → controller
│   └── seed/              starter data
└── tests/                 integration tests (real HTTP requests, real database)
```
