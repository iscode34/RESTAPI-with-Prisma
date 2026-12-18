const { z } = require("zod");
const { paginationQuerySchema } = require("./common");

const memberFields = {
  name: z.string().trim().min(1, "name cannot be empty").max(150),
  email: z.string().trim().email("email must be a valid email address").max(254),
  phone: z.string().trim().min(5, "phone must have at least 5 characters").max(20).nullable(),
};

const createMemberSchema = z
  .object({
    ...memberFields,
    phone: memberFields.phone.optional(),
  })
  .strict();

const updateMemberSchema = z
  .object(memberFields)
  .partial()
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided",
  });

const listMembersQuerySchema = paginationQuerySchema.extend({
  q: z.string().trim().max(100).optional(),
});

module.exports = { createMemberSchema, updateMemberSchema, listMembersQuerySchema };
