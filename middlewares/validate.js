// Validates one request source (body, query, or params) with a Zod schema.
// The parsed value lives on req.validated so controllers never trust raw input.
const validate = (schema, source = "body") => (req, res, next) => {
  const result = schema.safeParse(req[source] ?? {});
  if (!result.success) {
    return next(result.error);
  }

  req.validated = { ...(req.validated || {}), [source]: result.data };
  return next();
};

module.exports = validate;
