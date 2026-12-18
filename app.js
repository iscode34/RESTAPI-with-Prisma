const express = require("express");
const bookRoutes = require("./routes/bookRoutes");
const memberRoutes = require("./routes/memberRoutes");
const loanRoutes = require("./routes/loanRoutes");
const notFound = require("./middlewares/notFound");
const errorHandler = require("./middlewares/errorHandler");

const app = express();

app.use(express.json({ limit: "1mb" }));

app.get("/", (req, res) => {
  res.status(200).json({
    message: "NusaPerpus REST API",
    stack: "Express 5 + Prisma ORM + Clean Architecture",
    resources: {
      books: "/books",
      members: "/members",
      loans: "/loans",
    },
  });
});

app.get("/health", (req, res) => {
  res.status(200).json({ status: "ok" });
});

app.use("/books", bookRoutes);
app.use("/members", memberRoutes);
app.use("/loans", loanRoutes);

// Order matters: unknown routes become 404 errors, then the error handler formats them.
app.use(notFound);
app.use(errorHandler);

module.exports = app;
