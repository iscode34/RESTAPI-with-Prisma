const { z } = require("zod");
const { paginationQuerySchema } = require("./common");

const isbnSchema = z
  .string()
  .trim()
  .regex(/^(?:\d{9}[\dXx]|\d{13})$/, "isbn must contain 10 or 13 valid ISBN characters");

const bookFields = {
  isbn: isbnSchema,
  title: z.string().trim().min(1, "title cannot be empty").max(200),
  author: z.string().trim().min(1, "author cannot be empty").max(150),
  stock: z
    .number({ invalid_type_error: "stock must be a number" })
    .int("stock must be an integer")
    .min(0, "stock cannot be negative"),
};

const createBookSchema = z
  .object({
    ...bookFields,
    stock: bookFields.stock.default(1),
  })
  .strict();

const updateBookSchema = z
  .object(bookFields)
  .partial()
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided",
  });

const listBooksQuerySchema = paginationQuerySchema.extend({
  q: z.string().trim().max(100).optional(),
});

module.exports = { createBookSchema, updateBookSchema, listBooksQuerySchema };
