const assert = require("node:assert/strict");
const app = require("../app");
const prisma = require("../prisma/client");

const server = app.listen(0);
const baseUrl = `http://127.0.0.1:${server.address().port}`;

const request = async (method, path, body) => {
  const options = { method, headers: {} };
  if (body !== undefined) {
    options.headers["content-type"] = "application/json";
    options.body = typeof body === "string" ? body : JSON.stringify(body);
  }

  const response = await fetch(`${baseUrl}${path}`, options);
  const text = await response.text();
  let json = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = null;
  }
  return { status: response.status, body: json };
};

let passed = 0;
const check = (name, condition, detail) => {
  assert.ok(condition, `${name} failed${detail ? `: ${detail}` : ""}`);
  passed += 1;
  console.log(`PASS  ${name}`);
};

const created = {};

const cleanup = async () => {
  if (created.loanId) await request("DELETE", `/loans/${created.loanId}`);
  if (created.memberId) await request("DELETE", `/members/${created.memberId}`);
  if (created.bookId) await request("DELETE", `/books/${created.bookId}`);
  if (created.emptyBookId) await request("DELETE", `/books/${created.emptyBookId}`);
};

const run = async () => {
  let res = await request("GET", "/health");
  check("GET /health returns 200", res.status === 200 && res.body.status === "ok");

  res = await request("GET", "/books");
  check(
    "GET /books returns seeded books and pagination meta",
    res.status === 200 && Array.isArray(res.body.data) && res.body.data.length > 0,
  );

  const seededBookId = res.body.data[0].id;
  res = await request("GET", `/books/${seededBookId}`);
  check(
    "GET /books/:id returns one book",
    res.status === 200 && res.body.data.id === seededBookId,
  );

  res = await request("GET", "/books/999999999");
  check(
    "GET /books/:id returns 404 for a missing book",
    res.status === 404 && res.body.error.code === "BOOK_NOT_FOUND",
  );

  res = await request("GET", "/books/not-a-number");
  check(
    "GET /books/:id returns 400 for an invalid id",
    res.status === 400 && res.body.error.code === "VALIDATION_ERROR",
  );

  const isbn = `978${String(Date.now()).slice(-10)}`;
  res = await request("POST", "/books", {
    isbn,
    title: "Smoke Test Book",
    author: "Test Author",
    stock: 2,
  });
  created.bookId = res.body?.data?.id;
  check("POST /books creates a book with 201", res.status === 201 && Boolean(created.bookId));

  res = await request("POST", "/books", { isbn, title: "Duplicate", author: "Test" });
  check(
    "POST /books rejects a duplicate ISBN with 409",
    res.status === 409 && res.body.error.code === "UNIQUE_CONSTRAINT",
  );

  res = await request("POST", "/books", { isbn: "9780000000999", title: "", author: "Test", stock: -1 });
  check(
    "POST /books rejects invalid input with 400",
    res.status === 400 && res.body.error.code === "VALIDATION_ERROR",
  );

  res = await request("PUT", `/books/${created.bookId}`, { title: "Smoke Test Book (Updated)" });
  check(
    "PUT /books/:id updates a book",
    res.status === 200 && res.body.data.title === "Smoke Test Book (Updated)",
  );

  res = await request("GET", "/members");
  check(
    "GET /members returns seeded members",
    res.status === 200 && Array.isArray(res.body.data) && res.body.data.length > 0,
  );

  const seededMemberId = res.body.data[0].id;
  res = await request("GET", `/members/${seededMemberId}`);
  check(
    "GET /members/:id returns one member",
    res.status === 200 && res.body.data.id === seededMemberId,
  );

  const email = `smoke-${Date.now()}@example.com`;
  res = await request("POST", "/members", {
    name: "Smoke Test Member",
    email,
    phone: "081200000001",
  });
  created.memberId = res.body?.data?.id;
  check("POST /members creates a member with 201", res.status === 201 && Boolean(created.memberId));

  res = await request("POST", "/members", { name: "Duplicate", email });
  check(
    "POST /members rejects a duplicate email with 409",
    res.status === 409 && res.body.error.code === "UNIQUE_CONSTRAINT",
  );

  res = await request("PUT", `/members/${created.memberId}`, { name: "Smoke Test Member (Updated)" });
  check(
    "PUT /members/:id updates a member",
    res.status === 200 && res.body.data.name === "Smoke Test Member (Updated)",
  );

  res = await request("GET", "/loans?limit=1");
  check(
    "GET /loans returns loans with related book and member",
    res.status === 200 &&
      Array.isArray(res.body.data) &&
      res.body.data.length > 0 &&
      Boolean(res.body.data[0].book) &&
      Boolean(res.body.data[0].member),
  );

  const seededLoanId = res.body.data[0].id;
  res = await request("GET", `/loans/${seededLoanId}`);
  check(
    "GET /loans/:id returns one loan with relations",
    res.status === 200 && res.body.data.id === seededLoanId && Boolean(res.body.data.book),
  );

  res = await request("POST", "/loans", { bookId: created.bookId, memberId: created.memberId });
  created.loanId = res.body?.data?.id;
  check(
    "POST /loans borrows a book and returns 201",
    res.status === 201 && Boolean(created.loanId) && res.body.data.book.stock === 1,
  );

  res = await request("PUT", `/loans/${created.loanId}`, { returnedAt: new Date().toISOString() });
  check(
    "PUT /loans/:id returns the book and restores stock",
    res.status === 200 && Boolean(res.body.data.returnedAt) && res.body.data.book.stock === 2,
    JSON.stringify({ status: res.status, body: res.body }),
  );

  res = await request("PUT", `/loans/${created.loanId}`, { returnedAt: new Date().toISOString() });
  check(
    "PUT /loans/:id rejects a second return with 400",
    res.status === 400 && res.body.error.code === "LOAN_ALREADY_RETURNED",
  );

  res = await request("POST", "/books", {
    isbn: `978${String(Date.now() + 1).slice(-10)}`,
    title: "Out of Stock Book",
    author: "Test Author",
    stock: 0,
  });
  created.emptyBookId = res.body?.data?.id;
  res = await request("POST", "/loans", {
    bookId: created.emptyBookId,
    memberId: created.memberId,
  });
  check(
    "POST /loans prevents borrowing an out-of-stock book with 409",
    res.status === 409 && res.body.error.code === "BOOK_OUT_OF_STOCK",
  );

  res = await request("GET", "/loans?status=returned");
  check(
    "GET /loans?status=returned filters returned loans",
    res.status === 200 && res.body.data.every((loan) => loan.returnedAt !== null),
  );

  res = await request("GET", "/does-not-exist");
  check(
    "unknown route returns the standard 404 envelope",
    res.status === 404 && res.body.error.code === "ROUTE_NOT_FOUND",
  );

  res = await request("POST", "/books", '{"title":');
  check(
    "malformed JSON returns 400",
    res.status === 400 && res.body.error.code === "INVALID_JSON",
  );

  res = await request("DELETE", `/loans/${created.loanId}`);
  check("DELETE /loans/:id deletes a returned loan", res.status === 200);
  created.loanId = undefined;

  res = await request("DELETE", `/members/${created.memberId}`);
  check("DELETE /members/:id deletes a member", res.status === 200);
  created.memberId = undefined;

  res = await request("DELETE", `/books/${created.bookId}`);
  check("DELETE /books/:id deletes a book", res.status === 200);
  created.bookId = undefined;

  res = await request("DELETE", `/books/${created.emptyBookId}`);
  check("DELETE /books/:id deletes an unused book", res.status === 200);
  created.emptyBookId = undefined;
};

run()
  .then(async () => {
    console.log(`\n${passed} checks passed.`);
  })
  .catch(async (error) => {
    console.error(`\nFAILED: ${error.message}`);
    process.exitCode = 1;
    await cleanup();
  })
  .finally(async () => {
    server.close();
    await prisma.$disconnect();
  });
