const { PrismaClient } = require("@prisma/client");

// One shared client for the whole process: creating a client per request
// opens a new connection pool every time (see the Express/Prisma tutorial).
const prisma = new PrismaClient({
  log: process.env.PRISMA_LOG === "query" ? ["query", "warn"] : ["warn"],
});

module.exports = prisma;
