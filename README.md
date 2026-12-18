# NusaPerpus REST API — Express 5, Prisma ORM & Clean Architecture

A REST API with **three resources — Books, Members, and Loans** — built with **Express 5** and **Prisma ORM**. Every resource exposes **GET, POST, and PUT** endpoints (DELETE is included as an extra), with layered Clean Architecture, Zod validation, centralized error handling, and relation-aware database transactions.

**Repository:** https://github.com/iscode34/RESTAPI-with-Prisma

| | |
|---|---|
| **Student** | Mohammad Istahad Alam Chowdhury |
| **NIM** | 20250040225 |
| **Course** | Platform Based Programming |
| **Theme** | Library / NusaPerpus |
| **Resources** | `/books`, `/members`, `/loans` |
| **Stack** | Node.js ≥ 18 · Express 5 · Prisma 6 · SQLite · Zod 3 · CommonJS |
| **Base URL** | `http://localhost:3000` |

---

## Table of contents

1. [What was built](#1-what-was-built)
2. [How this follows the tutorial PDFs](#2-how-this-follows-the-tutorial-pdfs)
3. [Requirements](#3-requirements)
4. [Installation and running](#4-installation-and-running)
5. [Project structure](#5-project-structure)
6. [Clean Architecture flow](#6-clean-architecture-flow)
7. [Data model](#7-data-model)
8. [API reference](#8-api-reference)
9. [Request and response examples](#9-request-and-response-examples)
10. [Validation rules](#10-validation-rules)
11. [Error handling and status codes](#11-error-handling-and-status-codes)
12. [Business rules and transactions](#12-business-rules-and-transactions)
13. [Testing](#13-testing)
14. [Postman collection](#14-postman-collection)
15. [Design decisions and limitations](#15-design-decisions-and-limitations)

---

## 1. What was built

**Required by the assignment**

- At least **three resources**: Books, Members, Loans.
- **GET, POST, and PUT** for every resource, with JSON request/response bodies.
- **Prisma ORM**: schema, migration, seeded database, and one shared Prisma Client.
- **Clean Architecture layers**: routes, controllers, services, middlewares, validators, and utilities.
- Appropriate HTTP status codes: `200`, `201`, `400`, `404`, and `409`.
- Complete documentation and a Postman collection.

**Extra quality features**

- DELETE endpoints for all three resources.
- Search and pagination on Books and Members.
- Loan status filtering: `?status=all`, `active`, or `returned`.
- A transaction that borrows a book and decrements stock atomically.
- A transaction that returns a book and restores stock exactly once.
- A conditional stock update that prevents two borrowers from taking the last copy.
- Zod validation with field-level error details.
- A consistent error envelope for every failure.
- Automated smoke tests using only Node's built-in `fetch` and `assert`.
- A Postman collection that captures newly created IDs into collection variables.

---

## 2. How this follows the tutorial PDFs

| Tutorial | Applied in this project |
|---|---|
| **10. Create API Endpoint** | REST endpoint design with `GET`, `POST`, and `PUT`, JSON request bodies, controller files, and error responses. |
| **Clean Architecture** | `app.js` is separated from `index.js`; routes → controllers → services → Prisma; `middlewares/errorHandler.js`; `utils/errors.js`; one shared `prisma/client.js`. |
| **Database Management with Express.js** | Prisma schema and migration, a single shared Prisma Client, Zod validation, status-code mapping (`P2002 → 409`, `P2025 → 404`, `P2003 → 409`), relations with `include`, and `$transaction` for stock changes. |

The tutorial uses PostgreSQL/MySQL. This submission uses **SQLite** through Prisma so the API runs immediately without a database server. The Prisma schema and application code keep the same structure; only the `datasource` block is different (see [Design decisions](#15-design-decisions-and-limitations)).

---

## 3. Requirements

| Tool | Version |
|---|---|
| Node.js | 18 or newer (tested on Node 24) |
| npm | recent version |
| Postman | optional, for the collection in `docs/` |

No MySQL, PostgreSQL, or Docker service is required.

---

## 4. Installation and running

```bash
npm install
npm run setup
npm start
```

`npm run setup` runs three steps for you:

1. `prisma migrate deploy` — creates `prisma/dev.db` from the committed migration and applies the schema.
2. `prisma generate` — generates the Prisma Client.
3. `node prisma/seed.js` — inserts 5 books, 4 members, and 2 loans.

Expected output from `npm start`:

```text
NusaPerpus REST API running on http://localhost:3000
```

Then open <http://localhost:3000/> or <http://localhost:3000/health>.

Useful commands:

| Command | What it does |
|---|---|
| `npm run dev` | Starts with Node's file watcher (`node --watch`). |
| `npm run db:seed` | Deletes all rows and recreates the seed data. |
| `npm run db:studio` | Opens Prisma Studio in a browser. |
| `npm run test:smoke` | Runs 27 API checks against a temporary server on an ephemeral port. |
| `npx prisma migrate dev --name <name>` | Creates and applies a new migration during development. |
| `npx prisma migrate deploy` | Applies committed migrations; used by `npm run setup`. |

> The seed is a development reset: it removes existing loans, members, and books before inserting the sample data. After seeding, the seeded book IDs are 1–5, member IDs are 1–4, and loan IDs are 1–2.

To try a request from PowerShell:

```powershell
Invoke-RestMethod http://localhost:3000/books
```

Or with curl:

```bash
curl http://localhost:3000/books
```

---

## 5. Project structure

```text
.
├── index.js                         # starts the HTTP server and handles shutdown
├── app.js                           # Express app: JSON parser, root/health, routes, 404, error handler
├── package.json
├── package-lock.json
├── README.md
├── .gitignore
├── prisma/
│   ├── schema.prisma                # Book, Member, Loan models and relations
│   ├── client.js                    # one shared PrismaClient instance
│   ├── seed.js                      # sample data
│   └── migrations/
│       └── 20261218044959_init/
│           └── migration.sql
├── routes/
│   ├── bookRoutes.js                # /books endpoints
│   ├── memberRoutes.js              # /members endpoints
│   └── loanRoutes.js                # /loans endpoints
├── controllers/
│   ├── bookController.js            # HTTP request/response handling
│   ├── memberController.js
│   └── loanController.js
├── services/
│   ├── bookService.js               # business logic + Prisma queries
│   ├── memberService.js
│   └── loanService.js               # transactions for borrowing/returning
├── middlewares/
│   ├── validate.js                  # Zod validation middleware
│   ├── notFound.js                  # unknown route → 404 error
│   └── errorHandler.js              # one error envelope for the whole API
├── validators/
│   ├── common.js                    # id param and pagination schemas
│   ├── bookValidator.js
│   ├── memberValidator.js
│   └── loanValidator.js
├── utils/
│   ├── errors.js                    # AppError, BadRequestError, NotFoundError, ConflictError
│   └── pagination.js
├── scripts/
│   └── smoke-test.js                # end-to-end API checks
└── docs/
    └── NusaPerpus.postman_collection.json
```

The migration folder name contains a timestamp; use the name generated in your checkout when browsing.

---

## 6. Clean Architecture flow

```text
HTTP request
   ↓
routes/*Routes.js         URL → controller; attaches the correct Zod schema
   ↓
middlewares/validate.js   parses body/query/params; invalid input → 400
   ↓
controllers/*Controller.js   reads validated data; picks the HTTP status; sends JSON
   ↓
services/*Service.js      business rules; Prisma queries; throws domain errors
   ↓
prisma/client.js          shared PrismaClient
   ↓
SQLite (prisma/dev.db)
```

Each layer has one job:

- **Routes** know URLs and HTTP methods, not business logic.
- **Controllers** translate HTTP into service calls and responses, and never query Prisma.
- **Services** own use cases (`borrowBook`, `returnBook`, `listBooks`), database queries, and transactions.
- **Validators** define the accepted shape of input.
- **Middlewares** handle cross-cutting HTTP concerns: validation, 404s, and errors.
- **Prisma** enforces uniqueness and foreign keys at the database level.

The service layer calls Prisma directly, matching the tutorial's controller → service → Prisma structure. There is no separate repository layer in the tutorial, so none is added here.

---

## 7. Data model

```text
Book 1 ───< Loan >─── 1 Member
```

- A **Book** can appear in many **Loans**.
- A **Member** can have many **Loans**.
- A **Loan** points to exactly one Book and one Member.
- Foreign keys use `onDelete: Restrict`, so a book or member with loan history cannot be removed accidentally.

### Book

| Field | Type | Rules |
|---|---|---|
| `id` | Int | Primary key, auto-increment |
| `isbn` | String | **Unique**, 10 or 13 valid ISBN characters |
| `title` | String | Required, non-empty, max 200 |
| `author` | String | Required, non-empty, max 150 |
| `stock` | Int | Integer ≥ 0, default 1 |
| `createdAt` / `updatedAt` | DateTime | Managed by Prisma |
| `loans` | Loan[] | Relation |

### Member

| Field | Type | Rules |
|---|---|---|
| `id` | Int | Primary key, auto-increment |
| `name` | String | Required, non-empty, max 150 |
| `email` | String | **Unique**, valid email, max 254 |
| `phone` | String? | Optional, 5–20 characters if provided |
| `createdAt` / `updatedAt` | DateTime | Managed by Prisma |
| `loans` | Loan[] | Relation |

### Loan

| Field | Type | Rules |
|---|---|---|
| `id` | Int | Primary key, auto-increment |
| `bookId` | Int | Foreign key → Book |
| `memberId` | Int | Foreign key → Member |
| `borrowedAt` | DateTime | Defaults to now |
| `dueAt` | DateTime | Required; defaults to now + 14 days when borrowing |
| `returnedAt` | DateTime? | `null` means the loan is still active |
| `createdAt` / `updatedAt` | DateTime | Managed by Prisma |

Indexes exist on `Book.title`, `Book.author`, `Member.name`, `Loan.memberId`, `Loan.bookId`, and `Loan.returnedAt`.

---

## 8. API reference

### Books

| Method | Endpoint | Success | Description |
|---|---|---|---|
| GET | `/books` | 200 | List books. Query: `q`, `page`, `limit`. |
| GET | `/books/:id` | 200 | Get one book. |
| POST | `/books` | 201 | Create a book. |
| PUT | `/books/:id` | 200 | Update a book (partial body allowed). |
| DELETE | `/books/:id` | 200 | Delete a book (409 if it has loan history). |

### Members

| Method | Endpoint | Success | Description |
|---|---|---|---|
| GET | `/members` | 200 | List members. Query: `q`, `page`, `limit`. |
| GET | `/members/:id` | 200 | Get one member. |
| POST | `/members` | 201 | Create a member. |
| PUT | `/members/:id` | 200 | Update a member (partial body allowed). |
| DELETE | `/members/:id` | 200 | Delete a member (409 if it has loan history). |

### Loans

| Method | Endpoint | Success | Description |
|---|---|---|---|
| GET | `/loans` | 200 | List loans with their book and member. Query: `status`, `page`, `limit`. |
| GET | `/loans/:id` | 200 | Get one loan with its book and member. |
| POST | `/loans` | 201 | Borrow a book: creates a loan and decrements stock atomically. |
| PUT | `/loans/:id` | 200 | Change `dueAt`, mark the loan returned with `returnedAt`, or both. Returning restores stock. |
| DELETE | `/loans/:id` | 200 | Delete a loan. If it was still active, stock is restored first. |

### System

| Method | Endpoint | Description |
|---|---|---|
| GET | `/` | API name and resource links. |
| GET | `/health` | Health check; returns `{ "status": "ok" }`. |

Pagination query parameters on list endpoints:

| Parameter | Default | Rules |
|---|---|---|
| `page` | 1 | Integer ≥ 1 |
| `limit` | 10 | Integer 1–100 |

List responses include:

```json
"meta": { "page": 1, "limit": 10, "total": 5, "totalPages": 1 }
```

---

## 9. Request and response examples

The examples use the seeded IDs. IDs can differ if you have already created extra records.

### GET /books

Request:

```http
GET /books?page=1&limit=2 HTTP/1.1
Host: localhost:3000
```

Response `200`:

```json
{
  "message": "Books retrieved successfully",
  "data": [
    {
      "id": 1,
      "isbn": "9789793062792",
      "title": "Laskar Pelangi",
      "author": "Andrea Hirata",
      "stock": 2,
      "createdAt": "2026-12-18T04:50:02.026Z",
      "updatedAt": "2026-12-18T04:50:02.032Z"
    }
  ],
  "meta": { "page": 1, "limit": 2, "total": 5, "totalPages": 3 }
}
```

`GET /books?q=prisma` searches title, author, and ISBN.

### GET /books/:id

```http
GET /books/1 HTTP/1.1
```

```json
{
  "message": "Book retrieved successfully",
  "data": {
    "id": 1,
    "isbn": "9789793062792",
    "title": "Laskar Pelangi",
    "author": "Andrea Hirata",
    "stock": 2,
    "createdAt": "2026-12-18T04:50:02.026Z",
    "updatedAt": "2026-12-18T04:50:02.032Z"
  }
}
```

### POST /books

```http
POST /books HTTP/1.1
Content-Type: application/json

{
  "isbn": "9786020000099",
  "title": "Clean Architecture untuk Pemula",
  "author": "Nusa Putra",
  "stock": 3
}
```

Response `201`:

```json
{
  "message": "Book created successfully",
  "data": {
    "id": 6,
    "isbn": "9786020000099",
    "title": "Clean Architecture untuk Pemula",
    "author": "Nusa Putra",
    "stock": 3,
    "createdAt": "2026-12-18T05:00:00.000Z",
    "updatedAt": "2026-12-18T05:00:00.000Z"
  }
}
```

A duplicate ISBN returns `409`:

```json
{
  "error": {
    "code": "UNIQUE_CONSTRAINT",
    "message": "A record with this value already exists (isbn)"
  }
}
```

### PUT /books/:id

```http
PUT /books/4 HTTP/1.1
Content-Type: application/json

{
  "stock": 7
}
```

```json
{
  "message": "Book updated successfully",
  "data": {
    "id": 4,
    "isbn": "9786020000001",
    "title": "Belajar Node.js dan Express",
    "author": "Tim Nusa Putra",
    "stock": 7,
    "createdAt": "2026-12-18T04:50:02.028Z",
    "updatedAt": "2026-12-18T05:00:00.000Z"
  }
}
```

### GET /members

```http
GET /members?q=budi HTTP/1.1
```

```json
{
  "message": "Members retrieved successfully",
  "data": [
    {
      "id": 1,
      "name": "Budi Santoso",
      "email": "budi@example.com",
      "phone": "081234567890",
      "createdAt": "2026-12-18T04:50:02.029Z",
      "updatedAt": "2026-12-18T04:50:02.029Z"
    }
  ],
  "meta": { "page": 1, "limit": 10, "total": 1, "totalPages": 1 }
}
```

### POST /members

```http
POST /members HTTP/1.1
Content-Type: application/json

{
  "name": "Aisyah Putri",
  "email": "aisyah@example.com",
  "phone": "081233334444"
}
```

Response `201`:

```json
{
  "message": "Member created successfully",
  "data": {
    "id": 5,
    "name": "Aisyah Putri",
    "email": "aisyah@example.com",
    "phone": "081233334444",
    "createdAt": "2026-12-18T05:00:00.000Z",
    "updatedAt": "2026-12-18T05:00:00.000Z"
  }
}
```

A duplicate email returns `409 UNIQUE_CONSTRAINT`.

### PUT /members/:id

```http
PUT /members/3 HTTP/1.1
Content-Type: application/json

{
  "name": "Rizky Pratama (Updated)",
  "phone": "081299998888"
}
```

Response `200` with the updated member.

### GET /loans

```http
GET /loans?status=active HTTP/1.1
```

Response `200` (one item shown):

```json
{
  "message": "Loans retrieved successfully",
  "data": [
    {
      "id": 1,
      "bookId": 1,
      "memberId": 1,
      "borrowedAt": "2026-12-16T04:50:02.030Z",
      "dueAt": "2026-12-30T04:50:02.030Z",
      "returnedAt": null,
      "createdAt": "2026-12-18T04:50:02.031Z",
      "updatedAt": "2026-12-18T04:50:02.031Z",
      "book": {
        "id": 1,
        "isbn": "9789793062792",
        "title": "Laskar Pelangi",
        "author": "Andrea Hirata",
        "stock": 2
      },
      "member": {
        "id": 1,
        "name": "Budi Santoso",
        "email": "budi@example.com"
      }
    }
  ],
  "meta": { "page": 1, "limit": 10, "total": 1, "totalPages": 1 }
}
```

`status` accepts `all` (default), `active`, or `returned`.

### POST /loans (borrow a book)

```http
POST /loans HTTP/1.1
Content-Type: application/json

{
  "bookId": 3,
  "memberId": 3
}
```

`dueAt` is optional; if omitted it defaults to 14 days from now. A supplied `dueAt` must be in the future.

Response `201`:

```json
{
  "message": "Book borrowed successfully",
  "data": {
    "id": 3,
    "bookId": 3,
    "memberId": 3,
    "borrowedAt": "2026-12-18T05:00:00.000Z",
    "dueAt": "2027-01-01T05:00:00.000Z",
    "returnedAt": null,
    "createdAt": "2026-12-18T05:00:00.000Z",
    "updatedAt": "2026-12-18T05:00:00.000Z",
    "book": {
      "id": 3,
      "isbn": "9786024246941",
      "title": "Filosofi Teras",
      "author": "Henry Manampiring",
      "stock": 1
    },
    "member": {
      "id": 3,
      "name": "Rizky Pratama",
      "email": "rizky@example.com"
    }
  }
}
```

Book 3 started with stock 2; after borrowing, the response shows stock 1.

If stock reaches 0, borrowing is rejected:

```json
{
  "error": {
    "code": "BOOK_OUT_OF_STOCK",
    "message": "Book is out of stock"
  }
}
```

### PUT /loans/:id (return a book)

```http
PUT /loans/3 HTTP/1.1
Content-Type: application/json

{
  "returnedAt": "2026-12-18T05:05:00.000Z"
}
```

Use a timestamp that is not before `borrowedAt` and not in the future. Response `200` sets `returnedAt` and restores the book's stock to 2.

Only `dueAt` can be updated on an active loan, or `dueAt` and `returnedAt` together. An already-returned loan cannot be returned again:

```json
{
  "error": {
    "code": "LOAN_ALREADY_RETURNED",
    "message": "Loan has already been returned"
  }
}
```

### DELETE endpoints

- `DELETE /loans/:id` removes the loan. If it was active, stock is restored first.
- `DELETE /books/:id` and `DELETE /members/:id` return `409 RELATION_CONSTRAINT` while loan history references them.

---

## 10. Validation rules

Validation happens at the HTTP boundary using Zod schemas in `validators/`.

| Resource | Field | Rule |
|---|---|---|
| Book | `isbn` | String, 10 or 13 valid ISBN characters; trimmed; unique in the database |
| Book | `title` | Non-empty string, max 200; trimmed |
| Book | `author` | Non-empty string, max 150; trimmed |
| Book | `stock` | Integer ≥ 0; defaults to 1 on create |
| Member | `name` | Non-empty string, max 150; trimmed |
| Member | `email` | Valid email, max 254; trimmed; unique in the database |
| Member | `phone` | Optional/nullable string, 5–20 characters when present |
| Loan | `bookId` | Positive integer |
| Loan | `memberId` | Positive integer |
| Loan | `dueAt` | Valid ISO 8601 date; must be in the future on create; optional |
| Loan | `returnedAt` | Valid ISO 8601 date; not before `borrowedAt`; not in the future |
| Common | `:id` | Positive integer |
| List endpoints | `page` | Integer ≥ 1, default 1 |
| List endpoints | `limit` | Integer 1–100, default 10 |
| Loan list | `status` | `all`, `active`, or `returned`; default `all` |

`PUT` schemas are **partial**: send only the fields you want to change, but send at least one field. Unknown fields are rejected by `.strict()`, so a client cannot overwrite `id`, `createdAt`, or relation fields by accident.

Example `400` response:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Request validation failed",
    "details": [
      { "field": "isbn", "message": "isbn must contain 10 or 13 valid ISBN characters" },
      { "field": "title", "message": "title cannot be empty" },
      { "field": "stock", "message": "stock cannot be negative" }
    ]
  }
}
```

---

## 11. Error handling and status codes

Every failure uses one envelope:

```json
{
  "error": {
    "code": "SOME_CODE",
    "message": "A human-readable message"
  }
}
```

Validation failures also include `details`. Errors raised by Prisma are mapped centrally in `middlewares/errorHandler.js`:

| Situation | Status | Code |
|---|---|---|
| Success (read/update/delete) | 200 | — |
| Created | 201 | — |
| Zod validation failure | 400 | `VALIDATION_ERROR` |
| Malformed JSON body | 400 | `INVALID_JSON` |
| Missing book | 404 | `BOOK_NOT_FOUND` |
| Missing member | 404 | `MEMBER_NOT_FOUND` |
| Missing loan | 404 | `LOAN_NOT_FOUND` |
| Unknown route | 404 | `ROUTE_NOT_FOUND` |
| Duplicate ISBN/email | 409 | `UNIQUE_CONSTRAINT` |
| Book/member still referenced | 409 | `RELATION_CONSTRAINT` |
| Book out of stock | 409 | `BOOK_OUT_OF_STOCK` |
| Loan already returned | 400 | `LOAN_ALREADY_RETURNED` |
| Unexpected server error | 500 | `INTERNAL_ERROR` |

The error handler is registered **last** in `app.js`, after the 404 middleware, and keeps all four Express parameters (`err, req, res, next`). Prisma error codes `P2002`, `P2025`, and `P2003` are translated to HTTP statuses rather than leaking raw database errors.

---

## 12. Business rules and transactions

### Borrowing is atomic

`POST /loans` runs inside `prisma.$transaction`:

```js
const { count } = await tx.book.updateMany({
  where: { id: data.bookId, stock: { gt: 0 } },
  data: { stock: { decrement: 1 } },
});

if (count === 0) {
  throw new ConflictError("Book is out of stock", "BOOK_OUT_OF_STOCK");
}

return tx.loan.create({ data: { bookId, memberId, dueAt }, include: LOAN_INCLUDE });
```

Why this matters:

- If the loan insert fails, the stock update is rolled back.
- `stock: { gt: 0 }` means the last copy cannot be borrowed twice by two parallel requests.
- Stock never becomes negative.

### Returning restores stock once

`PUT /loans/:id` with `returnedAt` runs the stock increment and the loan update in one transaction. It reads the loan inside the transaction and rejects a second return with `400 LOAN_ALREADY_RETURNED`, so stock cannot be incremented twice.

### Deleting an active loan cancels the borrow

`DELETE /loans/:id` restores stock before deleting if `returnedAt` is still `null`. Deleting a returned loan changes no stock.

### Deleting a book or member with history

Loan foreign keys use `onDelete: Restrict`, so deleting a book or member with loan history returns `409 RELATION_CONSTRAINT`. This prevents orphaned loan records.

### List queries

GET list endpoints filter and paginate in the database using Prisma `where`, `skip`, and `take`. They never load every row and filter in JavaScript. Loan responses use `include` to load the related book and member instead of running a query per loan.

---

## 13. Testing

Run the automated smoke test:

```bash
npm run setup
npm run test:smoke
```

Expected final line:

```text
27 checks passed.
```

The smoke test starts the Express app on a random local port and covers:

- `GET /health`
- `GET /books` list + pagination metadata
- `GET /books/:id` (200, 404, invalid ID → 400)
- `POST /books` create, duplicate ISBN → 409, invalid input → 400
- `PUT /books/:id`
- `GET /members` list and `GET /members/:id`
- `POST /members` create and duplicate email → 409
- `PUT /members/:id`
- `GET /loans` list and `GET /loans/:id` with included book/member relations
- `POST /loans` borrow + stock decrement
- `PUT /loans/:id` return + stock restore, second return → 400
- `POST /loans` out-of-stock → 409
- `GET /loans?status=returned`
- Unknown route → 404
- Malformed JSON → 400
- `DELETE` cleanup for loans, members, and books

The test creates its own temporary records and removes them, so the seeded data remains intact. To restore a clean seed at any time, run `npm run db:seed`.

Manual verification used during development:

- `npm install` installed 102 packages successfully.
- `npx prisma migrate dev --name init` created and applied the migration.
- `npm run db:seed` inserted 5 books, 4 members, and 2 loans.
- `npm run test:smoke` reported 27 passing checks.
- `npm start` served the root, books, members, and loans endpoints successfully.

---

## 14. Postman collection

Import this file into Postman:

[`docs/NusaPerpus.postman_collection.json`](docs/NusaPerpus.postman_collection.json)

The collection:

- Uses `baseUrl = http://localhost:3000`.
- Has folders for Health, Books, Members, Loans, Cleanup, and Error examples.
- Captures created book, member, and loan IDs into collection variables automatically when you run the POST requests.
- Includes GET, POST, PUT, DELETE, and error-status examples.
- Uses a dynamic `{{$isoTimestamp}}` value for the return request.

Recommended run order: Health → Books → Members → Loans → Cleanup → Error examples. If you skip the create requests, default variables point to seeded IDs; if you run the DELETE cleanup against a seeded record with loan history, expect `409 RELATION_CONSTRAINT` and run `npm run db:seed` to reset.

---

## 15. Design decisions and limitations

### Why SQLite instead of PostgreSQL/MySQL?

The tutorial uses PostgreSQL/MySQL, and Prisma supports both. SQLite was chosen so the project runs immediately on any laptop with no server installation, while still using the same Prisma workflow:

- `prisma/schema.prisma` defines models, unique constraints, relations, indexes, and a migration.
- `prisma/client.js` creates one shared Prisma Client.
- Services call Prisma with parameterized ORM methods, never raw SQL strings.

To switch to MySQL or PostgreSQL for production deployment:

1. Change the datasource in `prisma/schema.prisma`:
   ```prisma
   datasource db {
     provider = "mysql" // or "postgresql"
     url      = env("DATABASE_URL")
   }
   ```
2. Put the connection string in `.env` (not committed):
   ```env
   DATABASE_URL="mysql://user:password@localhost:3306/nusaperpus"
   ```
3. Remove the SQLite migration folder and run `npx prisma migrate dev --name init` to generate a migration for the new provider.
4. Run `npm run db:seed`.

`.env` is already excluded by `.gitignore`. No secrets are committed in this repository.

### Why Express 5?

Express 5 automatically forwards rejected promises from `async` route handlers to the error middleware. Controllers still use `try/catch` and `next(error)` for clarity and explicit error paths.

### Why no authentication/JWT?

The assignment asks for three resources with GET, POST, and PUT plus Prisma. Authentication is not part of the requested endpoints, so JWT/auth routes were intentionally left out to keep the API focused. The layered structure makes it straightforward to add an `auth` resource later: add routes/controllers/services, a JWT middleware, and mount it before the resource routes.

### Why no separate repository layer?

The Clean Architecture tutorial used routes → controllers → services → Prisma, without a repository layer. This project follows that shape. Services still isolate business logic from controllers, and Prisma is accessed through one shared client. If the project grows, a repository layer can be introduced between services and Prisma without changing the HTTP contracts.

### Useful Prisma details

- `@unique` on `Book.isbn` and `Member.email` is the final defense against duplicates; the database rejects them even if two requests race past validation.
- `@relation` fields create real foreign keys; Prisma maps `P2003` violations to `409`.
- `include` loads related rows in one query for loan responses.
- `$transaction` groups stock and loan writes so both succeed or both roll back.
- `updatedAt` is managed automatically with `@updatedAt`.
- The seed script runs after migrations and resets data for a reproducible demo.

### Evidence for submission

- Repository link: https://github.com/iscode34/RESTAPI-with-Prisma
- Prisma schema: [`prisma/schema.prisma`](prisma/schema.prisma)
- Migration: [`prisma/migrations`](prisma/migrations)
- API implementation: [`routes`](routes), [`controllers`](controllers), [`services`](services)
- Postman collection: [`docs/NusaPerpus.postman_collection.json`](docs/NusaPerpus.postman_collection.json)
- Smoke test: [`scripts/smoke-test.js`](scripts/smoke-test.js)
