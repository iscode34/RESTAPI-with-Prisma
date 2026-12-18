const { ZodError } = require("zod");
const { Prisma } = require("@prisma/client");
const { AppError } = require("../utils/errors");

const PRISMA_STATUS = {
  P2002: 409,
  P2003: 409,
  P2025: 404,
};

const formatIssues = (error) =>
  error.issues.map((issue) => ({
    field: issue.path.join(".") || "(root)",
    message: issue.message,
  }));

const prismaError = (error) => {
  const statusCode = PRISMA_STATUS[error.code] || 500;

  if (error.code === "P2002") {
    const target = error.meta?.target;
    const fields = Array.isArray(target) ? target.join(", ") : target;
    return {
      statusCode,
      code: "UNIQUE_CONSTRAINT",
      message: fields
        ? `A record with this value already exists (${fields})`
        : "A record with this unique value already exists",
    };
  }

  if (error.code === "P2003") {
    return {
      statusCode,
      code: "RELATION_CONSTRAINT",
      message: "This operation conflicts with a related record",
    };
  }

  if (error.code === "P2025") {
    return {
      statusCode,
      code: "NOT_FOUND",
      message: error.meta?.cause || "The requested record was not found",
    };
  }

  return {
    statusCode: 500,
    code: "INTERNAL_ERROR",
    message: "Internal server error",
  };
};

const errorHandler = (err, req, res, next) => {
  if (res.headersSent) {
    return next(err);
  }

  let statusCode = 500;
  let code = "INTERNAL_ERROR";
  let message = "Internal server error";
  let details;

  if (err instanceof ZodError) {
    statusCode = 400;
    code = "VALIDATION_ERROR";
    message = "Request validation failed";
    details = formatIssues(err);
  } else if (err instanceof AppError) {
    statusCode = err.statusCode;
    code = err.code;
    message = err.message;
    details = err.details;
  } else if (err instanceof Prisma.PrismaClientKnownRequestError) {
    const mapped = prismaError(err);
    statusCode = mapped.statusCode;
    code = mapped.code;
    message = mapped.message;
  } else if (err.type === "entity.parse.failed") {
    statusCode = 400;
    code = "INVALID_JSON";
    message = "Request body is not valid JSON";
  } else if (err.type === "entity.too.large") {
    statusCode = 413;
    code = "PAYLOAD_TOO_LARGE";
    message = "Request body is too large";
  }

  if (statusCode >= 500) {
    console.error(`${req.method} ${req.originalUrl}:`, err);
  }

  // One error envelope for every failure, including unhandled routes.
  return res.status(statusCode).json({
    error: {
      code,
      message,
      ...(details ? { details } : {}),
    },
  });
};

module.exports = errorHandler;
