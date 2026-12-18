const { z } = require("zod");

const idParamSchema = z.object({
  id: z.coerce
    .number({ invalid_type_error: "id must be a number" })
    .int("id must be an integer")
    .positive("id must be a positive integer"),
});

const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
});

module.exports = { idParamSchema, paginationQuerySchema };
