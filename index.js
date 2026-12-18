const app = require("./app");
const prisma = require("./prisma/client");

const PORT = Number(process.env.PORT) || 3000;

const server = app.listen(PORT, () => {
  console.log(`NusaPerpus REST API running on http://localhost:${PORT}`);
});

const shutdown = (signal) => {
  console.log(`\n${signal} received, closing the server...`);
  server.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
};

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));

module.exports = { app, server };
