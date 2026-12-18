const { z } = require("zod");
const { paginationQuerySchema } = require("./common");

const optionalDate = (field) =>
  z.coerce
    .date({ invalid_type_error: `${field} must be a valid ISO 8601 date` })
    .optional();

const createLoanSchema = z
  .object({
    bookId: z.number().int().positive("bookId must be a positive integer"),
    memberId: z.number().int().positive("memberId must be a positive integer"),
    dueAt: optionalDate("dueAt"),
  })
  .strict();

const updateLoanSchema = z
  .object({
    dueAt: optionalDate("dueAt"),
    returnedAt: optionalDate("returnedAt"),
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one of dueAt or returnedAt must be provided",
  });

const listLoansQuerySchema = paginationQuerySchema.extend({
  status: z.enum(["all", "active", "returned"]).default("all"),
});

module.exports = { createLoanSchema, updateLoanSchema, listLoansQuerySchema };
